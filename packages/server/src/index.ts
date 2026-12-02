import { DurableObject } from "cloudflare:workers";
import { RULES_VERSION } from "@obelisk/engine";

interface Env {
  DB: D1Database;
  MATCH_ROOMS: DurableObjectNamespace<MatchRoom>;
  MATCHMAKER: DurableObjectNamespace<Matchmaker>;
}

function unavailable(): Response {
  return Response.json({ error: "not_implemented" }, { status: 501 });
}

export class MatchRoom extends DurableObject<Env> {
  fetch(): Response {
    return unavailable();
  }
}

export class Matchmaker extends DurableObject<Env> {
  fetch(): Response {
    return unavailable();
  }
}

export default {
  fetch(request): Response {
    const { pathname } = new URL(request.url);
    if (request.method === "GET" && pathname === "/health") {
      return Response.json({ ok: true, rulesVersion: RULES_VERSION });
    }
    if (request.method === "POST" && (pathname === "/auth/guest" || pathname === "/queue")) {
      return unavailable();
    }
    if (request.method === "GET" && /^\/match\/[^/]+$/.test(pathname)) {
      return unavailable();
    }
    return Response.json({ error: "not_found" }, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
