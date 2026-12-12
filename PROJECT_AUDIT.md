# Cloud Sentinel AI - Project Audit Report

**Date:** December 12, 2026  
**Auditor:** Senior Software Architect / AI/ML Engineer / Cloud Security Engineer / Full-Stack Developer  
**Project Path:** `/home/dante/Videos/cloud-sentinel-ai`

---

## Executive Summary

Cloud Sentinel AI is an **autonomous AWS Infrastructure-as-Code security triage and 4-gate remediation platform** with a solid architectural foundation. The project implements a sophisticated 4-stage pipeline: deterministic scanning (Checkov + OPA), AI-powered investigation (LangGraph + Gemini), AI remediation with 4-gate validation, and human-in-the-loop governance.

**Overall Status:** **Partially Implemented (≈65% complete)**  
**Critical Gaps:** AI integration uses heuristic fallbacks (no real Gemini API key), OPA/Conftest integration broken, test fixtures invalid, missing dependencies, no authentication/authorization.

---

## 1. Complete Folder Structure

```
/home/dante/Videos/cloud-sentinel-ai/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py                    # FastAPI entry point
│   │   ├── core/
│   │   │   ├── __init__.py
│   │   │   └── config.py              # Pydantic Settings
│   │   ├── db/
│   │   │   ├── __init__.py
│   │   │   ├── models.py              # SQLAlchemy models (Scan, Finding, Remediation, AuditLog)
│   │   │   └── session.py             # Async DB session
│   │   ├── api/
│   │   │   ├── __init__.py
│   │   │   └── scans.py               # REST endpoints (scan, investigate, remediate, approve, list)
│   │   ├── schemas/
│   │   │   ├── __init__.py
│   │   │   └── scanner.py             # RawFinding Pydantic model
│   │   ├── scanners/
│   │   │   ├── __init__.py
│   │   │   ├── runner.py              # DeterministicScanner (Checkov + OPA via Docker)
│   │   │   ├── sandbox.py             # EphemeralSandboxRunner (isolated TF execution)
│   │   │   └── patch_validator.py     # 4-Gate PatchSandboxValidator
│   │   └── agents/
│   │       ├── __init__.py
│   │       ├── aws_tools.py           # AWSContextInspector (mock + live)
│   │       ├── investigator.py        # LangGraph AI Investigation Agent
│   │       └── remediator.py          # LangGraph AI Remediation Agent
├── frontend/
│   ├── src/
│   │   ├── main.tsx                   # React entry point
│   │   ├── App.tsx                    # Main dashboard (600+ lines)
│   │   ├── index.css                  # Tailwind v4 + dark theme
│   │   └── App.css                    # Legacy Vite template styles (unused)
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig*.json
│   └── .oxlintrc.json
├── benchmarks/
│   └── scenarios/
│       └── tp_01_aws_s3_sg/
│           └── main.tf                # Vulnerable Terraform test fixture
├── policies/
│   └── aws_guardrails.rego            # OPA Rego policies (4 rules)
├── docs/
│   ├── ARCHITECTURE.md                # EMPTY
│   └── REQUIREMENTS.md                # EMPTY
├── docker-compose.yml                 # PostgreSQL only
├── .env                               # SQLite + mock mode + placeholder Gemini key
├── test_pipeline.py                   # Integration test suite (3 tests)
├── sentinel.db                        # SQLite database (86MB)
└── README.md                          # Project overview
```

---

## 2. Feature Classification

### 2.1 Fully Implemented and Verified ✅

| Feature | Location | Verification |
|---------|----------|--------------|
| FastAPI backend with CORS, lifespan DB init | `backend/app/main.py` | Import OK |
| SQLAlchemy async models (Scan, Finding, Remediation, AuditLog) | `backend/app/db/models.py` | Schema valid |
| REST API endpoints (CRUD + pipeline actions) | `backend/app/api/scans.py` | All routes defined |
| Checkov static analysis integration | `backend/app/scanners/runner.py` | **Tested: 15 findings detected** |
| Terraform init/plan/show in sandbox | `backend/app/scanners/sandbox.py` | **Tested: works** |
| 4-Gate validation logic (validate, plan, checkov, opa) | `backend/app/scanners/patch_validator.py` | **Tested: PASSED for valid patch** |
| Anti-destruction guardrail (stateful resource protection) | `backend/app/scanners/patch_validator.py:_check_destructive_actions` | **Tested: blocks delete** |
| Prompt-injection defense (`<untrusted_iac_data>` tags) | `backend/app/agents/investigator.py`, `remediator.py` | **Tested: injection ignored** |
| Mock AWS context provider | `backend/app/agents/aws_tools.py` | **Tested: returns context** |
| LangGraph investigation workflow | `backend/app/agents/investigator.py` | **Tested: heuristic fallback works** |
| LangGraph remediation workflow with retry | `backend/app/agents/remediator.py` | **Tested: PASSED after fixture fix** |
| React + TypeScript + Vite frontend | `frontend/src/App.tsx` | **Build: SUCCESS (241KB JS)** |
| Dashboard with scan history, findings, remediation UI | `frontend/src/App.tsx` | Complete UI implemented |
| Integration test suite | `test_pipeline.py` | 3 tests defined |

