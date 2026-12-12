import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, Float, ForeignKey, Integer, String, Text
from sqlalchemy import JSON, Uuid
from sqlalchemy.orm import relationship
from app.db.session import Base


class Scan(Base):
    __tablename__ = "scans"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    target_path = Column(Text, nullable=False)
    status = Column(String(32), default="PENDING", nullable=False)  # PENDING, RUNNING, COMPLETED, FAILED
    baseline_finding_count = Column(Integer, default=0)
    true_risk_count = Column(Integer, default=0)
    latency_ms = Column(Integer, nullable=True)
    error_message = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    findings = relationship("Finding", back_populates="scan", cascade="all, delete-orphan")


class Finding(Base):
    __tablename__ = "findings"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    scan_id = Column(Uuid, ForeignKey("scans.id", ondelete="CASCADE"), nullable=False)
    rule_id = Column(String(64), nullable=False)
    scanner_source = Column(String(32), nullable=False)
    resource_address = Column(String(255), nullable=False)
    resource_type = Column(String(128), nullable=False)
    file_path = Column(Text, nullable=False)
    raw_severity = Column(String(16), nullable=False)
    description = Column(Text, nullable=False)

    # Enriched in Phase 6 by Investigation Agent:
    triage_status = Column(String(32), default="PENDING")  # PENDING, TRUE_RISK, INTENTIONAL_WITH_GUARDRAILS, FALSE_POSITIVE
    contextual_risk_score = Column(Float, nullable=True)
    aws_context = Column(JSON, default=dict)
    blast_radius_explanation = Column(Text, nullable=True)

    scan = relationship("Scan", back_populates="findings")
    remediation = relationship("Remediation", back_populates="finding", uselist=False, cascade="all, delete-orphan")


from enum import Enum as PyEnum

class GateStatus(PyEnum):
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    PASSED = "PASSED"
    FAILED = "FAILED"
    BLOCKED = "BLOCKED"


class Remediation(Base):
    __tablename__ = "remediations"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    finding_id = Column(Uuid, ForeignKey("findings.id", ondelete="CASCADE"), nullable=False)
    original_hcl = Column(Text, nullable=False)
    patched_hcl = Column(Text, nullable=False)
    attempt_count = Column(Integer, default=1)
    validation_status = Column(String(32), default="PENDING")  # PASSED, FAILED_SYNTAX, FAILED_POLICY, BLOCKED_DESTRUCTIVE
    validation_errors = Column(JSON, default=list)
    
    # Four-gate validation tracking
    gate1_validate_status = Column(String(16), default=GateStatus.PENDING.value)
    gate1_validate_errors = Column(JSON, default=list)
    gate1_validate_latency_ms = Column(Integer, nullable=True)
    
    gate2_plan_status = Column(String(16), default=GateStatus.PENDING.value)
    gate2_plan_errors = Column(JSON, default=list)
    gate2_plan_latency_ms = Column(Integer, nullable=True)
    gate2_destructive_changes = Column(JSON, default=list)
    gate2_cost_estimate_monthly_usd = Column(Float, nullable=True)
    
    gate3_checkov_status = Column(String(16), default=GateStatus.PENDING.value)
    gate3_checkov_errors = Column(JSON, default=list)
    gate3_checkov_latency_ms = Column(Integer, nullable=True)
    
    gate4_opa_status = Column(String(16), default=GateStatus.PENDING.value)
    gate4_opa_errors = Column(JSON, default=list)
    gate4_opa_latency_ms = Column(Integer, nullable=True)
    
    approval_status = Column(String(32), default="AWAITING_HUMAN")  # AWAITING_HUMAN, APPROVED, REJECTED
    pr_url = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    finding = relationship("Finding", back_populates="remediation")
    audit_logs = relationship("AuditLog", back_populates="remediation", cascade="all, delete-orphan")


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Uuid, primary_key=True, default=uuid.uuid4)
    remediation_id = Column(Uuid, ForeignKey("remediations.id", ondelete="CASCADE"), nullable=False)
    actor_email = Column(String(255), nullable=False)
    action = Column(String(64), nullable=False)  # APPROVED, REJECTED, DESTRUCTIVE_CHANGE_BLOCKED
    details = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    remediation = relationship("Remediation", back_populates="audit_logs")
