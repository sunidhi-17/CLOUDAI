"""Scan API endpoints with authentication and proper error handling."""

import time
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.db.models import Finding, Scan
from app.db.session import get_db
from app.scanners.sandbox import EphemeralSandboxRunner
from app.core.exceptions import (
    ValidationError,
    NotFoundError,
    ScannerError,
    CloudSentinelException,
)
from app.core.auth import require_scan_create, require_scan_read, require_investigate, require_remediate, require_approve, require_reject
from app.core.logging import get_logger, log_scan_event, log_audit_event

logger = get_logger("scans_api")

router = APIRouter(prefix="/scans", tags=["Scans"])


class ScanCreateRequest(BaseModel):
    target_path: str = Field(
        default="benchmarks/scenarios/tp_01_aws_s3_sg",
        description="Path to Terraform project to scan",
    )


@router.post("", status_code=201, dependencies=[Depends(require_scan_create)])
async def trigger_scan(payload: ScanCreateRequest, db: AsyncSession = Depends(get_db)):
    """
    Creates a scan record, runs the deterministic sandbox pipeline, and persists findings.
    
    Requires: scan:create permission
    """
    # Validate target path (basic sanitization)
    if ".." in payload.target_path or payload.target_path.startswith("/"):
        raise ValidationError("Invalid target path", {"path": payload.target_path})
    
    scan = Scan(target_path=payload.target_path, status="RUNNING")
    db.add(scan)
    await db.commit()
    await db.refresh(scan)
    
    log_scan_event("scan_started", str(scan.id), target_path=payload.target_path)
    
    start_time = time.perf_counter()
    try:
        runner = EphemeralSandboxRunner(policy_dir="policies")
        raw_findings, _ = runner.execute_full_scan(payload.target_path)
        
        if not raw_findings:
            logger.info("scan_no_findings", scan_id=str(scan.id))
        
        for item in raw_findings:
            db.add(
                Finding(
                    scan_id=scan.id,
                    rule_id=item.rule_id,
                    scanner_source=item.scanner_source,
                    resource_address=item.resource_address,
                    resource_type=item.resource_type,
                    file_path=item.file_path,
                    raw_severity=item.raw_severity,
                    description=item.description,
                )
            )
        
        elapsed_ms = int((time.perf_counter() - start_time) * 1000)
        scan.status = "COMPLETED"
        scan.baseline_finding_count = len(raw_findings)
        scan.latency_ms = elapsed_ms
        await db.commit()
        await db.refresh(scan)
        
        log_scan_event("scan_completed", str(scan.id), 
                      findings_count=len(raw_findings), latency_ms=elapsed_ms)
        
    except Exception as exc:
        scan.status = "FAILED"
        scan.error_message = str(exc)
        await db.commit()
        log_scan_event("scan_failed", str(scan.id), error=str(exc))
        raise ScannerError(f"Scan failed: {exc}", {"target_path": payload.target_path})
    
    return {
        "scan_id": str(scan.id),
        "status": scan.status,
        "target_path": scan.target_path,
        "baseline_finding_count": scan.baseline_finding_count,
        "latency_ms": scan.latency_ms,
    }


@router.get("/{scan_id}", dependencies=[Depends(require_scan_read)])
async def get_scan_details(scan_id: UUID, db: AsyncSession = Depends(get_db)):
    """Fetches scan metadata and all associated security findings."""
    result = await db.execute(
        select(Scan).options(selectinload(Scan.findings)).where(Scan.id == scan_id)
    )
    scan = result.scalar_one_or_none()
    if not scan:
        raise NotFoundError("Scan", str(scan_id))
    
    return {
        "scan_id": str(scan.id),
        "target_path": scan.target_path,
        "status": scan.status,
        "baseline_finding_count": scan.baseline_finding_count,
        "true_risk_count": scan.true_risk_count,
        "latency_ms": scan.latency_ms,
        "created_at": scan.created_at,
        "findings": [
            {
                "id": str(f.id),
                "rule_id": f.rule_id,
                "scanner_source": f.scanner_source,
                "resource_address": f.resource_address,
                "raw_severity": f.raw_severity,
                "description": f.description,
                "triage_status": f.triage_status,
                "contextual_risk_score": f.contextual_risk_score,
            }
            for f in scan.findings
        ],
    }


from app.agents.investigator import run_finding_investigation


