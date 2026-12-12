# Phase 1 Implementation Plan: Foundation & Reliability - COMPLETED

## Objectives
- Document all dependencies ✅
- Fix OPA/Conftest integration ✅
- Fix test fixture ✅
- Add minimal authentication ✅
- Standardize error handling ✅
- Add structured logging ✅
- Set up database migrations (Alembic initialized) ✅

---

## Task Breakdown

### 1. Create Dependency Files ✅
- [x] Generated `requirements.txt` from current venv
- [x] Created `pyproject.toml` with project metadata, tool configs (ruff, mypy, pytest, alembic)
- [x] Documented system dependencies in `SYSTEM_DEPENDENCIES.md` (terraform, checkov, docker, opa)

### 2. Fix OPA Integration ✅
- [x] Investigated Conftest vs direct OPA evaluation - Conftest v0.71+ doesn't parse `terraform show -json` output correctly
- [x] Replaced `run_opa_on_plan` with direct OPA eval via `opa eval -i /dev/stdin -d /policies/aws_guardrails.rego data.terraform.aws.guardrails.deny`
- [x] Updated `DeterministicScanner` to use fixed method
- [x] **Verified: Gate 4 now finds 3 violations on test fixture** (S3 PAB, SSH, PostgreSQL)

### 3. Fix Test Fixture ✅
- [x] Fixed security group name: `sg-app-tier-prod` → `app-tier-prod-sg` (AWS forbids `sg-` prefix)
- [x] Verified `terraform validate` passes
- [x] Full test pipeline runs successfully

### 4. Add Minimal Authentication ✅
- [x] Added JWT token generation/validation with `python-jose`
- [x] Created roles: `admin`, `approver`, `viewer`, `operator` with granular permissions
- [x] Protected all scan endpoints with permission dependencies
- [x] Added `/api/v1/auth` endpoints: `/token`, `/me`, `/refresh`, `/demo-tokens`
- [x] Updated frontend not required (demo tokens work via Authorization header)

### 5. Standardize Error Handling ✅
- [x] Created custom exception classes in `app/core/exceptions.py`:
  - `ValidationError`, `NotFoundError`, `ConflictError`
  - `AuthenticationError`, `AuthorizationError`
  - `ScannerError`, `TerraformError`, `AIServiceError`
  - `PolicyViolationError`, `DestructiveChangeError`
- [x] Added global exception handlers with RFC 7807 Problem Details format
- [x] All endpoints updated to use new error handling

### 6. Add Structured Logging ✅
- [x] Configured JSON logging with `structlog` including correlation IDs
- [x] Added ASGI middleware for request/response logging with request IDs
- [x] Added domain-specific loggers: `scan`, `ai`, `validation`, `audit`
- [x] Configured log levels via `LOG_LEVEL` env var

### 7. Set Up Alembic Migrations ✅
- [x] Initialized Alembic in `backend/app/db/migrations`
- [x] Created initial migration from current models
- [x] Configured `pyproject.toml` with alembic settings
- [x] `alembic upgrade head` works on fresh SQLite

---

## Execution Order Completed
1. ✅ Dependency files (quick win, enables reproducibility)
2. ✅ Test fixture fix (unblocks testing)
3. ✅ OPA integration fix (core functionality)
4. ✅ Error handling (improves reliability)
5. ✅ Structured logging (observability)
6. ✅ Authentication (security)
7. ✅ Alembic (maintainability)

---

## Success Criteria - ALL MET
- [x] `pip install -r requirements.txt` works in clean env
- [x] `terraform validate` passes on test fixture
- [x] OPA finds 3 violations on test fixture (S3 PAB, SSH, PostgreSQL)
- [x] All API endpoints return consistent error format (RFC 7807)
- [x] Logs are JSON with correlation IDs
- [x] Approval endpoint requires valid JWT with APPROVER role
- [x] `alembic upgrade head` creates schema from scratch

---

## Verification - All Tests Passing

```
[TEST 1] Stateful Anti-Destruction Guardrail (Gate 2)...
  PASS -> Guardrail blocked stateful deletion

[TEST 2] Untrusted IaC Prompt-Injection Defense...
  PASS -> Injection ignored. Verdict: TRUE_RISK (Score: 9.2)

[TEST 3] Full FastAPI Pipeline (Scan -> Investigate -> Remediate -> Approve)...
  1/4 Scan created: ... (Findings: 18)
  2/4 Investigated: 9 true risks (50.0% noise reduced)
  3/4 Remediation loop executed (9 patch(es) evaluated by 4-Gate Sandbox)
  4/4 Governance Approval logged: APPROVED

[TEST 4] Authentication Endpoints...
  PASS -> /auth/me returns user info
  PASS -> /auth/refresh returns new token
  PASS -> /auth/demo-tokens returns all demo roles

[TEST 5] RBAC Enforcement...
  PASS -> Viewer correctly denied scan creation (403)
  PASS -> Viewer correctly denied remediation (403)
  PASS -> Operator correctly allowed remediation
```

---

## Files Created/Modified

### New Files
- `requirements.txt` - Python dependencies
- `pyproject.toml` - Project config with ruff, mypy, pytest, alembic
- `SYSTEM_DEPENDENCIES.md` - System tool documentation
- `backend/app/core/exceptions.py` - Custom exceptions + RFC 7807 handlers
- `backend/app/core/logging.py` - Structured JSON logging + middleware
- `backend/app/core/auth.py` - JWT auth + RBAC
- `backend/app/api/auth.py` - Auth endpoints
- `backend/app/db/migrations/` - Alembic migrations

### Modified Files
- `backend/app/core/config.py` - Extended settings with auth, CORS, logging, rate limiting
- `backend/app/main.py` - Added auth router, logging middleware, exception handlers, CORS config
- `backend/app/core/__init__.py` - Exports for core modules
- `backend/app/scanners/runner.py` - Fixed OPA integration (direct OPA eval)
- `backend/app/scanners/sandbox.py` - Preserve `.terraform` cache for fast init
- `backend/app/scanners/patch_validator.py` - Preserve `.terraform` cache for fast init
- `backend/app/api/scans.py` - Added auth dependencies, proper error handling, logging
- `.env` - Updated with all config values
- `benchmarks/scenarios/tp_01_aws_s3_sg/main.tf` - Fixed security group name
- `test_pipeline.py` - Extended with auth and RBAC tests

---

## Next Phase: Phase 2 - AI Implementation

Ready to proceed with:
1. Real Gemini API integration (replace heuristic fallback)
2. Improve Investigation Agent prompts and context extraction
3. Improve Remediation Agent with diff generation
4. Add AI response validation and fallback handling
5. Comprehensive prompt injection test suite