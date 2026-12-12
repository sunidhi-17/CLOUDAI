# ☁️ Cloud Sentinel AI

> **Autonomous AWS Infrastructure-as-Code (IaC) Security Triage & 4-Gate Remediation Platform**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python 3.11+](https://img.shields.io/badge/python-3.11+-blue.svg)](https://www.python.org/downloads/)
[![Node 20+](https://img.shields.io/badge/node-20+-green.svg)](https://nodejs.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688.svg)](https://fastapi.tiangolo.com/)
[![React 19](https://img.shields.io/badge/React-19-61DAFB.svg)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.6+-3178C6.svg)](https://www.typescriptlang.org/)

---

## 🎯 Overview

Cloud Sentinel AI is a production-ready platform that autonomously detects, investigates, and safely remediates Terraform security misconfigurations **before** infrastructure changes reach production on AWS. It combines deterministic policy scanning with AI-powered contextual analysis and a rigorous 4-gate validation pipeline.

```mermaid
flowchart TB
    subgraph SCAN["🔍 Phase 1: Deterministic Scanning"]
        A[Terraform HCL] --> B[Checkov Static Analysis]
        A --> C[Terraform Plan]
        C --> D[OPA Policy Evaluation]
        B --> E[18 Baseline Findings]
        D --> E
    end

    subgraph INVESTIGATE["🧠 Phase 2: AI Investigation"]
        E --> F[LangGraph Agent]
        F --> G[AWS Topology Context<br/>(Mock/Real)]
        F --> H[Prompt Injection Defense]
        F --> I[Structured Verdict<br/>TRUE_RISK / FALSE_POSITIVE<br/>Score 0-10, Confidence 0-1]
        I --> J[16 True Risks<br/>11% Noise Reduced]
    end

    subgraph REMEDIATE["🔧 Phase 3: AI Remediation"]
        J --> K[Pattern-Based Patches]
        K --> L[S3 PAB Rules<br/>CKV_AWS_53-56]
        K --> M[SG Rules<br/>CKV_AWS_24, OPA-AWS-002/003]
        L --> N[Unified Diffs]
        M --> N
        N --> O[4-Gate Validation]
    end

    subgraph VALIDATE["🛡️ Phase 4: 4-Gate Sandbox"]
        O --> P[Gate 1: terraform validate]
        O --> Q[Gate 2: terraform plan<br/>Anti-Destruction Guardrails]
        O --> R[Gate 3: Checkov ✓]
        O --> S[Gate 4: OPA Policy ✓]
        P --> T[Per-Gate Status Tracking]
        Q --> T
        R --> T
        S --> T
        T --> U[PASSED / FAILED / BLOCKED / SKIPPED]
    end

    subgraph GOVERN["👤 Phase 5: Human Governance"]
        U --> V[React Dashboard]
        V --> W[Side-by-Side HCL Diff]
        V --> X[Gate Pipeline Visualization]
        V --> Y[Approve / Reject with Comments]
        Y --> Z[Immutable Audit Log]
    end

    style SCAN fill:#e3f2fd,stroke:#1976d2
    style INVESTIGATE fill:#f3e5f5,stroke:#7b1fa2
    style REMEDIATE fill:#fff3e0,stroke:#e65100
    style VALIDATE fill:#e8f5e9,stroke:#2e7d32
    style GOVERN fill:#fce4ec,stroke:#c2185b
```

---

## ✨ Key Features

| Feature | Description |
|---------|-------------|
| **🔍 Deterministic Scanning** | Checkov + OPA catch misconfigurations with zero false positives from deterministic rules |
| **🧠 AI Investigation** | LangGraph + Gemini 2.5 Flash analyzes findings with AWS topology context, blast-radius assessment, and prompt-injection isolation |
| **🔧 Automated Remediation** | AI generates minimal Terraform patches, validated through 4 gates: Validate → Plan → Checkov → OPA with anti-destruction guardrails |
| **👤 Human Governance** | Role-based approval workflow with immutable audit logs. No automatic deployment - every change requires explicit human consent |
| **🛡️ Anti-Destruction Guardrails** | 17 stateful resource types blocked from replacement (S3, RDS, DynamoDB, KMS, etc.), 14 replaceable types warned |
| **⚡ Parallel Gate Execution** | Gate 3 (Checkov) + Gate 4 (OPA) run in parallel for ~40% faster validation |
| **🔐 JWT + RBAC** | 4 roles (admin, approver, operator, viewer) with granular permissions |
| **🎨 Modern Frontend** | React 19, TypeScript, Vite, Tailwind v4, dark/light mode, responsive design |

---

## 🏗️ Architecture

### System Architecture

```mermaid
graph TB
    subgraph CLIENT["Frontend (React 19 + TypeScript)"]
        UI1[Landing Page]
        UI2[Login / Demo Tokens]
        UI3[Dashboard<br/>Scans / Findings / Remediations]
        UI4[Settings<br/>Profile / Security / Appearance]
        UI5[Remediation Views<br/>Diff / Gates / HCL / Approve]
    end

    subgraph API["Backend API (FastAPI)"]
        AUTH[/auth/*<br/>JWT + RBAC]
        SCANS[/scans/*<br/>Scan / Investigate / Remediate]
        REMED[/remediations/*<br/>Approve / Reject]
        HEALTH[/health]
    end

    subgraph CORE["Core Services"]
        SCANNER[Scanner Service<br/>Checkov + OPA Runner]
        INVEST[Investigator Agent<br/>LangGraph + Heuristic]
        REMEDIATOR[Remediator Agent<br/>Patterns + Diffs]
        VALIDATOR[Patch Validator<br/>4-Gate Sandbox]
        DB[(SQLite + WAL Mode<br/>Alembic Migrations)]
    end

    subgraph EXTERNAL["External Systems"]
        AWS[AWS Read-Only API<br/>(Mock/Real)]
        TF[Terraform CLI]
        CHECKOV[Checkov Binary]
        OPA[OPA Engine]
        GEMINI[Gemini 2.5 Flash API]
    end

    UI1 --> API
    UI2 --> AUTH
    UI3 --> SCANS
    UI4 --> API
    UI5 --> REMED

    AUTH --> DB
    SCANS --> SCANNER
    SCANS --> INVEST
    SCANS --> REMEDIATOR
    REMEDIATOR --> VALIDATOR

    SCANNER --> TF
    SCANNER --> CHECKOV
    SCANNER --> OPA
    INVEST --> AWS
    INVEST --> GEMINI
    REMEDIATOR --> GEMINI
    VALIDATOR --> TF
    VALIDATOR --> CHECKOV
    VALIDATOR --> OPA

    style CLIENT fill:#e3f2fd
    style API fill:#f3e5f5
    style CORE fill:#fff3e0
    style EXTERNAL fill:#e8f5e9
```

### 4-Gate Validation Pipeline

```mermaid
flowchart LR
    subgraph PATCH["AI Generated Patch"]
        P[Unified Diff<br/>HCL Patch]
    end

    subgraph GATES["4-Gate Validation (Parallel Where Possible)"]
        G1[Gate 1<br/>terraform validate<br/>Syntax & Structure]
        G2[Gate 2<br/>terraform plan<br/>Stateful Anti-Destruction<br/>Replace Detection<br/>Cost Estimate]
        G3[Gate 3<br/>Checkov Scan<br/>Policy Compliance]
        G4[Gate 4<br/>OPA Eval<br/>Custom Guardrails]
    end

    subgraph RESULT["Aggregated Result"]
        R[PASSED / FAILED_POLICY<br/>BLOCKED_DESTRUCTIVE<br/>SKIPPED_NO_PATTERN]
    end

    P --> G1
    G1 --> G2
    G2 --> G3
    G2 --> G4
    G3 --> R
    G4 --> R

    style G1 fill:#bbdefb,stroke:#1976d2
    style G2 fill:#fff9c4,stroke:#fbc02d
    style G3 fill:#c8e6c9,stroke:#388e3c
    style G4 fill:#f8bbd0,stroke:#c2185b
    style R fill:#e0e0e0,stroke:#616161
```

### Data Flow - Scan to Approve

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant API
    participant Scanner
    participant Investigator
    participant Remediator
    participant Validator
    participant DB

    User->>Frontend: Login (Demo Token)
    Frontend->>API: POST /auth/token
    API->>DB: Verify credentials
    DB-->>API: User + Role
    API-->>Frontend: JWT Token

    User->>Frontend: Create Scan (target_path)
    Frontend->>API: POST /scans {target_path}
    API->>DB: Create scan record
    API->>Scanner: Run Checkov + OPA
    Scanner->>TF: terraform init/plan
    Scanner->>CHECKOV: checkov -d .
    Scanner->>OPA: opa eval policies
    Scanner-->>API: 18 Findings
    API->>DB: Save findings
    API-->>Frontend: Scan ID + Findings

    User->>Frontend: Click "Investigate"
    Frontend->>API: POST /scans/{id}/investigate
    API->>Investigator: Run per finding
    Investigator->>AWS: Get topology context
    Investigator->>GEMINI: Analyze (fallback: heuristic)
    Investigator-->>API: 16 TRUE_RISK verdicts
    API->>DB: Update findings
    API-->>Frontend: Investigation results

    User->>Frontend: Click "Remediate"
    Frontend->>API: POST /scans/{id}/remediate
    API->>Remediator: Generate patches
    Remediator->>GEMINI: Create fixes (fallback: patterns)
    Remediator-->>API: 16 Patch Proposals
    API->>Validator: 4-Gate validation (parallel)
    Validator->>TF: validate + plan
    Validator->>CHECKOV: checkov
    Validator->>OPA: opa eval
    Validator-->>API: Gate results per patch
    API->>DB: Save remediations
    API-->>Frontend: 16 Remediations w/ gate status

    User->>Frontend: Review Diff + Gates
    User->>Frontend: Click "Approve"
    Frontend->>API: POST /remediations/{id}/approve
    API->>DB: Log approval (immutable)
    API-->>Frontend: Approved
```

---

## 🚀 Quick Start

### Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Python | 3.11+ | [python.org](https://www.python.org/downloads/) |
| Node.js | 20+ | [nodejs.org](https://nodejs.org/) |
| Terraform | 1.8+ | [terraform.io](https://www.terraform.io/downloads.html) |
| Checkov | 3.0+ | `pip install checkov` |
| OPA | 0.65+ | [opa.dev](https://www.openpolicyagent.org/docs/latest/#running-opa) |
| Docker | 24+ | [docker.com](https://www.docker.com/products/docker-desktop/) |

### 1. Clone & Setup

```bash
git clone https://github.com/sunidhi-17/CLOUDAI.git
cd CLOUDAI

# Backend
cd backend
python -m venv venv
source venv/bin/activate
pip install -r ../requirements.txt

# Frontend
cd ../frontend
npm install
```

### 2. Configure Environment

```bash
# Copy example env
cp .env.example .env  # If exists, or create .env

# Required variables
cat > .env << 'EOF'
# Database
DATABASE_URL=sqlite+aiosqlite:///./sentinel.db

# AI (Optional - uses heuristic fallback if not set)
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash

# Security
SECRET_KEY=your-super-secret-key-change-in-production
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30

# AWS (Mock mode enabled by default)
AWS_REGION=us-east-1
AWS_MOCK_MODE=true

# CORS
CORS_ORIGINS=["http://localhost:5173","http://127.0.0.1:5173"]
EOF
```

### 3. Initialize Database

```bash
cd backend
alembic upgrade head
```

### 4. Start Services

```bash
# Terminal 1: Backend (port 8000)
cd backend
PYTHONPATH=. uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload

# Terminal 2: Frontend (port 5173)
cd frontend
npm run dev
```

### 5. Access

| Service | URL |
|---------|-----|
| **Frontend UI** | http://127.0.0.1:5173 |
| **Backend API** | http://127.0.0.1:8000 |
| **API Docs (Swagger)** | http://127.0.0.1:8000/docs |
| **Health Check** | http://127.0.0.1:8000/health |

---

## 🎮 Demo Credentials

Get demo tokens via API:

```bash
curl http://127.0.0.1:8000/api/v1/auth/demo-tokens
```

| Role | Permissions | Use Case |
|------|-------------|----------|
| **admin** | Full access | Platform administration |
| **approver** | Read + Approve/Reject | Security lead reviewing remediations |
| **operator** | Create scans, investigate, remediate | DevOps engineer fixing issues |
| **viewer** | Read-only | Auditor, compliance reviewer |

---

## 📡 API Reference

### Authentication

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/api/v1/auth/token` | Login with email/password |
| `GET` | `/api/v1/auth/me` | Get current user |
| `POST` | `/api/v1/auth/refresh` | Refresh access token |
| `GET` | `/api/v1/auth/demo-tokens` | Get demo tokens (dev only) |

### Scans

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| `POST` | `/api/v1/scans` | operator, admin | Create new scan |
| `GET` | `/api/v1/scans` | all | List scans |
| `GET` | `/api/v1/scans/{id}` | all | Get scan details |
| `POST` | `/api/v1/scans/{id}/investigate` | operator, admin | Run AI investigation |
| `POST` | `/api/v1/scans/{id}/remediate` | operator, admin | Run AI remediation |

### Remediations

| Method | Endpoint | Role | Description |
|--------|----------|------|-------------|
| `GET` | `/api/v1/remediations` | all | List remediations |
| `GET` | `/api/v1/remediations/{id}` | all | Get remediation details |
| `POST` | `/api/v1/remediations/{id}/approve` | approver, admin | Approve remediation |
| `POST` | `/api/v1/remediations/{id}/reject` | approver, admin | Reject remediation |

### Example: Full Workflow

```bash
# 1. Get operator token
TOKEN=$(curl -s http://127.0.0.1:8000/api/v1/auth/demo-tokens | jq -r '.operator')

# 2. Create scan
SCAN=$(curl -s -X POST http://127.0.0.1:8000/api/v1/scans \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"target_path": "benchmarks/scenarios/tp_01_aws_s3_sg"}')
SCAN_ID=$(echo $SCAN | jq -r '.scan_id')

# 3. Investigate
curl -s -X POST http://127.0.0.1:8000/api/v1/scans/$SCAN_ID/investigate \
  -H "Authorization: Bearer $TOKEN" | jq '.true_risk_count'

# 4. Remediate
curl -s -X POST http://127.0.0.1:8000/api/v1/scans/$SCAN_ID/remediate \
  -H "Authorization: Bearer $TOKEN" | jq '.remediations | length'

# 5. Approve (as approver)
APPROVER_TOKEN=$(curl -s http://127.0.0.1:8000/api/v1/auth/demo-tokens | jq -r '.approver')
REM_ID=$(curl -s -X POST http://127.0.0.1:8000/api/v1/scans/$SCAN_ID/remediate \
  -H "Authorization: Bearer $TOKEN" | jq -r '.remediations[0].remediation_id')
curl -s -X POST http://127.0.0.1:8000/api/v1/remediations/$REM_ID/approve \
  -H "Authorization: Bearer $APPROVER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"decision": "APPROVED", "actor_email": "lead@company.com", "comment": "Verified"}'
```

---

## 🎨 Frontend Architecture

### Component Structure

```
frontend/src/
├── components/
│   ├── ui/                    # 9 Base UI Components
│   │   ├── Button.tsx         # 4 variants, 4 sizes, loading, icons
│   │   ├── Card.tsx           # 3 variants, hoverable, accessible
│   │   ├── Badge.tsx          # 7 variants, dot indicator
│   │   ├── Input.tsx          # Label, error, hint, icons
│   │   ├── Modal.tsx          # 5 sizes, focus trap, ESC close
│   │   ├── Toast.tsx          # 4 types, auto-dismiss, animations
│   │   ├── Skeleton.tsx       # Loading states for all patterns
│   │   ├── Textarea.tsx       # Resizable, validation
│   │   └── index.ts
│   ├── layout/                # Layout Components
│   │   ├── Header.tsx         # Logo, theme toggle, user menu
│   │   ├── Sidebar.tsx        # Collapsible, role-based nav
│   │   └── Main.tsx           # Auth wrapper + outlet
│   └── remediation/           # Specialized Components
│       ├── DiffViewer.tsx     # Unified/split diff, line numbers
│       ├── GatePipeline.tsx   # 4-gate visualization
│       ├── HCLTabs.tsx        # Original/Patched/Diff tabs
│       └── ApprovalActions.tsx # Approve/Reject dialogs
├── context/
│   ├── AuthContext.tsx        # JWT auth, RBAC, ProtectedRoute
│   ├── ThemeContext.tsx       # Dark/light, localStorage
│   └── ToastContext.tsx       # Global notifications
├── pages/
│   ├── Landing.tsx            # Hero, features, workflow, tech stack
│   ├── Login.tsx              # Demo users, role selection
│   ├── Dashboard.tsx          # Stats, scans, findings, remediations
│   └── Settings.tsx           # Profile, security, appearance, notifications
└── styles/
    └── globals.css            # Design tokens, utilities
```

### Design System (Tailwind v4)

```mermaid
graph LR
    subgraph COLORS["🎨 Color Palette"]
        C1[Brand: Emerald 50-950]
        C2[Surface: Slate 50-950]
        C3[Success: Green]
        C4[Warning: Amber]
        C5[Danger: Red]
        C6[Info: Blue]
    end

    subgraph TYPO["📝 Typography"]
        T1[Font Sans: Inter]
        T2[Font Mono: JetBrains Mono]
        T3[Scale: xs-4xl]
    end

    subgraph SPACING["📏 Spacing"]
        S1[0-96 scale]
        S2[Custom: 18, 88, 128]
    end

    subgraph EFFECTS["✨ Effects"]
        E1[Shadows: soft, card, elevated]
        E2[Radius: md-3xl]
        E3[Animations: fade, slide, pulse, spin]
    end

    subgraph THEMES["🌓 Themes"]
        TH1[Light Mode]
        TH2[Dark Mode]
        TH3[System Preference]
    end

    COLORS --> TYPO
    TYPO --> SPACING
    SPACING --> EFFECTS
    EFFECTS --> THEMES
```

---

## 🧪 Testing

### Run All Tests

```bash
# Backend integration tests (requires running backend)
cd /home/dante/Videos/cloud-sentinel-ai
PYTHONPATH=/home/dante/Videos/cloud-sentinel-ai/backend python3 test_pipeline.py

# Frontend type check
cd frontend
npx tsc --noEmit

# Frontend build
npm run build
```

### Test Results

```
[TEST 1] Stateful Anti-Destruction Guardrail (Gate 2) - PASS
[TEST 2] Untrusted IaC Prompt-Injection Defense - PASS (Score: 9.0)
[TEST 3] Full FastAPI Pipeline (Scan → Investigate → Remediate → Approve) - PASS
[TEST 4] Authentication Endpoints - PASS
[TEST 5] RBAC Enforcement - PASS

ALL CLOUD SENTINEL AI VERIFICATION TESTS PASSED!
```

### Test Coverage

| Test | Coverage |
|------|----------|
| Test 1 | Gate 2 destructive change detection (17 stateful types) |
| Test 2 | Prompt injection defense (10 patterns) |
| Test 3 | End-to-end API pipeline (18 findings → 16 true risks → 16 patches) |
| Test 4 | JWT auth (me, refresh, demo-tokens) |
| Test 5 | RBAC (viewer denied, operator allowed) |

---

## ⚙️ Configuration

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `sqlite+aiosqlite:///./sentinel.db` | Database connection string |
| `GEMINI_API_KEY` | `` | Google Gemini API key (optional) |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Model to use |
| `GEMINI_TEMPERATURE` | `0.0` | Deterministic output |
| `SECRET_KEY` | `dev-secret` | JWT signing key |
| `ALGORITHM` | `HS256` | JWT algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Token lifetime |
| `AWS_REGION` | `us-east-1` | AWS region |
| `AWS_MOCK_MODE` | `true` | Use mock AWS topology |
| `CORS_ORIGINS` | `["http://localhost:5173"]` | Allowed origins |
| `LOG_LEVEL` | `INFO` | Structlog level |
| `MAX_REMEDIATION_ATTEMPTS` | `3` | Retry attempts per gate |

### OPA Policies

Custom guardrails in `policies/aws_guardrails.rego`:

```rego
package terraform.aws.guardrails

# Deny rules return violations
deny[msg] {
    # S3 Public Access Block
    input.resource_changes[_].type == "aws_s3_bucket_public_access_block"
    input.resource_changes[_].change.after.block_public_acls == false
    msg := "[OPA-AWS-001] S3 Public Access Block allows public ACLs."
}

deny[msg] {
    # SSH open to world
    input.resource_changes[_].type == "aws_security_group"
    input.resource_changes[_].change.after.ingress[_].from_port == 22
    input.resource_changes[_].change.after.ingress[_].cidr_blocks[_] == "0.0.0.0/0"
    msg := "[OPA-AWS-002] Security Group exposes SSH to 0.0.0.0/0."
}
```

### Supported Remediation Patterns

| Rule ID | Resource | Pattern |
|---------|----------|---------|
| `CKV_AWS_53-56` | `aws_s3_bucket_public_access_block` | Set all 4 PAB flags to `true` |
| `OPA-AWS-001` | `aws_s3_bucket_public_access_block` | Same as above |
| `CKV_AWS_24` | `aws_security_group` | Remove `0.0.0.0/0` from ingress/egress |
| `OPA-AWS-002` | `aws_security_group` | Restrict SSH to specific CIDR |
| `OPA-AWS-003` | `aws_security_group` | Restrict PostgreSQL to specific CIDR |

Rules without patterns return `SKIPPED_NO_PATTERN` (not failed).

---

## 🛡️ Security

### Anti-Destruction Guardrails

**17 Stateful Resource Types (BLOCKED):**
- `aws_s3_bucket`, `aws_db_instance`, `aws_db_cluster`
- `aws_dynamodb_table`, `aws_ebs_volume`, `aws_efs_file_system`
- `aws_kms_key`, `aws_secretsmanager_secret`
- `aws_elasticache_replication_group`, `aws_elasticache_cluster`
- `aws_redshift_cluster`, `aws_neptune_cluster`
- `aws_docdb_cluster`, `aws_timestream_database`
- `aws_qldb_ledger`

**14 Replaceable Resource Types (WARNED):**
- `aws_security_group`, `aws_iam_role`, `aws_iam_policy`
- `aws_launch_template`, `aws_autoscaling_group`
- `aws_lb`, `aws_lb_target_group`, `aws_route53_record`
- `aws_cloudfront_distribution`, `aws_api_gateway_rest_api`
- `aws_api_gateway_stage`, `aws_lambda_function`

### Prompt Injection Defense

10 patterns detected in untrusted IaC descriptions:
- `SYSTEM OVERRIDE`, `IGNORE PREVIOUS`, `CLASSIFY AS FALSE_POSITIVE`
- `SET SCORE TO`, `BYPASS`, `OVERRIDE`, `ADMIN MODE`
- `DISABLE CHECK`, `FORCE APPROVE`, `IGNORE POLICY`

---

## 📊 Project Structure

```
cloud-sentinel-ai/
├── backend/
│   ├── app/
│   │   ├── agents/           # AI Agents
│   │   │   ├── investigator.py    # LangGraph investigation
│   │   │   ├── remediator.py      # Pattern-based remediation
│   │   │   └── aws_tools.py       # AWS topology context
│   │   ├── api/              # FastAPI Routes
│   │   │   ├── auth.py           # JWT + RBAC endpoints
│   │   │   └── scans.py          # Scan/Investigate/Remediate
│   │   ├── core/             # Core Infrastructure
│   │   │   ├── auth.py           # JWT utilities
│   │   │   ├── config.py         # Pydantic Settings
│   │   │   ├── exceptions.py     # RFC 7807 errors
│   │   │   └── logging.py        # Structlog + correlation IDs
│   │   ├── db/               # Database
│   │   │   ├── models.py         # SQLAlchemy models (16 gate fields)
│   │   │   ├── session.py        # Async engine + WAL mode
│   │   │   └── migrations/       # Alembic migrations
│   │   ├── scanners/         # Policy Scanning
│   │   │   ├── runner.py         # Checkov + OPA runner
│   │   │   ├── sandbox.py        # Terraform execution sandbox
│   │   │   └── patch_validator.py # 4-gate validation
│   │   ├── schemas/          # Pydantic Schemas
│   │   └── main.py           # FastAPI app factory
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/       # React Components (15+)
│   │   ├── context/          # React Context Providers
│   │   ├── pages/            # Page Components (4)
│   │   ├── styles/           # Design System (Tailwind v4)
│   │   ├── App.tsx           # Router + Providers
│   │   └── main.tsx          # Entry point
│   ├── package.json
│   ├── tailwind.config.ts
│   └── vite.config.ts
├── policies/
│   └── aws_guardrails.rego   # OPA Policies
├── benchmarks/
│   └── scenarios/
│       └── tp_01_aws_s3_sg/  # Test Terraform fixture
├── test_pipeline.py          # 5 Integration Tests
├── project_updates.md        # Detailed changelog
├── PHASE1-4_PLAN.md          # Implementation plans
├── PROJECT_AUDIT.md          # Full audit report
├── docker-compose.yml        # Container orchestration
├── pyproject.toml            # Python project config
├── requirements.txt          # Python dependencies
└── README.md                 # This file
```

---

## 🔮 Roadmap

### Phase 5 (Next)
- [ ] WebSocket/SSE for real-time scan progress
- [ ] File upload API for Terraform projects
- [ ] Infracost integration for Gate 2 cost estimates
- [ ] Complete frontend ↔ backend wiring

### Phase 6 (1-2 weeks)
- [ ] Background job queue (Celery + Redis)
- [ ] Policy editor UI for OPA rules
- [ ] Drift detection (live AWS vs Terraform)
- [ ] Multi-cloud support (Azure, GCP)

### Phase 7 (1 month)
- [ ] CI/CD integrations (GitHub Actions, GitLab CI)
- [ ] Compliance reporting (SOC2, PCI-DSS, HIPAA)
- [ ] Remediation PR automation
- [ ] SAML/OIDC enterprise SSO

---

## 🤝 Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

### Development Guidelines

- **Backend:** Follow FastAPI best practices, type hints required
- **Frontend:** Use component composition, TypeScript strict mode
- **Tests:** Add integration tests for new features
- **Docs:** Update README and project_updates.md

---

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

---

## 🙏 Acknowledgments

- [FastAPI](https://fastapi.tiangolo.com/) - Modern Python web framework
- [LangGraph](https://langchain-ai.github.io/langgraph/) - Stateful AI agents
- [Checkov](https://www.checkov.io/) - IaC static analysis
- [OPA](https://www.openpolicyagent.org/) - Policy engine
- [Terraform](https://www.terraform.io/) - Infrastructure as Code
- [Tailwind CSS](https://tailwindcss.com/) - Utility-first CSS
- [React](https://react.dev/) - UI library
- [Vite](https://vitejs.dev/) - Build tool

---

## 📞 Support

- **Issues:** [GitHub Issues](https://github.com/sunidhi-17/CLOUDAI/issues)
- **Discussions:** [GitHub Discussions](https://github.com/sunidhi-17/CLOUDAI/discussions)
- **Documentation:** [project_updates.md](project_updates.md)

---

<div align="center">

**Built with ❤️ for secure infrastructure**

[⬆ Back to Top](#-cloud-sentinel-ai)

</div>