@router.post("/{scan_id}/investigate", dependencies=[Depends(require_investigate)])
async def investigate_scan_findings(scan_id: UUID, db: AsyncSession = Depends(get_db)):
    """
    Runs the LangGraph + Gemini Investigation Agent across all findings in a scan.
    
    Requires: investigate permission
    """
    result = await db.execute(
        select(Scan).options(selectinload(Scan.findings)).where(Scan.id == scan_id)
    )
    scan = result.scalar_one_or_none()
    if not scan:
        raise NotFoundError("Scan", str(scan_id))
    
    if scan.status != "COMPLETED":
        raise CloudSentinelException(
            f"Cannot investigate scan in status: {scan.status}",
            status_code=status.HTTP_409_CONFLICT,
            error_type="invalid_scan_state",
            extra={"scan_status": scan.status},
        )
    
    log_scan_event("investigation_started", str(scan.id))
    
    true_risks = 0
    triaged_results = []
    
    for finding in scan.findings:
        try:
            verdict = run_finding_investigation(
                {
                    "rule_id": finding.rule_id,
                    "scanner_source": finding.scanner_source,
                    "resource_address": finding.resource_address,
                    "resource_type": finding.resource_type,
                    "raw_severity": finding.raw_severity,
                    "description": finding.description,
                    "file_path": finding.file_path,
                },
                target_dir=scan.target_path,
            )
            finding.triage_status = verdict["triage_status"]
            finding.contextual_risk_score = verdict["contextual_risk_score"]
            finding.aws_context = verdict["aws_context"]
            finding.blast_radius_explanation = verdict["blast_radius_explanation"]
            
            if finding.triage_status == "TRUE_RISK":
                true_risks += 1
            
            triaged_results.append(
                {
                    "finding_id": str(finding.id),
                    "rule_id": finding.rule_id,
                    "triage_status": finding.triage_status,
                    "contextual_risk_score": finding.contextual_risk_score,
                    "blast_radius_explanation": finding.blast_radius_explanation,
                }
            )
        except Exception as exc:
            logger.error("investigation_finding_failed", 
                        scan_id=str(scan.id), finding_id=str(finding.id), error=str(exc))
            # Continue with other findings
            triaged_results.append(
                {
                    "finding_id": str(finding.id),
                    "rule_id": finding.rule_id,
                    "triage_status": "ERROR",
                    "contextual_risk_score": None,
                    "blast_radius_explanation": f"Investigation failed: {exc}",
                }
            )
    
    scan.true_risk_count = true_risks
    await db.commit()
    
    log_scan_event("investigation_completed", str(scan.id), 
                  true_risks=true_risks, total_findings=len(scan.findings))
    
    return {
        "scan_id": str(scan.id),
        "baseline_finding_count": scan.baseline_finding_count,
        "true_risk_count": true_risks,
        "false_positive_reduction_pct": round(
            ((scan.baseline_finding_count - true_risks) / max(scan.baseline_finding_count, 1)) * 100, 1
        ),
        "triaged_findings": triaged_results,
    }


from app.agents.remediator import run_finding_remediation
from app.db.models import AuditLog, Remediation


class ApprovalRequest(BaseModel):
    decision: str = Field(..., description="APPROVED or REJECTED")
    actor_email: str = Field(default="security-engineer@cloudsentinel.local", description="Email of actor making decision")
    comment: str = Field(default="", description="Optional comment for audit log")


