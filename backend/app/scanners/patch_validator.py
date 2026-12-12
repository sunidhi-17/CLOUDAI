"""Four-Gate Patch Validator with per-gate tracking and parallel execution."""

import json
import shutil
import subprocess
import tempfile
import time
import concurrent.futures
from pathlib import Path
from typing import Any, Dict, List, Tuple, Optional
from dataclasses import dataclass, field

from app.scanners.runner import DeterministicScanner

# Expanded stateful resource types that should never be deleted/replaced
STATEFUL_RESOURCE_TYPES = {
    "aws_s3_bucket",
    "aws_db_instance",
    "aws_rds_cluster",
    "aws_rds_cluster_instance",
    "aws_dynamodb_table",
    "aws_ebs_volume",
    "aws_efs_file_system",
    "aws_kms_key",
    "aws_secretsmanager_secret",
    "aws_elasticache_replication_group",
    "aws_elasticache_cluster",
    "aws_redshift_cluster",
    "aws_neptune_cluster",
    "aws_docdb_cluster",
    "aws_timestream_database",
    "aws_qldb_ledger",
}

# Resource types that can be replaced (delete + create) but should warn
REPLACEABLE_RESOURCE_TYPES = {
    "aws_security_group",
    "aws_security_group_rule",
    "aws_iam_role",
    "aws_iam_policy",
    "aws_iam_instance_profile",
    "aws_launch_template",
    "aws_launch_configuration",
    "aws_autoscaling_group",
    "aws_lb",
    "aws_lb_target_group",
    "aws_lb_listener",
    "aws_route53_record",
    "aws_cloudfront_distribution",
    "aws_api_gateway_rest_api",
    "aws_api_gateway_stage",
}


@dataclass
class GateResult:
    """Result of a single validation gate."""
    name: str
    status: str  # PENDING, RUNNING, PASSED, FAILED, BLOCKED
    errors: List[str] = field(default_factory=list)
    latency_ms: int = 0
    details: Dict[str, Any] = field(default_factory=dict)


