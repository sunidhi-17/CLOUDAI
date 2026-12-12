# System Dependencies

Cloud Sentinel AI requires the following system-level tools to be installed and available in PATH.

## Required Tools

### Terraform
- **Version:** >= 1.9.0 (tested with 1.9.8)
- **Purpose:** Terraform init, plan, validate, show
- **Install:** https://developer.hashicorp.com/terraform/downloads
- **Verify:** `terraform version`

### Checkov
- **Version:** >= 3.4.0 (installed via pip, but CLI must be in PATH)
- **Purpose:** Static analysis of Terraform HCL
- **Install:** `pip install checkov` (already in requirements.txt)
- **Verify:** `checkov --version`

### Docker
- **Version:** >= 24.0 (tested with 27.x)
- **Purpose:** Running OPA/Conftest in isolated containers
- **Install:** https://docs.docker.com/engine/install/
- **Verify:** `docker version`

### OPA (Open Policy Agent) - Optional but Recommended
- **Version:** >= 1.21.0
- **Purpose:** Direct policy evaluation (alternative to Conftest)
- **Install:** https://www.openpolicyagent.org/docs/latest/#running-opa
- **Verify:** `opa version`

### Conftest - Currently Used but Has Issues
- **Version:** >= 0.71.0 (via Docker)
- **Purpose:** Testing Terraform plans against OPA policies
- **Note:** Currently returns 0 violations despite valid policies; may be replaced with direct OPA eval
- **Verify:** `docker run --rm openpolicyagent/conftest:latest --version`

## Installation Scripts

### Ubuntu/Debian
```bash
# Terraform
wget -O- https://apt.releases.hashicorp.com/gpg | gpg --dearmor | sudo tee /usr/share/keyrings/hashicorp-archive-keyring.gpg
echo "deb [signed-by=/usr/share/keyrings/hashicorp-archive-keyring.gpg] https://apt.releases.hashicorp.com $(lsb_release -cs) main" | sudo tee /etc/apt/sources.list.d/hashicorp.list
sudo apt update && sudo apt install terraform

# Docker
sudo apt update && sudo apt install docker.io
sudo usermod -aG docker $USER
newgrp docker

# Checkov (via pip)
pip install checkov
```

### macOS (Homebrew)
```bash
brew install terraform docker checkov opa
brew services start docker
```

### Verify All Dependencies
```bash
terraform version
checkov --version
docker version
opa version  # optional
docker run --rm openpolicyagent/conftest:latest --version
```

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `TERRAFORM_BIN` | No | `terraform` | Path to terraform binary |
| `CHECKOV_BIN` | No | `checkov` | Path to checkov binary |
| `DOCKER_BIN` | No | `docker` | Path to docker binary |
| `OPA_BIN` | No | `opa` | Path to opa binary (for direct eval) |

## Docker Images Used

| Image | Purpose | Size |
|-------|---------|------|
| `openpolicyagent/conftest:latest` | Conftest for Terraform plan testing | ~100MB |
| `openpolicyagent/opa:latest` | Direct OPA evaluation | ~50MB |
| `hashicorp/terraform:light` | Alternative Terraform execution | ~100MB |

## Notes

1. **Docker daemon must be running** for OPA/Conftest evaluation
2. **Checkov is installed via pip** but the CLI entry point must be in PATH
3. **Terraform providers** are downloaded during `terraform init` (requires internet)
4. **AWS credentials** required for live AWS context (optional, mock mode available)
5. **Gemini API key** required for AI features (set in `.env`)

## Troubleshooting

### "terraform not found"
- Ensure terraform is installed and in PATH
- Check `TERRAFORM_BIN` env var

### "docker: permission denied"
- Add user to docker group: `sudo usermod -aG docker $USER`
- Log out and back in, or run `newgrp docker`

### "Conftest returns 0 violations"
- This is a known issue with Conftest v0.71+ and terraform show -json output
- Workaround: Use direct OPA evaluation (see `run_opa_on_plan` fix)

### "checkov: command not found"
- Ensure pip install location is in PATH
- Try `python -m checkov` or add `~/.local/bin` to PATH