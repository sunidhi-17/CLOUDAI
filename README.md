Cloud Sentinel AI
AWS Infrastructure-as-Code (IaC) Security Scanning, Validation and Safe Remediation

Cloud Sentinel AI is a cloud security project that helps identify risky configurations in Terraform-based AWS infrastructure before deployment. It combines automated security scanning, policy checks, risk analysis and a controlled remediation workflow.

The project is designed around cloud infrastructure security and DevOps practices: shift security checks earlier in the infrastructure workflow, validate proposed changes, and require human review before accepting a remediation.
Project at a Glance
- Cloud platform: AWS
- Infrastructure as Code: Terraform
- Security scanning: Checkov
- Policy validation: Open Policy Agent (OPA)
- Automation: Python
- AI-assisted analysis: Gemini 2.5 Flash
- Application layer: FastAPI backend and React/TypeScript dashboard
Scope note: AWS context runs in mock mode by default (AWS_MOCK_MODE=true). Live AWS context requires valid AWS credentials and the appropriate read-only permissions. The project does not automatically deploy infrastructure changes.

The Problem
Cloud infrastructure can become exposed because of configuration mistakes, such as overly permissive network rules or insecure storage settings. If these issues are found only after deployment, they can create unnecessary security and operational risk.

Cloud Sentinel AI addresses this by checking infrastructure code before deployment, explaining potential risks and validating proposed changes before they are reviewed.
How It Works
1. Scan Terraform code: Run infrastructure security checks using Checkov and custom OPA policies.
2. Investigate findings: Analyse reported issues and, when configured, use AWS infrastructure context to help assess their relevance. Gemini can provide structured risk analysis; a heuristic fallback is available.
3. Suggest remediation: Generate a proposed Terraform change using the available remediation patterns and AI-assisted suggestions.
4. Validate the change: Run the proposed patch through a four-gate validation pipeline.
5. Request human review: Present the proposed change and validation results for approval or rejection. Approval does not automatically deploy the change.
```mermaid
flowchart TD
    A[Terraform AWS configuration] --> B[Initial security scan]
    B --> C[Checkov scan]
    B --> D[OPA policy checks]
    C --> E[Security findings]
    D --> E
    E --> F[Risk investigation with AWS context]
    F --> G[Gemini analysis or heuristic fallback]
    G --> H[Proposed Terraform remediation]
    H --> I[Four-gate validation]
    I --> J[Human review]
    J --> K[Approve or reject]
```
Cloud and DevOps-Focused Features
1. Infrastructure as Code Security
- Analyse Terraform (HCL) configurations used to define AWS infrastructure.
- Run Checkov to identify known infrastructure security misconfigurations.
- Apply OPA policies to check configurations against project-specific guardrails.
2. Four-Gate Infrastructure Validation
Each proposed Terraform remediation is checked before it can be presented for approval:
Gate	Check	Purpose
1	terraform validate	Checks Terraform configuration syntax and structure.
2	terraform plan plus anti-destruction checks	Reviews proposed infrastructure changes and blocks configured destructive replacements.
3	Checkov	Re-scans the proposed configuration for security issues.
4	OPA policy evaluation	Checks the proposed configuration against custom guardrails.


The application records gate results, including passed, failed, blocked and skipped states. Checkov and OPA checks can run in parallel where supported by the validation workflow.
3. Safer Remediation Workflow
- Generate proposed Terraform patches rather than applying changes directly.
- Review changes through a side-by-side configuration diff.
- Use anti-destruction guardrails to block configured stateful-resource replacements.
- Require an explicit human approval or rejection decision.
- Record approval decisions in the application audit log.
4. AWS Infrastructure Context
The investigation workflow can use AWS infrastructure context to help assess whether a finding is relevant to the environment. The repository is configured to use mock AWS context by default. Live read-only AWS access is optional and must be configured separately.
Architecture
The project has three main layers:
Layer	Responsibility	Main components
Infrastructure security	Scan and validate Terraform configurations	Terraform, Checkov, OPA
Investigation and remediation	Assess findings and prepare suggested fixes	Python, Gemini 2.5 Flash, remediation patterns
Application and review	Expose workflow operations and let users review results	FastAPI, React, TypeScript, SQLite


