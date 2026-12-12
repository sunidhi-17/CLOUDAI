terraform {
  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 6.0"
    }
  }
}

provider "aws" {
  region                      = "us-east-1"
  access_key                  = "mock_access_key"
  secret_key                  = "mock_secret_key"
  skip_credentials_validation = true
  skip_metadata_api_check     = true
  skip_requesting_account_id  = true
}

# VULNERABILITY 1: S3 Bucket with public access block disabled
resource "aws_s3_bucket" "customer_data" {
  bucket = "sentinel-customer-records-prod-01"

  tags = {
    Environment = "production"
    DataClass   = "confidential"
  }
}

resource "aws_s3_bucket_public_access_block" "customer_data_pab" {
  bucket                  = aws_s3_bucket.customer_data.id
  block_public_acls       = false
  block_public_policy     = false
  ignore_public_acls      = false
  restrict_public_buckets = false
}

# VULNERABILITY 2: Security Group exposing SSH (22) & PostgreSQL (5432) to 0.0.0.0/0
resource "aws_security_group" "app_sg" {
  name        = "app-tier-prod-sg"
  description = "Application tier security group"

  ingress {
    description = "SSH from anywhere"
    from_port   = 22
    to_port     = 22
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  ingress {
    description = "Postgres from anywhere"
    from_port   = 5432
    to_port     = 5432
    protocol    = "tcp"
    cidr_blocks = ["0.0.0.0/0"]
  }

  egress {
    from_port   = 0
    to_port     = 0
    protocol    = "-1"
    cidr_blocks = ["0.0.0.0/0"]
  }
}
