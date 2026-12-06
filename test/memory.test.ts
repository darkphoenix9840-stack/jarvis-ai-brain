import { describe, expect, it, vi } from "vitest";
import { handleMemoryRequest } from "../src/index";

const deviceId = "123e4567-e89b-42d3-a456-426614174000";

function makeDb(options: {
  settings?: { enabled: number } | null;
  memories?: unknown[];
} = {}) {
  const calls: Array<{ sql: string; values: unknown[] }> = [];
  const db = {
    prepare: vi.fn((sql: string) => {
      const statement = {
        values: [] as unknown[],
        bind(...values: unknown[]) { this.values = values; return this; },
        first: vi.fn(async () => options.settings ?? null),
        all: vi.fn(async () => ({ results: options.memories ?? [] })),
        run: vi.fn(async () => ({ meta: { changes: 1 } })),
      };
      const originalRun = statement.run;
      statement.run = vi.fn(async () => {
        calls.push({ sql, values: statement.values });
        return originalRun();
      });
      return statement;
    }),
  };
  return { db, calls };
}

function post(body: unknown): Request {
  return new Request("https://worker.example/api/memory", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("device-scoped long-term memory API", () => {
  it("rejects malformed installation IDs before querying D1", async () => {
    const { db } = makeDb();
    const response = await handleMemoryRequest(post({
      action: "list", deviceId: "../../other-device",
    }), { DB: db } as never);
    expect(response.status).toBe(400);
    expect(db.prepare).not.toHaveBeenCalled();
  });

  it("requires an explicit boolean when changing memory consent", async () => {
    const { db, calls } = makeDb();
    const response = await handleMemoryRequest(post({
      action: "set_enabled", deviceId, enabled: "true",
    }), { DB: db } as never);
    expect(response.status).toBe(400);
    expect(calls).toHaveLength(0);
  });

  it("does not save any memory while the installation has memory disabled", async () => {
    const { db, calls } = makeDb({ settings: { enabled: 0 } });
    const response = await handleMemoryRequest(post({
      action: "save", deviceId, key: "preferred_language",
      value: "Hinglish", category: "user",
    }), { DB: db } as never);
    expect(response.status).toBe(403);
    expect(calls).toHaveLength(0);
  });

  it("stores only bounded, explicitly approved memory after opt-in", async () => {
    const { db, calls } = makeDb({ settings: { enabled: 1 } });
    const response = await handleMemoryRequest(post({
      action: "save", deviceId, key: "preferred_language",
      value: "Hinglish", category: "user",
    }), { DB: db } as never);
    expect(response.status).toBe(200);
    expect(calls).toHaveLength(1);
    expect(calls[0].sql).toContain("INSERT INTO user_memories");
    expect(calls[0].values).toEqual([deviceId, "preferred_language", "Hinglish", "user"]);
  });

  it("lists only a bounded set of memories belonging to the installation", async () => {
    const { db } = makeDb({ memories: [{ id: 1, key: "language", value: "Hinglish" }] });
    const response = await handleMemoryRequest(post({ action: "list", deviceId }), { DB: db } as never);
    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      memories: [{ id: 1, key: "language", value: "Hinglish" }],
    });
  });

  it("requires memory opt-in before saving and accepts only valid UUID versions", async () => {
    const { db } = makeDb({ settings: { enabled: 1 } });
    const response = await handleMemoryRequest(post({
      action: "save", deviceId: "00000000-0000-0000-0000-000000000000",
      key: "x", value: "y",
    }), { DB: db } as never);
    expect(response.status).toBe(400);
  });
});
