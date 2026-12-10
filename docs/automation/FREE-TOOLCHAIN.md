# AI Brain free automation integrations

- GitHub Dependabot creates scheduled, review-only npm and GitHub Actions version-update pull requests. The configuration groups development and production dependencies, caps open PRs, and applies a 14-day version-update cooldown.
- OSV-Scanner checks npm dependency manifests and lockfiles for known vulnerabilities.
- Trivy checks dependencies, repository misconfiguration, and secrets.
- zizmor reviews GitHub Actions workflow security, including immutable action pins and checkout credential persistence.
- Existing Vitest, TypeScript, and Wrangler dry-run checks remain the application gates.

Dependency updates are reviewed and merged deliberately; there is no auto-merge. Security updates may be proposed outside the version-update cooldown, consistent with Dependabot behavior. Production Worker deployment is manual and requires the explicit `confirm_production=true` input. No Cloudflare deployment, secret changes, or model/provider changes are included in this automation PR. Workflow definitions are not evidence of passing scans; fresh CI results are required.
