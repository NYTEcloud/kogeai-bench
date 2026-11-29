export async function handle(request: Request): Promise<Response> {
  const pathname = new URL(request.url).pathname;

  const json = (
    body: unknown,
    status: number = 200,
    headers: Record<string, string> = {}
  ): Response =>
    new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json", ...headers },
    });

  switch (pathname) {
    case "/health":
      if (request.method !== "GET") {
        return json({ error: "method_not_allowed" }, 405, { Allow: "GET" });
      }
      return json({ ok: true });

    case "/echo":
      if (request.method !== "POST") {
        return json({ error: "method_not_allowed" }, 405, { Allow: "POST" });
      }
      const contentType = request.headers.get("Content-Type");
      if (!contentType || !contentType.includes("application/json")) {
        return json({ error: "unsupported_media_type" }, 415);
      }
      try {
        const body = await request.json();
        return json(body);
      } catch {
        return json({ error: "invalid_json" }, 400);
      }

    default:
      return json({ error: "not_found" }, 404);
  }
}