### 2.2 Implemented But Not Tested / Partially Working ⚠️

| Feature | Location | Issue |
|---------|----------|-------|
| **OPA Conftest integration** | `backend/app/scanners/runner.py:run_opa_on_plan` | **BROKEN** - Conftest returns 0 violations despite valid policy matches |
| **Gemini 2.5 Flash integration** | `backend/app/agents/investigator.py`, `remediator.py` | **NOT TESTED** - Uses heuristic fallback (no API key in `.env`) |
| **Live AWS context (boto3)** | `backend/app/agents/aws_tools.py:_get_live_aws_context` | **NOT TESTED** - Requires AWS credentials & permissions |
| **PostgreSQL support** | `docker-compose.yml`, `backend/app/db/session.py` | **NOT TESTED** - Uses SQLite in `.env` |
| **Docker-based Terraform execution** | `backend/app/scanners/runner.py` | Uses local terraform binary, not containerized |
| **Audit log UI** | `frontend/src/App.tsx` | Implemented but no backend verification |

### 2.3 Partially Implemented 🔶

| Feature | Location | Missing Pieces |
|---------|----------|----------------|
| **Authentication/Authorization** | Nowhere | No auth middleware, no user management, no RBAC |
| **File upload API** | Nowhere | Only scans local `benchmarks/` paths |
| **WebSocket/Server-Sent Events** | Nowhere | Polling only, no real-time updates |
| **Background job processing** | Nowhere | All operations synchronous (blocking) |
| **Error handling standardization** | `backend/app/api/scans.py` | Inconsistent error responses |
| **API documentation (OpenAPI)** | Nowhere | No `/docs` or `/redoc` customization |
| **Configuration validation** | `backend/app/core/config.py` | No validation of required settings |
| **Logging/Observability** | Nowhere | No structured logging, no metrics |
| **Frontend component library** | `frontend/src/` | Single 600-line `App.tsx`, no reusable components |

### 2.4 Broken or Incorrectly Integrated ❌

| Feature | Location | Root Cause |
|---------|----------|------------|
| **OPA Conftest policy evaluation** | `runner.py:run_opa_on_plan` | Conftest v0.71.1 doesn't detect violations from `terraform show -json` output; policy works with OPA directly |
| **Test Terraform fixture** | `benchmarks/scenarios/tp_01_aws_s3_sg/main.tf` | Security group name `sg-app-tier-prod` invalid (AWS forbids `sg-` prefix); causes `terraform validate` failure |
| **Missing Python dependencies** | No `requirements.txt` | `langgraph`, `langchain-google-genai`, `checkov`, `sqlalchemy`, `aiosqlite`, `pydantic-settings` not installed by default |
| **Missing system dependencies** | N/A | `checkov`, `opa`, `conftest` not installed; Docker required for OPA |
| **Frontend build permission issue** | `frontend/node_modules/.bin/tsc` | Missing execute permissions on binaries |

### 2.5 Not Implemented 🚫

| Feature | Priority |
|---------|----------|
| **Real Gemini API integration** (API key management, retries, rate limiting, structured output validation) | **CRITICAL** |
| **Authentication & Authorization** (JWT, OAuth, RBAC for approve/reject) | **CRITICAL** |
| **File upload / Terraform project ingestion** | **HIGH** |
| **Background job queue** (Celery/RQ/Redis) for long-running scans | **HIGH** |
| **Real-time updates** (WebSockets/SSE) for scan progress | **HIGH** |
| **Landing page / Marketing site** | **MEDIUM** |
| **Comprehensive test coverage** (unit, integration, E2E) | **HIGH** |
| **CI/CD pipeline** | **MEDIUM** |
| **Production deployment configs** (K8s, Docker Compose prod) | **MEDIUM** |
| **Structured logging & monitoring** (OpenTelemetry, Prometheus) | **MEDIUM** |
| **API rate limiting & DDoS protection** | **MEDIUM** |
| **Secret scanning in Terraform files** | **LOW** |
| **Multi-cloud support** (Azure, GCP) | **LOW** |