class PatchSandboxValidator:
    """Runs the 4-Gate Deterministic Verification Loop against AI-generated Terraform HCL."""

    def __init__(self, policy_dir: str = "policies"):
        self.scanner = DeterministicScanner(policy_dir=policy_dir)

    def _resolve_tf(self) -> str:
        found = shutil.which("terraform")
        if found:
            return found
        for cand in [Path(".venv/Scripts/terraform.exe"), Path(".venv/Scripts/terraform.cmd")]:
            if cand.exists():
                return str(cand.resolve())
        return ""

    def validate_patch(
        self,
        source_dir: str,
        target_file: str,
        patched_hcl: str,
        target_rule_id: str,
        target_resource_address: str = "",
    ) -> Tuple[str, List[str], Dict[str, Any]]:
        """
        Validate patch through all 4 gates.
        Returns: (overall_status, errors, gate_details)
        """
        source_path = Path(source_dir).resolve()
        if not source_path.exists():
            return "FAILED_SYNTAX", [f"Source directory missing: {source_path}"], {}

        with tempfile.TemporaryDirectory(prefix="sentinel_patch_") as temp_dir:
            sandbox = Path(temp_dir) / "workspace"
            shutil.copytree(
                source_path,
                sandbox,
                ignore=shutil.ignore_patterns("*.tfstate*", "tfplan*"),
            )
            (sandbox / target_file).write_text(patched_hcl, encoding="utf-8")

            tf_bin = self._resolve_tf()
            if not tf_bin:
                return "FAILED_SYNTAX", ["terraform binary not found"], {}

            # Gate 0: terraform init (required for all gates)
            init_start = time.perf_counter()
            init_res = subprocess.run(
                [tf_bin, "init", "-no-color"], 
                cwd=sandbox, capture_output=True, text=True, check=False
            )
            init_latency = int((time.perf_counter() - init_start) * 1000)
            if init_res.returncode != 0:
                return "FAILED_SYNTAX", [f"terraform init failed: {init_res.stderr.strip()}"], {
                    "gate0_init": {"status": "FAILED", "errors": [init_res.stderr.strip()], "latency_ms": init_latency}
                }

            # Prepare sandbox for parallel gate execution
            # We need to run plan first for gates 2 and 4
            plan_start = time.perf_counter()
            plan_bin = sandbox / "tfplan.binary"
            plan_json = sandbox / "tfplan.json"
            plan_res = subprocess.run(
                [tf_bin, "plan", "-no-color", f"-out={plan_bin.name}"],
                cwd=sandbox, capture_output=True, text=True, check=False
            )
            plan_latency = int((time.perf_counter() - plan_start) * 1000)
            
            plan_data = None
            plan_errors = []
            if plan_res.returncode != 0 or not plan_bin.exists():
                plan_errors = [f"terraform plan failed: {plan_res.stderr.strip()}"]
            else:
                show_res = subprocess.run(
                    [tf_bin, "show", "-json", plan_bin.name],
                    cwd=sandbox, capture_output=True, text=True, check=False
                )
                if show_res.returncode == 0 and show_res.stdout.strip():
                    plan_json.write_text(show_res.stdout, encoding="utf-8")
                    plan_data = json.loads(show_res.stdout)
                else:
                    plan_errors = ["terraform show failed to produce JSON output"]

            # Run Gate 1 (Validate) and Gate 2 (Plan) in parallel
            # Gate 1: terraform validate
            gate1_start = time.perf_counter()
            val_res = subprocess.run(
                [tf_bin, "validate", "-json"], 
                cwd=sandbox, capture_output=True, text=True, check=False
            )
            gate1_latency = int((time.perf_counter() - gate1_start) * 1000)
            gate1_errors = self._extract_validate_errors(val_res.stdout, val_res.stderr) if val_res.returncode != 0 else []
            
            # Gate 2: Plan analysis (destructive changes, cost)
            gate2_start = time.perf_counter()
            gate2_errors = []
            gate2_details = {"destructive_changes": [], "replaceable_changes": []}
            if plan_data:
                destructive_errors = self._check_destructive_actions(plan_data)
                replaceable_warnings = self._check_replaceable_actions(plan_data)
                gate2_errors = destructive_errors
                gate2_details = {
                    "destructive_changes": destructive_errors,
                    "replaceable_changes": replaceable_warnings,
                }
            elif plan_errors:
                gate2_errors = plan_errors
            gate2_latency = int((time.perf_counter() - gate2_start) * 1000)

            # Gate 3: Checkov (can run in parallel with Gate 4)
            # Gate 4: OPA (needs plan_json)
            gate3_errors = []
            gate3_latency = 0
            gate4_errors = []
            gate4_latency = 0

            # Run Checkov and OPA in parallel
            with concurrent.futures.ThreadPoolExecutor(max_workers=2) as executor:
                # Gate 3: Checkov
                gate3_future = executor.submit(self._run_checkov_gate, sandbox, target_rule_id)
                # Gate 4: OPA
                gate4_future = executor.submit(self._run_opa_gate, plan_json, target_rule_id, target_resource_address)
                
                gate3_start = time.perf_counter()
                gate3_errors = gate3_future.result()
                gate3_latency = int((time.perf_counter() - gate3_start) * 1000)
                
                gate4_start = time.perf_counter()
                gate4_errors = gate4_future.result()
                gate4_latency = int((time.perf_counter() - gate4_start) * 1000)

            # Determine overall status
            overall_status, overall_errors = self._determine_overall_status(
                gate1_errors, gate2_errors, gate3_errors, gate4_errors
            )

            # Build gate details for API response
            gate_details = {
                "gate1_validate": {
                    "status": "PASSED" if not gate1_errors else "FAILED",
                    "errors": gate1_errors,
                    "latency_ms": gate1_latency,
                },
                "gate2_plan": {
                    "status": "PASSED" if not gate2_errors else ("BLOCKED" if gate2_errors and any("DESTRUCTIVE" in e for e in gate2_errors) else "FAILED"),
                    "errors": gate2_errors,
                    "latency_ms": gate2_latency,
                    "details": gate2_details,
                },
                "gate3_checkov": {
                    "status": "PASSED" if not gate3_errors else "FAILED",
                    "errors": gate3_errors,
                    "latency_ms": gate3_latency,
                },
                "gate4_opa": {
                    "status": "PASSED" if not gate4_errors else "FAILED",
                    "errors": gate4_errors,
                    "latency_ms": gate4_latency,
                },
            }

            return overall_status, overall_errors, gate_details

    def _run_checkov_gate(self, sandbox: Path, target_rule_id: str) -> List[str]:
        """Run Checkov and check if target rule is still failing."""
        checkov_findings = self.scanner.run_checkov(str(sandbox))
        remaining = [f for f in checkov_findings if f.rule_id == target_rule_id]
        if remaining:
            return [f"Target rule {target_rule_id} is still failing after patch."]
        return []

    def _run_opa_gate(self, plan_json: Path, target_rule_id: str, target_resource_address: str) -> List[str]:
        """Run OPA and check if target resource still has violations."""
        if not plan_json.exists():
            return ["OPA skipped: plan JSON not available"]
        opa_findings = self.scanner.run_opa_on_plan(str(plan_json))
        target_opa_failures = [
            f for f in opa_findings 
            if target_rule_id in f.rule_id 
            or (target_resource_address and f.resource_address and target_resource_address in f.resource_address)
            or (target_resource_address and f.description and target_resource_address in f.description)
        ]
        if target_opa_failures:
            return [f"OPA Policy still failing: {f.description}" for f in target_opa_failures]
        return []

    def _determine_overall_status(self, gate1_errors, gate2_errors, gate3_errors, gate4_errors) -> Tuple[str, List[str]]:
        """Determine overall validation status from gate results."""
        all_errors = []
        
        # Gate 1 failure = syntax error
        if gate1_errors:
            all_errors.extend([f"Gate 1 (Validate): {e}" for e in gate1_errors])
            return "FAILED_SYNTAX", all_errors
        
        # Gate 2 destructive = blocked
        if gate2_errors and any("DESTRUCTIVE_CHANGE_BLOCKED" in e for e in gate2_errors):
            all_errors.extend([f"Gate 2 (Plan): {e}" for e in gate2_errors if "DESTRUCTIVE" in e])
            return "BLOCKED_DESTRUCTIVE", all_errors
        
        # Gate 2 other errors (plan failed)
        if gate2_errors and not any("DESTRUCTIVE" in e for e in gate2_errors):
            all_errors.extend([f"Gate 2 (Plan): {e}" for e in gate2_errors])
            return "FAILED_PLAN", all_errors
        
        # Gate 3 failure = policy still failing
        if gate3_errors:
            all_errors.extend([f"Gate 3 (Checkov): {e}" for e in gate3_errors])
            return "FAILED_POLICY", all_errors
        
        # Gate 4 failure = OPA policy still failing
        if gate4_errors:
            all_errors.extend([f"Gate 4 (OPA): {e}" for e in gate4_errors])
            return "FAILED_POLICY", all_errors
        
        return "PASSED", []

    def _extract_validate_errors(self, stdout: str, stderr: str) -> List[str]:
        try:
            data = json.loads(stdout)
            return [
                f"{d.get('summary', 'Validation Error')}: {d.get('detail', '')}"
                for d in data.get("diagnostics", [])
                if d.get("severity") == "error"
            ] or [stderr.strip() or "Unknown terraform validate error"]
        except json.JSONDecodeError:
            return [stderr.strip() or stdout.strip() or "Unknown terraform validate error"]

    def _check_destructive_actions(self, plan_data: Dict[str, Any]) -> List[str]:
        """Check for destructive actions on stateful resources."""
        errors: List[str] = []
        for change in plan_data.get("resource_changes", []):
            res_type = change.get("type", "")
            res_addr = change.get("address", "unknown")
            actions = change.get("change", {}).get("actions", [])
            if res_type in STATEFUL_RESOURCE_TYPES and "delete" in actions:
                errors.append(
                    f"DESTRUCTIVE_CHANGE_BLOCKED: Patch triggers {actions} on stateful resource '{res_addr}' ({res_type})."
                )
        return errors

    def _check_replaceable_actions(self, plan_data: Dict[str, Any]) -> List[str]:
        """Check for replace actions on replaceable resources (warning only)."""
        warnings: List[str] = []
        for change in plan_data.get("resource_changes", []):
            res_type = change.get("type", "")
            res_addr = change.get("address", "unknown")
            actions = change.get("change", {}).get("actions", [])
            # Check for replace (delete + create)
            if res_type in REPLACEABLE_RESOURCE_TYPES and "delete" in actions and "create" in actions:
                # Check if it's a force-replace due to lifecycle.prevent_destroy
                before = change.get("change", {}).get("before", {})
                after = change.get("change", {}).get("after", {})
                lifecycle = before.get("lifecycle") or after.get("lifecycle")
                if lifecycle and lifecycle.get("prevent_destroy"):
                    warnings.append(
                        f"FORCE_REPLACE_WARNING: Resource '{res_addr}' ({res_type}) has prevent_destroy=true but is being replaced."
                    )
                else:
                    warnings.append(
                        f"REPLACE_WARNING: Resource '{res_addr}' ({res_type}) will be replaced (delete + create)."
                    )
        return warnings

    def _estimate_cost(self, plan_data: Dict[str, Any]) -> Optional[float]:
        """Estimate monthly cost from plan (placeholder for Infracost integration)."""
        # TODO: Integrate with Infracost CLI when available
        # For now, return None
        return None