# J.A.R.V.I.S. privacy-first analytics

## Current implementation

The Worker exposes `POST /api/analytics/event` and writes allowlisted events to the Cloudflare Workers Analytics Engine dataset `jarvis_product_events`.

The ingestion contract intentionally accepts only:
- an allowlisted event name;
- a bounded app version;
- the literal platform value `android`;
- an optional duration in milliseconds.

It does **not** store chat text, prompts, audio, images, email addresses, account identifiers, installation IDs, precise location, or arbitrary event properties. Unknown properties are ignored.

## Consent requirement

The Android client must send events only after the user explicitly enables product analytics in Settings. Keep analytics disabled by default, provide a clear opt-out, and do not send events before consent. This Worker endpoint is ready for that client integration; this commit does not yet add Android-side event calls or a Settings toggle.

## Query examples

Use the Cloudflare Analytics Engine SQL API or the Cloudflare dashboard. Example top events:

```sql
SELECT blob1 AS event_name, SUM(_sample_interval * double1) AS events
FROM jarvis_product_events
WHERE timestamp >= NOW() - INTERVAL '7' DAY
GROUP BY event_name
ORDER BY events DESC
LIMIT 20
```

Example event trend by app version:

```sql
SELECT
  toDate(timestamp) AS day,
  blob1 AS event_name,
  blob2 AS app_version,
  SUM(_sample_interval * double1) AS events
FROM jarvis_product_events
WHERE timestamp >= NOW() - INTERVAL '30' DAY
GROUP BY day, event_name, app_version
ORDER BY day, events DESC
```

A Cloudflare API token with Account Analytics Read permission is required for direct SQL API queries. Never put that token in the Android app or commit it to Git.

## Free-tier note

Cloudflare currently documents Workers Free quotas of 100,000 Analytics Engine data points written per day and 10,000 read queries per day. Its pricing page says billing is not currently being applied while pricing is announced for the future, so do not treat this as a permanent no-cost guarantee. Keep the event list small, sample noisy events, monitor usage, and do not enable paid billing for this project.

## Open-source references

- Cloudflare Workers SDK/types: https://github.com/cloudflare/workers-types
- PostHog Android SDK (optional alternative if hosted product analytics is later preferred): https://github.com/PostHog/posthog-android

PostHog is not added as a dependency here. The current design uses the existing Cloudflare Worker stack to avoid another vendor SDK and avoid collecting message content.


## Abuse protection gate

The ingestion route is public and has no app-embedded shared secret (a secret embedded in an APK would not be secret). The strict event allowlist protects data minimization, but it does not prevent a third party from inflating counts or consuming the dataset quota. Before deploying or enabling Android event calls, configure an appropriate Cloudflare-side rate limit for `/api/analytics/event` and monitor the dataset quota. Do not put Cloudflare API tokens or Worker secrets in the Android app.
