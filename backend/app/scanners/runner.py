import json
import shutil
import subprocess
from dataclasses import dataclass
from pathlib import Path
from typing import List


@dataclass
class RawFinding:
    rule_id: str
    scanner_source: str
    resource_address: str
    resource_type: str
    file_path: str
    raw_severity: str
    description: str


class DeterministicScanner:
    """Runs Checkov static analysis and optional OPA Conftest plan validation."""

    def __init__(self, policy_dir: str = "policies"):
        self.policy_dir = Path(policy_dir)

    def _resolve_bin(self, name: str) -> str:
        found = shutil.which(name)
        if found:
            return found
        for cand in [
            Path(f".venv/Scripts/{name}.exe"),
            Path(f".venv/Scripts/{name}.cmd"),
            Path(f".venv/Scripts/{name}"),
        ]:
            if cand.exists():
                return str(cand.resolve())
        return ""

    def scan_directory(self, target_dir: str) -> List[RawFinding]:
        target_path = Path(target_dir).resolve()
        if not target_path.exists():
            raise FileNotFoundError(f"Target directory not found: {target_path}")

        findings: List[RawFinding] = []
        findings.extend(self.run_checkov(str(target_path)))

        tf_bin = self._resolve_bin("terraform")
        docker_bin = self._resolve_bin("docker")
        if tf_bin and docker_bin and self.policy_dir.exists():
            plan_json = target_path / "tfplan.json"
            try:
                subprocess.run([tf_bin, "init", "-no-color"], cwd=target_path, capture_output=True, text=True, check=False)
                plan_bin = target_path / "tfplan.binary"
                res = subprocess.run([tf_bin, "plan", "-no-color", f"-out={plan_bin.name}"], cwd=target_path, capture_output=True, text=True, check=False)
                if res.returncode == 0 and plan_bin.exists():
                    show = subprocess.run([tf_bin, "show", "-json", plan_bin.name], cwd=target_path, capture_output=True, text=True, check=False)
                    if show.returncode == 0 and show.stdout.strip():
                        plan_json.write_text(show.stdout, encoding="utf-8")
                        findings.extend(self.run_opa_on_plan(str(plan_json)))
            except Exception:
                pass
            finally:
                for tmp in (target_path / "tfplan.binary", plan_json):
                    if tmp.exists():
                        tmp.unlink(missing_ok=True)

        return findings

    def run_checkov(self, target_dir: str) -> List[RawFinding]:
        checkov_bin = self._resolve_bin("checkov")
        if not checkov_bin:
            return []

        res = subprocess.run(
            [checkov_bin, "-d", target_dir, "--framework", "terraform", "-o", "json", "--quiet"],
            capture_output=True,
            text=True,
            check=False,
        )
        if not res.stdout.strip():
            return []

        try:
            payload = json.loads(res.stdout)
        except json.JSONDecodeError:
            return []

        check_blocks = payload if isinstance(payload, list) else [payload]
        findings: List[RawFinding] = []
        for block in check_blocks:
            for chk in block.get("results", {}).get("failed_checks", []):
                res_addr = chk.get("resource", "unknown")
                res_type = res_addr.split(".")[0] if "." in res_addr else "aws_resource"
                file_path = chk.get("file_path", "main.tf").lstrip("/\\")
                findings.append(
                    RawFinding(
                        rule_id=chk.get("check_id", "CKV_UNKNOWN"),
                        scanner_source="CHECKOV",
                        resource_address=res_addr,
                        resource_type=res_type,
                        file_path=file_path,
                        raw_severity=(chk.get("severity") or "HIGH").upper(),
                        description=chk.get("check_name", "Terraform security misconfiguration"),
                    )
                )
        return findings

    def run_opa_on_plan(self, plan_json_path: str) -> List[RawFinding]:
        """Evaluate Terraform plan against OPA policies using direct OPA eval (more reliable than Conftest)."""
        docker_bin = self._resolve_bin("docker")
        if not docker_bin or not self.policy_dir.exists():
            return []

        plan_path = Path(plan_json_path).resolve()
        policy_abs = self.policy_dir.resolve()

        # Load the plan JSON to pass to OPA
        try:
            with open(plan_path) as f:
                plan_data = json.load(f)
        except (json.JSONDecodeError, FileNotFoundError):
            return []

        # Use OPA directly to evaluate the deny rules
        # We query data.terraform.aws.guardrails.deny which returns all violations
        opa_query = "data.terraform.aws.guardrails.deny"
        res = subprocess.run(
            [
                docker_bin, "run", "--rm", "-i",
                "-v", f"{policy_abs}:/policies",
                "openpolicyagent/opa:latest",
                "eval", "-i", "/dev/stdin", "-d", "/policies/aws_guardrails.rego", opa_query,
            ],
            input=json.dumps(plan_data),
            capture_output=True,
            text=True,
            check=False,
        )
        if not res.stdout.strip():
            return []

        try:
            opa_result = json.loads(res.stdout)
        except json.JSONDecodeError:
            return []

        findings: List[RawFinding] = []
        # OPA result format: {"result": [{"expressions": [{"value": ["msg1", "msg2", ...]}]}]}
        for result_item in opa_result.get("result", []):
            for expr in result_item.get("expressions", []):
                violations = expr.get("value", [])
                if isinstance(violations, list):
                    for idx, msg in enumerate(violations, start=1):
                        # Extract resource address from message if possible
                        resource_addr = "terraform.plan"
                        if "'" in msg:
                            # Messages are like: "[OPA-AWS-002] Security Group 'aws_security_group.app_sg' exposes SSH..."
                            parts = msg.split("'")
                            if len(parts) >= 2:
                                resource_addr = parts[1]
                        findings.append(
                            RawFinding(
                                rule_id=f"OPA-AWS-{idx:03d}",
                                scanner_source="OPA",
                                resource_address=resource_addr,
                                resource_type="aws_resource",
                                file_path="main.tf",
                                raw_severity="CRITICAL",
                                description=msg,
                            )
                        )
        return findings