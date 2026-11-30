import { describe, expect, it, vi } from "vitest";
import { handleAnalyticsEventRequest, validateAnalyticsEvent } from "../src/analytics";

const validEvent = {
  event: "voice_mode_started",
  appVersion: "1.0",
  platform: "android",
};

describe("analytics event validation", () => {
  it("accepts allowlisted event names and bounded metadata", () => {
    expect(validateAnalyticsEvent(validEvent)).toEqual({
      ...validEvent,
      durationMs: 0,
    });
  });

  it("rejects arbitrary event names and unsupported platforms", () => {
    expect(validateAnalyticsEvent({ ...validEvent, event: "message_content" })).toBeNull();
    expect(validateAnalyticsEvent({ ...validEvent, platform: "web" })).toBeNull();
  });

  it("rejects malformed versions and invalid durations", () => {
    expect(validateAnalyticsEvent({ ...validEvent, appVersion: "x".repeat(31) })).toBeNull();
    expect(validateAnalyticsEvent({ ...validEvent, durationMs: -1 })).toBeNull();
    expect(validateAnalyticsEvent({ ...validEvent, durationMs: 600001 })).toBeNull();
  });

  it("ignores extra properties and never requires user or message identifiers", () => {
    expect(validateAnalyticsEvent({
      ...validEvent,
      message: "private message",
      email: "private@example.invalid",
      deviceId: "not-collected",
    })).toEqual({ ...validEvent, durationMs: 0 });
  });
});

describe("analytics event endpoint", () => {
  it("writes only allowlisted dimensions and returns 202", async () => {
    const writeDataPoint = vi.fn();
    const request = new Request("https://example.workers.dev/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validEvent),
    });
    const response = await handleAnalyticsEventRequest(request, {
      ANALYTICS: { writeDataPoint },
    } as never);
    expect(response.status).toBe(202);
    expect(writeDataPoint).toHaveBeenCalledWith({
      blobs: ["voice_mode_started", "1.0", "android"],
      doubles: [1, 0],
      indexes: ["voice_mode_started"],
    });
  });

  it("rejects invalid requests without writing", async () => {
    const writeDataPoint = vi.fn();
    const request = new Request("https://example.workers.dev/api/analytics/event", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...validEvent, event: "collect_everything" }),
    });
    const response = await handleAnalyticsEventRequest(request, {
      ANALYTICS: { writeDataPoint },
    } as never);
    expect(response.status).toBe(400);
    expect(writeDataPoint).not.toHaveBeenCalled();
  });

  it("rejects non-JSON and non-POST requests", async () => {
    const env = { ANALYTICS: { writeDataPoint: vi.fn() } } as never;
    const getResponse = await handleAnalyticsEventRequest(new Request("https://example.workers.dev"), env);
    const textResponse = await handleAnalyticsEventRequest(new Request("https://example.workers.dev", {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: "no",
    }), env);
    expect(getResponse.status).toBe(405);
    expect(textResponse.status).toBe(415);
  });
});
