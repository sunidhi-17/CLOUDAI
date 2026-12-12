import shutil
import subprocess
import tempfile
from pathlib import Path
from typing import List, Tuple, Dict, Any
import json
from app.scanners.runner import DeterministicScanner
from app.schemas.scanner import RawFinding


class EphemeralSandboxRunner:
    """Runs Terraform plan, Checkov, and OPA inside an isolated temporary workspace."""

    def __init__(self, policy_dir: str = "policies"):
        self.scanner = DeterministicScanner(policy_dir=policy_dir)

    def execute_full_scan(self, source_dir: str) -> Tuple[List[RawFinding], Dict[str, Any]]:
        source_path = Path(source_dir).resolve()
        if not source_path.exists() or not source_path.is_dir():
            raise FileNotFoundError(f"Terraform workspace not found: {source_path}")

        with tempfile.TemporaryDirectory(prefix="sentinel_sbx_") as temp_dir:
            sandbox_path = Path(temp_dir) / "workspace"
            # Copy workspace including .terraform provider cache for fast init, but skip state files
            shutil.copytree(
                source_path,
                sandbox_path,
                ignore=shutil.ignore_patterns("*.tfstate*", "tfplan*"),
            )

            # 1. Run Checkov static analysis
            checkov_findings = self.scanner.run_checkov(str(sandbox_path))

            # 2. Run Terraform init & plan to generate tfplan.json
            tfplan_data: Dict[str, Any] = {}
            opa_findings: List[RawFinding] = []

            init_res = subprocess.run(
                ["terraform", "init", "-no-color"],
                cwd=sandbox_path,
                capture_output=True,
                text=True,
                check=False,
            )
            if init_res.returncode == 0:
                plan_bin = sandbox_path / "tfplan.binary"
                plan_json = sandbox_path / "tfplan.json"
                plan_res = subprocess.run(
                    ["terraform", "plan", "-no-color", f"-out={plan_bin.name}"],
                    cwd=sandbox_path,
                    capture_output=True,
                    text=True,
                    check=False,
                )
                if plan_res.returncode == 0 and plan_bin.exists():
                    show_res = subprocess.run(
                        ["terraform", "show", "-json", plan_bin.name],
                        cwd=sandbox_path,
                        capture_output=True,
                        text=True,
                        check=False,
                    )
                    if show_res.returncode == 0 and show_res.stdout.strip():
                        plan_json.write_text(show_res.stdout, encoding="utf-8")
                        tfplan_data = json.loads(show_res.stdout)
                        opa_findings = self.scanner.run_opa_on_plan(str(plan_json))

            return (checkov_findings + opa_findings), tfplan_data
