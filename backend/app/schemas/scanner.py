from typing import Literal, Optional
from pydantic import BaseModel, Field


class RawFinding(BaseModel):
    """Unified output format for deterministic scanners (Checkov & OPA)."""
    rule_id: str = Field(..., description="Scanner rule ID, e.g., CKV_AWS_20 or OPA-AWS-001")
    scanner_source: Literal["CHECKOV", "OPA_CONFTEST"]
    resource_address: str = Field(..., description="Terraform resource address, e.g., aws_s3_bucket.customer_data")
    resource_type: str = Field(default="unknown")
    file_path: str
    line_range: Optional[list[int]] = None
    raw_severity: Literal["CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"] = "MEDIUM"
    description: str
    guideline_url: Optional[str] = None
