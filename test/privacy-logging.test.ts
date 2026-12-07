import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../src/index";

afterEach(() => vi.restoreAllMocks());

describe("mobile chat privacy logging", () => {
  it("does not write model response content to logs", async () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    const reply = "PRIVATE_REPLY_SENTINEL";
    const AI = {
      run: vi.fn(async () => ({ choices: [{ message: { content: reply } }] })),
    };
    const response = await worker.fetch(
      new Request("https://worker.example/api/mobile-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Explain how rainbows form." }),
      }),
      { AI } as never,
      {} as never,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({ reply });
    expect(log).toHaveBeenCalledWith("JARVIS_AI_LATENCY_MS:", expect.any(Number));
    expect(JSON.stringify(log.mock.calls)).not.toContain(reply);
  });

  it("does not expose provider exception details in error logs", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const AI = { run: vi.fn(async () => { throw new Error("PRIVATE_PROVIDER_EXCEPTION_SENTINEL"); }) };
    const response = await worker.fetch(
      new Request("https://worker.example/api/mobile-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Explain how rainbows form." }),
      }),
      { AI } as never,
      {} as never,
    );

    expect(response.status).toBe(502);
    expect(JSON.stringify(error.mock.calls)).not.toContain("PRIVATE_PROVIDER_EXCEPTION_SENTINEL");
  });

  it("does not dump an empty model result into error logs", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const AI = { run: vi.fn(async () => ({ response: "" })) };
    const response = await worker.fetch(
      new Request("https://worker.example/api/mobile-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: "Explain how rainbows form." }),
      }),
      { AI } as never,
      {} as never,
    );

    expect(response.status).toBe(502);
    expect(error).toHaveBeenCalledWith("JARVIS_EMPTY_REPLY");
    expect(JSON.stringify(error.mock.calls)).not.toContain("response");
  });
});
