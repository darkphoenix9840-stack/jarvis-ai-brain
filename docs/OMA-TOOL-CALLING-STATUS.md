# OMA tool-calling status and deployment handoff

> This addendum records the current source, deployment, and verification boundaries for the JARVIS OMA adapter.

## Source-code integration

- The AI Brain Worker exposes the authenticated `POST /api/oma/chat` endpoint with bounded tool-schema forwarding and OMA-compatible `tool_use` / `tool_result` history handling.
- The matching JARVIS-OS adapter forwards the local OMA agent's approved tool schemas and relays tool-call and tool-result blocks.
- The Worker is a model adapter only. It returns model-selected tool requests and never executes tools.
- Local OMA remains responsible for tool registration, argument validation, role allowlists, execution, and policy enforcement.
- The adapter deliberately does not support streaming, images, or reasoning blocks. It fails closed for unsupported response shapes.

## Safe tool boundary

The intended initial tool surface is limited to pre-registered read-only Wonk code-index tools. Do not register shell execution, arbitrary filesystem access or writes, GitHub writes, patch application, secrets, or deployment as model tools. Any future capability expansion requires a separate security review and explicit human approval design.

## Deployment and verification status

<badge>Production deployment verified</badge>

The AI Brain Worker deployment workflow completed successfully on 2026-12-05 in GitHub Actions run [47495666748](https://github.com/darkphoenix9840-stack/jarvis-ai-brain/actions/runs/47495666748), commit `814661df1a38360b4d0af2b133b3360f0727761b`.

The run completed all of these steps successfully:
- TypeScript and Wrangler dry-run validation.
- Automated test suite.
- Validation that Cloudflare deployment credentials and the OMA token secret were configured.
- Worker deployment.
- Provisioning the `JARVIS_OMA_TOKEN` Worker secret.
- Live OMA endpoint smoke test: unauthenticated request rejected with HTTP 401 and authenticated text request returned a response matching the expected contract.

The secret value is intentionally not recorded here. Keep `JARVIS_OMA_TOKEN` separate from `JARVIS_DEVICE_TOKEN`; never commit, paste, or log either secret.

## Remaining verification boundary

The successful deployment workflow verifies the live authenticated text endpoint and its unauthorized-access gate. It does **not** perform a live tool-call round-trip.

Before describing OMA tool execution as production-verified, run a controlled read-only tool round-trip from the configured local OMA client and verify that:
1. The Worker returns a valid `tool_use` block for a pre-registered read-only tool.
2. Only the local OMA client validates and executes that tool.
3. The local client sends the matching `tool_result` on the next request.
4. The Worker accepts the tool history and returns a valid final response.

The JARVIS-OS local adapter's live Termux round-trip is also not certified by the Worker deployment workflow. A successful deployment, text smoke test, or source-code CI pass must not be represented as proof of local tool execution.
