# Cloud Sentinel AI

> **AWS Infrastructure-as-Code (IaC) Security Scanning, Validation and Safe Remediation**

Cloud Sentinel AI is a cloud security project that helps identify risky configurations in **Terraform-based AWS infrastructure before deployment**. It combines automated security scanning, policy checks, risk analysis and a controlled remediation workflow.

The project is designed around **cloud infrastructure security and DevOps practices**: shift security checks earlier in the infrastructure workflow, validate proposed changes, and require human review before accepting a remediation.

---

## Project at a Glance

- **Cloud Platform:** AWS
- **Infrastructure as Code:** Terraform
- **Security Scanning:** Checkov
- **Policy Validation:** Open Policy Agent (OPA)
- **Automation:** Python
- **AI-Assisted Analysis:** Gemini 2.5 Flash
- **Application Layer:** FastAPI backend and React/TypeScript dashboard

> **Scope note:** AWS context runs in mock mode by default (`AWS_MOCK_MODE=true`). Live AWS context requires valid AWS credentials and the appropriate read-only permissions. The project does not automatically deploy infrastructure changes.

---

## The Problem

Cloud infrastructure can become exposed because of configuration mistakes, such as overly permissive network rules or insecure storage settings. If these issues are found only after deployment, they can create unnecessary security and operational risk.

Cloud Sentinel AI addresses this by checking infrastructure code **before deployment**, explaining potential risks and validating proposed changes before they are reviewed.

## How It Works

1. **Scan Terraform Code:** Run infrastructure security checks using Checkov and custom OPA policies.
2. **Investigate Findings:** Analyse reported issues and, when configured, use AWS infrastructure context to help assess their relevance. Gemini can provide structured risk analysis; a heuristic fallback is available.
3. **Suggest Remediation:** Generate a proposed Terraform change using available remediation patterns and AI-assisted suggestions.
4. **Validate Changes:** Run the proposed patch through a four-gate validation pipeline.
5. **Human Review:** Present the proposed change and validation results for approval or rejection. Approval does not automatically deploy the change.

```mermaid
flowchart TD
    A[Terraform AWS Configuration] --> B[Initial Security Scan]
    B --> C[Checkov Scan]
    B --> D[OPA Policy Checks]
    C --> E[Security Findings]
    D --> E
    E --> F[Risk Investigation with AWS Context]
    F --> G[Gemini Analysis or Heuristic Fallback]
    G --> H[Proposed Terraform Remediation]
    H --> I[Four-Gate Validation]
    I --> J[Human Review]
    J --> K[Approve or Reject]
```

---

## Cloud and DevOps-Focused Features

### 1. Infrastructure as Code Security

- Analyse **Terraform (HCL)** configurations used to define AWS infrastructure.
- Run **Checkov** to identify known infrastructure security misconfigurations.
- Apply **OPA policies** to check configurations against project-specific security guardrails.

### 2. Four-Gate Infrastructure Validation

Each proposed Terraform remediation is checked before it can be presented for approval.

| Gate | Validation | Purpose |
|---|---|---|
| **Gate 1** | `terraform validate` | Checks Terraform configuration syntax and structure. |
| **Gate 2** | `terraform plan` + Anti-Destruction Checks | Reviews proposed infrastructure changes and blocks configured destructive replacements. |
| **Gate 3** | Checkov | Re-scans the proposed configuration for security issues. |
| **Gate 4** | OPA Policy Evaluation | Checks the proposed configuration against custom security guardrails. |

The application records gate results, including passed, failed, blocked and skipped states.

**Checkov and OPA checks can run in parallel** where supported by the validation workflow.

### 3. Safer Infrastructure Remediation

- Generate proposed Terraform patches rather than applying changes directly.
- Review infrastructure changes through a **side-by-side configuration diff**.
- Use **anti-destruction guardrails** to block configured stateful-resource replacements.
- Require explicit **human approval or rejection** before accepting a remediation.
- Record approval decisions in the application audit log.

### 4. AWS Infrastructure Context

The investigation workflow can use AWS infrastructure context to help assess whether a security finding is relevant to the environment.

The repository is configured to use **mock AWS context by default**. Live read-only AWS access is optional and must be configured separately.

---

## Architecture

The project is organised into three main layers:

| Layer | Responsibility | Main Components |
|---|---|---|
| **Infrastructure Security** | Scan and validate Terraform configurations | Terraform, Checkov, OPA |
| **Investigation and Remediation** | Assess findings and prepare suggested fixes | Python, Gemini 2.5 Flash, remediation patterns |
| **Application and Review** | Expose workflow operations and review results | FastAPI, React, TypeScript, SQLite |