@router.post("/{scan_id}/remediate", dependencies=[Depends(require_remediate)])
async def generate_scan_remediations(scan_id: UUID, db: AsyncSession = Depends(get_db)):
    """
    Generates and 4-gate-validates Terraform patches for all TRUE_RISK findings.
    
    Requires: remediate permission
    """
    result = await db.execute(
        select(Scan).options(selectinload(Scan.findings)).where(Scan.id == scan_id)
    )
    scan = result.scalar_one_or_none()
    if not scan:
        raise NotFoundError("Scan", str(scan_id))
    
    if scan.true_risk_count == 0:
        raise CloudSentinelException(
            "No TRUE_RISK findings to remediate. Run investigation first.",
            status_code=status.HTTP_409_CONFLICT,
            error_type="no_true_risks",
        )
    
    log_scan_event("remediation_started", str(scan.id), true_risk_count=scan.true_risk_count)
    
    remediations_created = []
    for finding in scan.findings:
        if finding.triage_status != "TRUE_RISK":
            continue
        
        try:
            rem_data = run_finding_remediation(
                {
                    "rule_id": finding.rule_id,
                    "resource_address": finding.resource_address,
                    "description": finding.description,
                    "file_path": finding.file_path,
                    "blast_radius_explanation": finding.blast_radius_explanation,
                },
                target_dir=scan.target_path,
            )
            
            gate_details = rem_data.get("gate_details", {})
            
            remediation = Remediation(
                finding_id=finding.id,
                original_hcl=rem_data["original_hcl"],
                patched_hcl=rem_data["patched_hcl"],
                attempt_count=rem_data["attempt_count"],
                validation_status=rem_data["validation_status"],
                validation_errors=rem_data["validation_errors"],
                
                # Gate 1: Validate
                gate1_validate_status=gate_details.get("gate1_validate", {}).get("status", "PENDING"),
                gate1_validate_errors=gate_details.get("gate1_validate", {}).get("errors", []),
                gate1_validate_latency_ms=gate_details.get("gate1_validate", {}).get("latency_ms"),
                
                # Gate 2: Plan
                gate2_plan_status=gate_details.get("gate2_plan", {}).get("status", "PENDING"),
                gate2_plan_errors=gate_details.get("gate2_plan", {}).get("errors", []),
                gate2_plan_latency_ms=gate_details.get("gate2_plan", {}).get("latency_ms"),
                gate2_destructive_changes=gate_details.get("gate2_plan", {}).get("details", {}).get("destructive_changes", []),
                
                # Gate 3: Checkov
                gate3_checkov_status=gate_details.get("gate3_checkov", {}).get("status", "PENDING"),
                gate3_checkov_errors=gate_details.get("gate3_checkov", {}).get("errors", []),
                gate3_checkov_latency_ms=gate_details.get("gate3_checkov", {}).get("latency_ms"),
                
                # Gate 4: OPA
                gate4_opa_status=gate_details.get("gate4_opa", {}).get("status", "PENDING"),
                gate4_opa_errors=gate_details.get("gate4_opa", {}).get("errors", []),
                gate4_opa_latency_ms=gate_details.get("gate4_opa", {}).get("latency_ms"),
                
                approval_status=(
                "BLOCKED" if rem_data["validation_status"] == "BLOCKED_DESTRUCTIVE" 
                else "SKIPPED" if rem_data["validation_status"] == "SKIPPED_NO_PATTERN"
                else "AWAITING_HUMAN"
            ),
            )
            db.add(remediation)
            await db.flush()
            
            if rem_data["validation_status"] == "BLOCKED_DESTRUCTIVE":
                db.add(
                    AuditLog(
                        remediation_id=remediation.id,
                        actor_email="system-guardrail@cloudsentinel.local",
                        action="DESTRUCTIVE_CHANGE_BLOCKED",
                        details={"errors": rem_data["validation_errors"]},
                    )
                )
            
            remediations_created.append(
                {
                    "remediation_id": str(remediation.id),
                    "finding_id": str(finding.id),
                    "rule_id": finding.rule_id,
                    "attempt_count": remediation.attempt_count,
                    "validation_status": remediation.validation_status,
                    "validation_errors": remediation.validation_errors,
                    "approval_status": remediation.approval_status,
                    "original_hcl": remediation.original_hcl,
                    "patched_hcl": remediation.patched_hcl,
                    "gate_details": gate_details,
                }
            )
        except Exception as exc:
            logger.error("remediation_finding_failed",
                        scan_id=str(scan.id), finding_id=str(finding.id), error=str(exc))
            remediations_created.append(
                {
                    "finding_id": str(finding.id),
                    "rule_id": finding.rule_id,
                    "error": f"Remediation failed: {exc}",
                    "validation_status": "ERROR",
                }
            )
    
    await db.commit()
    
    log_scan_event("remediation_completed", str(scan.id), 
                  remediations_count=len(remediations_created))
    
    return {
        "scan_id": str(scan.id),
        "remediations_count": len(remediations_created),
        "remediations": remediations_created,
    }


@router.post("/remediations/{remediation_id}/approve", dependencies=[Depends(require_approve)])
async def approve_remediation(remediation_id: UUID, payload: ApprovalRequest, db: AsyncSession = Depends(get_db)):
    """
    Approve a validated Terraform patch.
    
    Requires: approve permission
    """
    result = await db.execute(select(Remediation).where(Remediation.id == remediation_id))
    remediation = result.scalar_one_or_none()
    if not remediation:
        raise NotFoundError("Remediation", str(remediation_id))
    
    if remediation.validation_status == "BLOCKED_DESTRUCTIVE" and payload.decision.upper() == "APPROVED":
        raise CloudSentinelException(
            "Cannot approve a patch blocked by stateful anti-destruction guardrails.",
            status_code=status.HTTP_400_BAD_REQUEST,
            error_type="destructive_change_blocked",
        )
    
    decision = payload.decision.upper()
    if decision not in {"APPROVED", "REJECTED"}:
        raise ValidationError("Decision must be APPROVED or REJECTED")
    
    remediation.approval_status = decision
    db.add(
        AuditLog(
            remediation_id=remediation.id,
            actor_email=payload.actor_email,
            action=decision,
            details={"comment": payload.comment},
        )
    )
    await db.commit()
    
    log_audit_event(f"remediation_{decision.lower()}", str(remediation_id), payload.actor_email, comment=payload.comment)
    
    return {
        "remediation_id": str(remediation.id),
        "approval_status": remediation.approval_status,
        "reviewed_by": payload.actor_email,
    }