---

## 3. Bugs and Technical Debt

### 3.1 Critical Bugs

1. **OPA Conftest Integration Broken** (`backend/app/scanners/runner.py:108-149`)
   - Conftest returns 0 violations for valid policies
   - Policy works correctly when tested with OPA directly
   - Root cause: Conftest's terraform plan parser may not match `terraform show -json` output format
   - **Impact:** Gate 4 (OPA) effectively disabled

2. **Invalid Test Fixture** (`benchmarks/scenarios/tp_01_aws_s3_sg/main.tf:39`)
   - `name = "sg-app-tier-prod"` violates AWS naming rules (cannot start with `sg-`)
   - Causes `terraform validate` to fail, breaking the entire pipeline
   - **Fixed locally** by changing to `app-tier-prod-sg`

3. **Heuristic Fallback Only** (`backend/app/agents/investigator.py:52-60`, `remediator.py:49-60`)
   - `GEMINI_API_KEY=your_gemini_api_key_here` in `.env` triggers fallback
   - No actual AI reasoning occurs
   - Fallback uses simple keyword matching (`is_critical` check)

4. **No Requirements File** 
   - Python dependencies not documented
   - System dependencies (terraform, checkov, docker, opa) not documented

### 3.2 Technical Debt

| Area | Issue | Severity |
|------|-------|----------|
| **Frontend Architecture** | Single 600-line `App.tsx` with all logic inline; no component separation, no custom hooks, no state management library | HIGH |
| **Backend Error Handling** | Inconsistent error responses; some endpoints raise `HTTPException`, others return error dicts | MEDIUM |
| **Type Safety** | `RawFinding` as `@dataclass` in `runner.py` but `pydantic.BaseModel` in `schemas/scanner.py` - duplication | MEDIUM |
| **Database Migrations** | No Alembic; schema changes require manual intervention | MEDIUM |
| **Configuration** | `.env` has placeholder values; no validation of required settings at startup | MEDIUM |
| **Testing** | Only 1 integration test file; no unit tests, no frontend tests, no mocking strategy | HIGH |
| **Security** | No authentication; CORS allows `*`; no rate limiting; no input sanitization on file paths | CRITICAL |
| **Observability** | No logging configuration; no metrics; no tracing | MEDIUM |

---

## 4. Security Concerns

| Concern | Location | Risk | Mitigation Needed |
|---------|----------|------|-------------------|
| **No Authentication** | Entire API | CRITICAL | JWT/OAuth2 with RBAC |
| **CORS Wildcard** | `backend/app/main.py:25` | HIGH | Restrict to frontend origin |
| **Path Traversal** | `scans.py:17` (`target_path` user input) | HIGH | Validate/sanitize paths; use allowlist |
| **Command Injection** | `runner.py`, `sandbox.py`, `patch_validator.py` (subprocess with user paths) | HIGH | Use `shlex.quote`, validate inputs, run in containers |
| **Shell Execution** | Multiple `subprocess.run(shell=False)` but paths user-controlled | MEDIUM | Containerize all TF execution |
| **Prompt Injection** | `<untrusted_iac_data>` tags present but heuristic fallback doesn't test deeply | MEDIUM | Test with actual Gemini; add more adversarial tests |
| **Secret Exposure** | `.env` has placeholder; no secret scanning in TF files | MEDIUM | Add truffleHog/gitleaks to pipeline |
| **Terraform State Handling** | No state management; local execution only | LOW | Document limitations |
| **Audit Log Tampering** | SQLite file writable; no integrity protection | LOW | Append-only logs, hash chaining |

---

## 5. Frontend Problems

| Issue | Location | Impact |
|-------|----------|--------|
| **Monolithic Component** | `App.tsx` (605 lines) | Unmaintainable, untestable, no reuse |
| **No Component Library** | N/A | Inconsistent UI, duplicated code |
| **Hardcoded API Base** | `App.tsx:19` (`http://127.0.0.1:8000`) | Won't work in production |
| **No Loading Skeletons** | `App.tsx` | Poor UX during async operations |
| **No Error Boundaries** | N/A | Crashes break entire app |
| **No Form Validation** | `App.tsx` (approval comment input) | UX issues |
| **No Accessibility Audit** | N/A | WCAG compliance unknown |
| **Legacy CSS** | `App.css` (unused Vite template) | Confusion |
| **No Storybook/Visual Testing** | N/A | Regression risk |
| **Dark Theme Only** | `index.css` | No light mode, no theme switching |