```mermaid
graph TD
    U[User] --> APP[Cloud Sentinel AI Application]
    APP --> SCAN[Scanner Service]
    SCAN --> TF[Terraform]
    SCAN --> CK[Checkov]
    SCAN --> OPA[OPA Policies]
    APP --> INV[Finding Investigation]
    INV --> AWS[AWS Context]
    INV --> AI[Gemini or Heuristic Fallback]
    APP --> REM[Remediation Proposal]
    REM --> VAL[Four-Gate Validator]
    VAL --> REVIEW[Human Approval or Rejection]
```

---

## Technology Stack

| Category | Technologies |
|---|---|
| **Cloud Platform** | AWS |
| **Infrastructure as Code** | Terraform |
| **Infrastructure Security** | Checkov, Open Policy Agent (OPA) |
| **Automation and Backend** | Python, FastAPI |
| **AI-Assisted Analysis** | Gemini 2.5 Flash |
| **Dashboard** | React, TypeScript, Vite, Tailwind CSS |
| **Database and Migrations** | SQLite, SQLAlchemy, Alembic |
| **Version Control** | Git, GitHub |

---

## Running the Project Locally

### Prerequisites

- Python 3.11 or later
- Node.js 20 or later
- Terraform 1.8 or later
- Checkov 3.x
- OPA

### 1. Clone the Repository

```bash
git clone https://github.com/sunidhi-17/CLOUDAI.git
cd CLOUDAI
```

### 2. Set Up the Python Environment

**Windows PowerShell:**

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**macOS / Linux:**

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

### 3. Install Frontend Dependencies

```bash
cd frontend
npm install
cd ..
```

### 4. Configure Environment Variables

Configure the backend environment using the variable names below. Keep secrets out of Git and do not commit API keys or AWS credentials.

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
AWS_REGION=us-east-1
AWS_MOCK_MODE=true
SECRET_KEY=replace-with-a-long-random-secret
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

- Keep `AWS_MOCK_MODE=true` for the default mock setup.
- Set `AWS_MOCK_MODE=false` only after configuring AWS credentials and the required read-only permissions.
- Gemini is optional when the configured heuristic fallback is being used.

### 5. Initialize the Database

```bash
cd backend
alembic upgrade head
```

### 6. Start the Backend

From the `backend` directory:

**Windows PowerShell:**

```powershell
$env:PYTHONPATH = "."
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

**macOS / Linux:**

```bash
PYTHONPATH=. uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

### 7. Start the Frontend

In a separate terminal:

```bash
cd frontend
npm run dev
```

### Local URLs

| Component | URL |
|---|---|
| Dashboard | http://127.0.0.1:5173 |
| Backend API | http://127.0.0.1:8000 |
| API Documentation | http://127.0.0.1:8000/docs |
| Health Check | http://127.0.0.1:8000/health |

---

## Example Workflow

The application workflow allows an operator to:

1. Create a scan for a Terraform configuration directory.
2. Review findings from Checkov and OPA scans.
3. Run the investigation workflow on selected findings.
4. Generate proposed infrastructure remediation changes.
5. Inspect the Terraform diff and four validation-gate results.
6. Submit the proposed changes for approval or rejection.

The repository exposes API routes for scanning, investigation, remediation and approval. When the backend is running, the interactive API reference is available at `/docs`.

---

## Testing

The repository includes a backend pipeline test script and frontend checks.

### Backend Tests

From the repository root:

```bash
python test_pipeline.py
```

### Frontend Type Check

```bash
cd frontend
npx tsc --noEmit
```

### Frontend Build

```bash
npm run build
```

The documented backend verification scenarios cover:

- Destructive-change guardrails.
- Untrusted Infrastructure as Code prompt-injection handling.
- The scan-to-approval workflow.
- Authentication endpoints.
- Role-based access control.

---

## Current Scope and Limitations

- **No Automatic Deployment:** The platform proposes and validates changes; it does not apply them to AWS automatically.
- **Mock AWS Context by Default:** Live AWS context is optional and requires separate credential and permission configuration.
- **Human Review Required:** Generated remediation should be inspected and approved before being used.
- **CI/CD Integration:** Pipeline integration is a possible future extension, not a completed feature in the current implementation.
- **Development Scope:** This project should not be treated as a production security control without further review, hardening and testing.

---

## Future Improvements

- Integrate infrastructure security checks into a **CI/CD pipeline** using GitHub Actions.
- Add **AWS CloudWatch metrics** for cloud resource monitoring.
- Implement Terraform drift detection between declared configuration and live AWS resources.
- Add cost analysis for proposed infrastructure changes.
- Expand security policy coverage and compliance reporting.

---

## Repository

- **GitHub:** [sunidhi-17/CLOUDAI](https://github.com/sunidhi-17/CLOUDAI)
- **Issues:** [Report an Issue](https://github.com/sunidhi-17/CLOUDAI/issues)

---

<p align="center">

**Cloud Sentinel AI: Secure infrastructure before it reaches deployment.**

</p>
