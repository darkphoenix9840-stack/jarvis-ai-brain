# AI Brain automation integrations

- Renovate configuration provides scheduled, review-only dependency updates and vulnerability alerts; owner installation of the Renovate GitHub App is required.
- OSV-Scanner checks npm dependency manifests and lockfiles.
- Trivy checks dependencies, repository misconfiguration, and secrets.
- zizmor reviews GitHub Actions workflow security.
- Existing Vitest, TypeScript, and Wrangler dry-run checks remain the application gates.

No Cloudflare deployment, secret changes, or model/provider changes are included. Workflow definitions are not evidence of passing scans; verify after GitHub Actions runner access is restored.
