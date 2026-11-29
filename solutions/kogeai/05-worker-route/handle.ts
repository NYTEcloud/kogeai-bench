export async function handle(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method;

  const jsonResponse = (body: any, status: number = 200, allow?: string): Response => {
    const headers = new Headers({ "Content-Type": "application/json" });
    if (allow !== undefined) headers.set("Allow", allow);
    return new Response(JSON.stringify(body), { status, headers });
  };

  // Health check
  if (pathname === "/health") {
    if (method !== "GET") {
      return jsonResponse({ error: "method_not_allowed" }, 405, "GET");
    }
    return jsonResponse({ ok: true });
  }

  // Echo
  if (pathname === "/echo") {
    if (method !== "POST") {
      return jsonResponse({ error: "method_not_allowed" }, 405, "POST");
    }
    const ct = request.headers.get("content-type")?.toLowerCase() ?? "";
    if (!ct.includes("application/json")) {
      return jsonResponse({ error: "unsupported_media_type" }, 415);
    }
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return jsonResponse({ error: "invalid_json" }, 400);
    }
    return jsonResponse(body);
  }

  // Not found
  return jsonResponse({ error: "not_found" }, 404);
}