```mermaid
graph TD
    U[User] --> APP[Cloud Sentinel AI application]
    APP --> SCAN[Scanner service]
    SCAN --> TF[Terraform]
    SCAN --> CK[Checkov]
    SCAN --> OPA[OPA policies]
    APP --> INV[Finding investigation]
    INV --> AWS[AWS context: mock by default / optional live read-only]
    INV --> AI[Gemini or heuristic fallback]
    APP --> REM[Remediation proposal]
    REM --> VAL[Four-gate validator]
    VAL --> REVIEW[Human approval or rejection]
```
Technology Stack
Area	Technologies
Cloud	AWS
Infrastructure as Code	Terraform
Infrastructure security	Checkov, Open Policy Agent (OPA)
Automation and application backend	Python, FastAPI
AI-assisted analysis	Gemini 2.5 Flash
Dashboard	React, TypeScript, Vite, Tailwind CSS
Data and migrations	SQLite, SQLAlchemy, Alembic
Version control	Git, GitHub


Running the Project Locally
Prerequisites
- Python 3.11 or later
- Node.js 20 or later
- Terraform 1.8 or later
- Checkov 3.x
- OPA
1. Clone the repository
git clone https://github.com/sunidhi-17/CLOUDAI.git
cd CLOUDAI
2. Set up the Python environment
Windows PowerShell:
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
macOS / Linux:
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
3. Install frontend dependencies
cd frontend
npm install
cd ..
4. Configure environment variables
Configure the backend environment using the variable names below. Keep secrets out of Git and do not commit API keys or AWS credentials.
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
AWS_REGION=us-east-1
AWS_MOCK_MODE=true
SECRET_KEY=replace-with-a-long-random-secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
- Keep AWS_MOCK_MODE=true for the default mock setup.
- Set AWS_MOCK_MODE=false only after configuring AWS credentials and the required read-only permissions.
- Gemini is optional if the configured heuristic fallback is being used.
5. Initialize the database
cd backend
alembic upgrade head
6. Start the backend
From the backend directory:
# Windows PowerShell
$env:PYTHONPATH = "."
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
# macOS / Linux
PYTHONPATH=. uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
7. Start the frontend
In a separate terminal:
cd frontend
npm run dev
Local URLs
Component	URL
Dashboard	http://127.0.0.1:5173
Backend API	http://127.0.0.1:8000
API documentation	http://127.0.0.1:8000/docs
Health check	http://127.0.0.1:8000/health


Example Workflow
The application workflow is designed to let an operator:
1. Create a scan for a Terraform configuration directory.
2. Review findings from the Checkov and OPA scans.
3. Run the investigation workflow on selected findings.
4. Generate proposed remediation changes.
5. Inspect the Terraform diff and the four validation-gate results.
6. Submit the proposed change for approval or rejection.
The repository exposes API routes for scans, investigation, remediation and approval. When the backend is running, the interactive API reference is available at /docs.
Testing
The repository includes a backend pipeline test script and frontend checks. From the repository root, use the commands supported by your local environment:
python test_pipeline.py
cd frontend
npx tsc --noEmit
npm run build
The documented backend verification scenarios cover destructive-change guardrails, untrusted IaC prompt-injection handling, the scan-to-approval workflow, authentication endpoints and role-based access control.
Current Scope and Limitations
- No automatic deployment: the platform proposes and validates changes; it does not apply them to AWS automatically.
- Mock AWS context by default: live AWS context is optional and requires separate credential and permission configuration.
- Human review is required: generated remediation should be inspected and approved before being used.
- CI/CD integration is not included as a completed feature: pipeline integrations are a possible future extension, not part of the current implemented scope described here.
- Use a test environment: this project is a development project and should not be treated as a production security control without further review, hardening and testing.
Possible Future Improvements
- Integrate infrastructure security checks into a CI/CD pipeline such as GitHub Actions.
- Add AWS CloudWatch metrics for cloud resource monitoring.
- Add Terraform drift detection between declared configuration and live AWS resources.
- Add cost analysis for proposed infrastructure changes.
- Expand compliance reporting and policy coverage.
Repository
- GitHub: sunidhi-17/CLOUDAI
- Issues: Report an issue
Cloud Sentinel AI: Secure infrastructure before it reaches deployment.