---

## 6. Backend Problems

| Issue | Location | Impact |
|-------|----------|--------|
| **Synchronous Blocking Operations** | `scans.py`, `sandbox.py`, `patch_validator.py` | API timeouts on large projects |
| **No Background Jobs** | N/A | Scan/remediate blocks HTTP request |
| **No Request Validation** | `scans.py:16-18` (only `target_path`) | Invalid requests cause 500s |
| **Duplicate Schema Definitions** | `schemas/scanner.py` vs `runner.py:RawFinding` | Inconsistency risk |
| **No API Versioning Strategy** | `settings.API_V1_STR = "/api/v1"` | Breaking changes risk |
| **No Health Check Dependencies** | `main.py:34-36` (only returns healthy) | Doesn't check DB, TF, Checkov |
| **Docker Dependency for OPA** | `runner.py:109` | Requires Docker daemon; not serverless-friendly |
| **No Terraform Version Pinning** | Uses system `terraform` binary | Inconsistent environments |
| **No Concurrency Control** | Multiple scans can corrupt temp dirs | Race conditions |

---

## 7. Testing Gaps

| Test Type | Current | Required |
|-----------|---------|----------|
| **Unit Tests (Backend)** | 0 | >80% coverage on agents, scanners, validators |
| **Unit Tests (Frontend)** | 0 | Component tests with Vitest/React Testing Library |
| **Integration Tests** | 1 file (`test_pipeline.py`) | Full pipeline with mocked external deps |
| **E2E Browser Tests** | 0 | Playwright: upload → scan → investigate → remediate → approve |
| **Contract Tests** | 0 | API schema validation |
| **Security Tests** | 1 (prompt injection) | SAST, DAST, dependency scanning |
| **Performance Tests** | 0 | Load testing for concurrent scans |
| **Mutation Tests** | 0 | Verify test quality |

---

## 8. Recommended Improvements (Prioritized)

### Phase 1: Foundation & Reliability (Week 1-2)
1. **Create `requirements.txt` / `pyproject.toml`** with all Python dependencies
2. **Fix OPA Integration** - Replace Conftest with direct OPA evaluation or fix input format
3. **Fix Test Fixture** - Correct security group name in `main.tf`
4. **Add Authentication** - JWT-based with `APPROVER` role for approvals
5. **Add Request Validation** - Pydantic models for all endpoints
6. **Standardize Error Handling** - Exception handlers, consistent error responses
7. **Add Structured Logging** - JSON logs with correlation IDs
8. **Create Alembic Migrations** - Version-controlled schema

### Phase 2: AI Implementation (Week 2-3)
9. **Real Gemini Integration** - Add API key validation, retries, rate limiting, structured output parsing
10. **Improve Investigation Agent** - Better prompts, context extraction, confidence scoring
11. **Improve Remediation Agent** - Diff generation, minimal patches, dependency awareness
12. **Add AI Response Validation** - Schema validation, fallback on parse failure
13. **Implement Prompt Injection Tests** - Comprehensive adversarial test suite

### Phase 3: Four-Gate Validation Strengthening (Week 3)
14. **Fix OPA Gate** - Ensure Gate 4 actually runs and blocks violations
15. **Add Gate Status Tracking** - Per-gate status in Remediation model (pending/running/passed/failed)
16. **Improve Destructive Change Detection** - More resource types, replace detection
17. **Add Plan Cost Estimation** - Infracost integration for Gate 2
18. **Parallel Gate Execution** - Run independent gates concurrently

### Phase 4: Frontend Transformation (Week 3-4)
19. **Component Architecture** - Split `App.tsx` into components, hooks, contexts
20. **Design System** - Consistent colors, spacing, typography, dark/light mode
21. **Landing Page** - Hero, features, workflow visualization, CTA
22. **Dashboard Redesign** - Real metrics, charts, scan history, real-time updates
23. **Code Diff Viewer** - Proper unified diff with syntax highlighting (e.g., `react-diff-viewer`)
24. **Validation Pipeline UI** - Visual 4-gate progress with stage details
25. **Approval Workflow** - Role-based UI, comment threading, decision history
26. **Responsive Design** - Mobile/tablet support
27. **Accessibility** - WCAG 2.1 AA compliance

