import { exports } from "cloudflare:workers";
import { RULES_VERSION } from "@obelisk/engine";
import { expect, test } from "vitest";

const binding = exports as typeof exports & { default: Fetcher };
const request = (path: string, init?: RequestInit) =>
  binding.default.fetch(new Request(`https://worker.test${path}`, init));

test("serves health with the shared engine rules version", async () => {
  const response = await request("/health");
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ ok: true, rulesVersion: RULES_VERSION });
});

test("guest, match room, and queue report their pending state", async () => {
  for (const response of [
    await request("/auth/guest", { method: "POST" }),
    await request("/match/demo", { headers: { Upgrade: "websocket" } }),
    await request("/queue", { method: "POST" }),
  ]) {
    expect(response.status).toBe(501);
    expect(await response.json()).toEqual({ error: "not_implemented" });
  }
});

test("unknown routes and unsupported methods return 404", async () => {
  expect((await request("/health", { method: "POST" })).status).toBe(404);
  expect((await request("/match/")).status).toBe(404);
  expect((await request("/")).status).toBe(404);
});
