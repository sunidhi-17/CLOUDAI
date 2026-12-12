package terraform.aws.guardrails

import rego.v1

# Rule 1: Deny S3 Public Access Block disabling public protections
deny contains msg if {
    some rc in input.resource_changes
    rc.type == "aws_s3_bucket_public_access_block"
    rc.change.after.block_public_acls == false
    msg := sprintf("[OPA-AWS-001] S3 Public Access Block '%s' allows public ACLs.", [rc.address])
}

# Rule 2: Deny Security Groups exposing SSH (22) to 0.0.0.0/0
deny contains msg if {
    some rc in input.resource_changes
    rc.type == "aws_security_group"
    some rule in rc.change.after.ingress
    "0.0.0.0/0" in rule.cidr_blocks
    rule.from_port <= 22
    rule.to_port >= 22
    msg := sprintf("[OPA-AWS-002] Security Group '%s' exposes SSH (port 22) to 0.0.0.0/0.", [rc.address])
}

# Rule 3: Deny Security Groups exposing PostgreSQL (5432) to 0.0.0.0/0
deny contains msg if {
    some rc in input.resource_changes
    rc.type == "aws_security_group"
    some rule in rc.change.after.ingress
    "0.0.0.0/0" in rule.cidr_blocks
    rule.from_port <= 5432
    rule.to_port >= 5432
    msg := sprintf("[OPA-AWS-003] Security Group '%s' exposes PostgreSQL (port 5432) to 0.0.0.0/0.", [rc.address])
}

# Rule 4: Anti-Destruction Guardrail (blocks stateful AWS resource deletion during auto-remediation)
deny contains msg if {
    some rc in input.resource_changes
    rc.type in ["aws_s3_bucket", "aws_db_instance", "aws_kms_key", "aws_dynamodb_table"]
    "delete" in rc.change.actions
    msg := sprintf("[OPA-SAFE-001] BLOCKED: Remediation attempts to delete/replace stateful AWS resource '%s'.", [rc.address])
}