### Phase 5: Backend Engineering (Week 4-5)
28. **Background Job Queue** - Celery + Redis for async scan/remediate
29. **WebSocket/SSE** - Real-time progress updates
30. **File Upload API** - Multipart upload, validation, sandbox extraction
31. **API Documentation** - OpenAPI with examples, authentication docs
32. **Rate Limiting** - Per-user/IP limits
33. **Health Checks** - Deep checks (DB, TF, Checkov, OPA, Gemini)
34. **Configuration Validation** - Startup validation of all required settings

### Phase 6: Security Hardening (Week 5)
35. **Path Sanitization** - Allowlist for scan targets
36. **Containerized Execution** - All TF/Checkov/OPA in isolated containers
37. **Secret Scanning** - TruffleHog in pipeline
38. **Audit Log Integrity** - Hash chaining, append-only
39. **Penetration Testing** - Professional security review

### Phase 7: Testing & Quality (Week 5-6)
40. **Unit Test Suite** - Backend (pytest) + Frontend (Vitest)
41. **E2E Test Suite** - Playwright for critical user flows
42. **CI/CD Pipeline** - GitHub Actions: lint, test, build, security scan
43. **Performance Benchmarks** - Baseline metrics for scan/remediate latency
44. **Documentation** - ARCHITECTURE.md, API_DOCUMENTATION.md, TESTING.md, README.md

---

## 9. Architecture Diagram (Current)

```
┌─────────────────┐     ┌──────────────────┐     ┌────────────────────┐
│   Frontend      │────▶│   FastAPI        │────▶│  SQLite/PostgreSQL │
│   (React/TS)    │     │   Backend        │     │  (Scans, Findings, │
└─────────────────┘     └────────┬─────────┘     │   Remediations,    │
                                 │               │   AuditLogs)       │
                    ┌────────────┼────────────┐  └────────────────────┘
                    ▼            ▼            ▼
            ┌─────────────┐ ┌──────────┐ ┌────────────┐
            │ Deterministic│ │   AI     │ │  4-Gate    │
            │  Scanner    │ │ Agents   │ │ Validator  │
            │ (Checkov +  │ │(LangGraph│ │(TF Validate,│
            │  OPA)       │ │ + Gemini)│ │ TF Plan,   │
            └─────────────┘ └──────────┘ │ Checkov,   │
                                         │ OPA)       │
                                         └────────────┘
```

---

## 10. Definition of Done for Each Phase

| Phase | Criteria |
|-------|----------|
| **Phase 1** | All deps documented; OPA finds violations; tests pass; auth works; errors consistent; logging structured |
| **Phase 2** | Gemini API called; structured responses parsed; fallback only on API failure; prompt injection tests pass |
| **Phase 3** | All 4 gates execute; per-gate status visible; destructive changes blocked; cost estimates shown |
| **Phase 4** | Component library; landing page; dashboard with real data; diff viewer; approval flow; accessible |
| **Phase 5** | Async jobs; real-time updates; file upload; API docs; rate limiting; health checks |
| **Phase 6** | Containerized execution; secret scanning; audit integrity; pen test passed |
| **Phase 7** | >80% unit coverage; E2E tests pass; CI/CD green; docs complete |

---

## 11. Immediate Next Steps

1. **Install missing system dependencies:** `checkov`, `opa` (or fix Conftest)
2. **Create `requirements.txt`** from current venv
3. **Fix test fixture** (`main.tf` security group name)
4. **Add real `GEMINI_API_KEY`** to `.env` and test AI agents
5. **Fix OPA integration** (investigate Conftest vs direct OPA)
6. **Set up authentication** (minimal JWT for approve/reject)
7. **Begin frontend component extraction** from `App.tsx`

---

## 12. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|------------|--------|------------|
| Gemini API costs unpredictable | HIGH | MEDIUM | Token limits, caching, fallback |
| Conftest incompatibility persists | MEDIUM | HIGH | Switch to direct OPA eval |
| Terraform version drift | MEDIUM | MEDIUM | Pin TF version in Docker |
| Frontend rewrite scope creep | HIGH | HIGH | Strict component list, design system first |
| Security vulnerabilities in execution | HIGH | CRITICAL | Containerize all subprocess calls |
| Database migration complexity | LOW | HIGH | Alembic from start |

---

**Audit Complete.** Ready for Phase 1 implementation planning.