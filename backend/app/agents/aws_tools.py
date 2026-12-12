from typing import Any, Dict
import boto3
from app.core.config import settings


class AWSContextInspector:
    """Strictly Read-Only AWS context provider for blast-radius & exposure analysis."""

    def get_resource_context(self, resource_address: str, resource_type: str) -> Dict[str, Any]:
        if settings.AWS_MOCK_MODE:
            return self._get_mock_context(resource_address, resource_type)
        return self._get_live_aws_context(resource_address, resource_type)

    def _get_mock_context(self, resource_address: str, resource_type: str) -> Dict[str, Any]:
        """Simulates realistic AWS account topology & metadata for deterministic offline testing."""
        if "s3" in resource_type or "customer_data" in resource_address:
            return {
                "mode": "MOCK_AWS_TOPOLOGY",
                "account_environment": "production",
                "vpc_attached": False,
                "internet_reachable": True,
                "contains_pii_tags": True,
                "existing_compensating_controls": ["CloudTrail logging enabled"],
                "blast_radius_summary": "Production S3 bucket tagged DataClass=confidential; disabling Public Access Block exposes customer records directly to the public internet.",
            }
        if "security_group" in resource_type or "app_sg" in resource_address:
            return {
                "mode": "MOCK_AWS_TOPOLOGY",
                "account_environment": "production",
                "vpc_id": "vpc-0a1b2c3d4e5f",
                "subnet_type": "public-subnet-with-igw",
                "internet_gateway_attached": True,
                "internet_reachable": True,
                "attached_instances": ["i-0987654321prod-api"],
                "existing_compensating_controls": [],
                "blast_radius_summary": "Security group is attached to a public subnet routed to an Internet Gateway (igw-01). Exposing ports 22 and 5432 to 0.0.0.0/0 allows direct brute-force and DB attacks from the internet.",
            }
        return {
            "mode": "MOCK_AWS_TOPOLOGY",
            "account_environment": "production",
            "internet_reachable": False,
            "existing_compensating_controls": ["VPC private routing"],
            "blast_radius_summary": "Internal resource with limited external exposure.",
        }

    def _get_live_aws_context(self, resource_address: str, resource_type: str) -> Dict[str, Any]:
        """Queries live AWS APIs using Read-Only IAM credentials (SecurityAudit)."""
        try:
            ec2 = boto3.client("ec2", region_name=settings.AWS_REGION)
            vpcs = ec2.describe_vpcs().get("Vpcs", [])
            igws = ec2.describe_internet_gateways().get("InternetGateways", [])
            return {
                "mode": "LIVE_AWS_READONLY",
                "region": settings.AWS_REGION,
                "vpc_count": len(vpcs),
                "internet_gateway_count": len(igws),
                "internet_reachable": len(igws) > 0,
                "blast_radius_summary": f"Live AWS account in {settings.AWS_REGION} has {len(vpcs)} VPC(s) and {len(igws)} Internet Gateway(s).",
            }
        except Exception as exc:
            ctx = self._get_mock_context(resource_address, resource_type)
            ctx["fallback_reason"] = str(exc)
            return ctx
