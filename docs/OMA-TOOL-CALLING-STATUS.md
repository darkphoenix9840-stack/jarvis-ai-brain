# OMA tool-calling status and deployment handoff

> This addendum supersedes the older text-only / separate-client-adapter statements in this repository's OMA documentation. It records the state after the OMA tool-calling Worker endpoint and the matching JARVIS-OS local adapter were merged.

## Source-code integration

- The AI Brain Worker exposes the authenticated `POST /api/oma/chat` endpoint with bounded tool-schema forwarding and OMA-compatible `tool_use` / `tool_result` history handling.
- The matching JARVIS-OS adapter forwards the local OMA agent's approved tool schemas and relays tool-call and tool-result blocks.
- The Worker is a model adapter only. It returns model-selected tool requests and never executes tools.
- Local OMA remains responsible for tool registration, argument validation, role allowlists, execution, and policy enforcement.
- The adapter deliberately does not support streaming, images, or reasoning blocks. It fails closed for unsupported response shapes.

## Safe tool boundary

The intended initial tool surface is limited to pre-registered read-only Wonk code-index tools. Do not register shell execution, arbitrary filesystem access or writes, GitHub writes, patch application, secrets, or deployment as model tools. Any future capability expansion requires a separate security review and explicit human approval design.

## Deployment and verification status

Merging source code does **not** deploy the Cloudflare Worker or configure its secrets. Deployment must be performed by an account-authorized operator through the reviewed Cloudflare workflow/dashboard or Wrangler after checking the target account, Worker name, configuration, quotas, and billing.

Required deployment configuration:
- Cloudflare Worker secret: `JARVIS_OMA_TOKEN` (random value, at least 24 characters).
- Local OMA environment: `JARVIS_OMA_API_URL` pointing to the deployed AI Brain Worker and `JARVIS_OMA_TOKEN` containing the same secret.
- Keep `JARVIS_OMA_TOKEN` separate from `JARVIS_DEVICE_TOKEN`. Never commit, paste, or log either secret.

After deployment, run the repository's authenticated OMA smoke test from the configured local environment. Verify both a text-only response and a controlled read-only tool round-trip. Confirm the Worker returns a valid `stop_reason`, that a selected tool is executed only by the local OMA client, and that the resulting `tool_result` is accepted on the next request. Do not treat a successful health check or a source-code CI pass as proof of tool-calling deployment.

## Current completion boundary

The source changes are merged, and the JARVIS-OS post-merge autopilot and dependency-validation workflows completed successfully. Cloudflare deployment, Cloudflare secret verification, and a live Termux tool-call round-trip are separate external/device checks and are not certified by this source-code merge.