@router.post("/remediations/{remediation_id}/reject", dependencies=[Depends(require_reject)])
async def reject_remediation(remediation_id: UUID, payload: ApprovalRequest, db: AsyncSession = Depends(get_db)):
    """
    Reject a validated Terraform patch.
    
    Requires: reject permission
    """
    result = await db.execute(select(Remediation).where(Remediation.id == remediation_id))
    remediation = result.scalar_one_or_none()
    if not remediation:
        raise NotFoundError("Remediation", str(remediation_id))
    
    decision = "REJECTED"
    remediation.approval_status = decision
    db.add(
        AuditLog(
            remediation_id=remediation.id,
            actor_email=payload.actor_email,
            action=decision,
            details={"comment": payload.comment},
        )
    )
    await db.commit()
    
    log_audit_event("remediation_rejected", str(remediation_id), payload.actor_email, comment=payload.comment)
    
    return {
        "remediation_id": str(remediation.id),
        "approval_status": remediation.approval_status,
        "reviewed_by": payload.actor_email,
    }


@router.get("", dependencies=[Depends(require_scan_read)])
async def list_scans(db: AsyncSession = Depends(get_db)):
    """Returns all historical scans ordered by newest first for the dashboard sidebar."""
    result = await db.execute(select(Scan).order_by(Scan.created_at.desc()))
    scans = result.scalars().all()
    return [
        {
            "scan_id": str(s.id),
            "target_path": s.target_path,
            "status": s.status,
            "baseline_finding_count": s.baseline_finding_count,
            "true_risk_count": s.true_risk_count,
            "created_at": s.created_at.isoformat() if s.created_at else None,
        }
        for s in scans
    ]


@router.get("/{scan_id}/full", dependencies=[Depends(require_scan_read)])
async def get_scan_full_details(scan_id: UUID, db: AsyncSession = Depends(get_db)):
    """Returns full scan details including findings, remediations, and audit logs."""
    result = await db.execute(
        select(Scan)
        .options(
            selectinload(Scan.findings)
            .selectinload(Finding.remediations)
            .selectinload(Remediation.audit_logs)
        )
        .where(Scan.id == scan_id)
    )
    scan = result.scalar_one_or_none()
    if not scan:
        raise NotFoundError("Scan", str(scan_id))
    
    return {
        "scan_id": str(scan.id),
        "target_path": scan.target_path,
        "status": scan.status,
        "baseline_finding_count": scan.baseline_finding_count,
        "true_risk_count": scan.true_risk_count,
        "created_at": scan.created_at.isoformat() if scan.created_at else None,
        "findings": [
            {
                "finding_id": str(f.id),
                "rule_id": f.rule_id,
                "scanner_source": f.scanner_source,
                "resource_address": f.resource_address,
                "resource_type": f.resource_type,
                "file_path": f.file_path,
                "raw_severity": f.raw_severity,
                "description": f.description,
                "triage_status": f.triage_status,
                "contextual_risk_score": f.contextual_risk_score,
                "aws_context": f.aws_context,
                "blast_radius_explanation": f.blast_radius_explanation,
                "remediations": [
                    {
                        "remediation_id": str(r.id),
                        "original_hcl": r.original_hcl,
                        "patched_hcl": r.patched_hcl,
                        "attempt_count": r.attempt_count,
                        "validation_status": r.validation_status,
                        "validation_errors": r.validation_errors,
                        "approval_status": r.approval_status,
                        "audit_logs": [
                            {
                                "action": log.action,
                                "actor_email": log.actor_email,
                                "details": log.details,
                                "created_at": log.created_at.isoformat() if log.created_at else None,
                            }
                            for log in r.audit_logs
                        ],
                        "gate_details": {
                            "gate1_validate": {
                                "status": r.gate1_validate_status,
                                "errors": r.gate1_validate_errors,
                                "latency_ms": r.gate1_validate_latency_ms,
                            },
                            "gate2_plan": {
                                "status": r.gate2_plan_status,
                                "errors": r.gate2_plan_errors,
                                "latency_ms": r.gate2_plan_latency_ms,
                                "details": {
                                    "destructive_changes": r.gate2_destructive_changes,
                                },
                            },
                            "gate3_checkov": {
                                "status": r.gate3_checkov_status,
                                "errors": r.gate3_checkov_errors,
                                "latency_ms": r.gate3_checkov_latency_ms,
                            },
                            "gate4_opa": {
                                "status": r.gate4_opa_status,
                                "errors": r.gate4_opa_errors,
                                "latency_ms": r.gate4_opa_latency_ms,
                            },
                        },
                    }
                    for r in f.remediations
                ],
            }
            for f in scan.findings
        ],
    }