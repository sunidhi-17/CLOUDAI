# Cloud Sentinel AI

**Autonomous AWS Infrastructure-as-Code (IaC) Security Triage & 4-Gate Remediation Platform**

Cloud Sentinel AI detects, investigates, and safely remediates Terraform security misconfigurations before infrastructure changes reach production on AWS.

## Architecture
1. **Deterministic Policy Scanning (`Checkov` + `OPA Conftest`)**: Static HCL analysis and Terraform plan policy evaluation.
2. **AI Context & Blast-Radius Investigation (`LangGraph` + `Gemini 2.5 Flash`)**: Queries read-only AWS topology context to eliminate false positives and calculate contextual risk (`0.0 - 10.0`), with `<untrusted_iac_data>` prompt-injection isolation.
3. **4-Gate Deterministic Safety Sandbox**: Validates every AI patch across `terraform validate`, `terraform plan` stateful anti-destruction guardrails (`BLOCKED_DESTRUCTIVE`), `Checkov`, and `OPA`.
4. **Human-in-the-Loop Governance Dashboard (`React` + `FastAPI` + `SQLite`)**: Side-by-side HCL diffing, risk scoring, and immutable audit logs.