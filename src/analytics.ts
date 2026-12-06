import { Env } from "./types";

const ALLOWED_EVENTS = new Set([
  "app_open",
  "chat_open",
  "chat_message_sent",
  "voice_mode_started",
  "voice_mode_completed",
  "creator_studio_opened",
  "creator_export_completed",
  "automation_task_started",
  "automation_task_completed",
  "settings_opened",
  "feature_error",
]);

const MAX_BODY_BYTES = 2_048;
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export function validateAnalyticsEvent(value: unknown): {
  event: string;
  appVersion: string;
  platform: "android";
  durationMs: number;
} | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const body = value as { event?: unknown; appVersion?: unknown; platform?: unknown; durationMs?: unknown };
  if (typeof body.event !== "string" || !ALLOWED_EVENTS.has(body.event)) return null;
  if (typeof body.appVersion !== "string" || !/^[0-9A-Za-z._+-]{1,30}$/.test(body.appVersion)) return null;
  if (body.platform !== "android") return null;
  const durationMs = body.durationMs === undefined ? 0 : body.durationMs;
  if (typeof durationMs !== "number" || !Number.isFinite(durationMs) || durationMs < 0 || durationMs > 600_000) return null;
  return { event: body.event, appVersion: body.appVersion, platform: "android", durationMs };
}

/**
 * Records allowlisted, opt-in product events only. Message text, identifiers,
 * account details, precise location, and arbitrary properties are never stored.
 *
 * The edge limiter is approximate and per Cloudflare location. It is an abuse
 * deterrent, not a strict global quota; a shared mobile carrier IP can also
 * group multiple users into the same bucket.
 */
export async function handleAnalyticsEventRequest(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") return json({ error: "Use POST request." }, 405);
  if (!request.headers.get("Content-Type")?.toLowerCase().includes("application/json")) {
    return json({ error: "Content-Type must be application/json." }, 415);
  }

  const clientIp = request.headers.get("CF-Connecting-IP")?.trim();
  if (!clientIp) return json({ error: "Analytics ingestion is temporarily unavailable." }, 503);

  try {
    const rate = await env.ANALYTICS_RATE_LIMITER.limit({ key: clientIp });
    if (!rate.success) return json({ error: "Too many analytics events. Try again later." }, 429);
  } catch (error) {
    console.error("JARVIS_ANALYTICS_RATE_LIMIT_ERROR:", error);
    return json({ error: "Analytics ingestion is temporarily unavailable." }, 503);
  }

  const declaredLength = Number(request.headers.get("Content-Length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return json({ error: "Request body is too large." }, 413);
  }

  let raw: string;
  try {
    raw = await request.text();
  } catch {
    return json({ error: "Invalid request body." }, 400);
  }
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    return json({ error: "Request body is too large." }, 413);
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return json({ error: "Invalid JSON." }, 400);
  }
  const event = validateAnalyticsEvent(parsed);
  if (!event) return json({ error: "Invalid analytics event." }, 400);

  try {
    env.ANALYTICS.writeDataPoint({
      blobs: [event.event, event.appVersion, event.platform],
      doubles: [1, event.durationMs],
      indexes: [event.event],
    });
    return json({ accepted: true }, 202);
  } catch (error) {
    console.error("JARVIS_ANALYTICS_WRITE_ERROR:", error);
    return json({ error: "Analytics is temporarily unavailable." }, 503);
  }
}
