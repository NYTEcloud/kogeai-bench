const JSON_CONTENT_TYPE = "application/json";

function jsonResponse(
  body: unknown,
  status: number = 200,
  extraHeaders?: Record<string, string>,
): Response {
  return rawJsonResponse(JSON.stringify(body), status, extraHeaders);
}

function rawJsonResponse(
  serializedBody: string,
  status: number = 200,
  extraHeaders?: Record<string, string>,
): Response {
  const headers = new Headers({ "Content-Type": JSON_CONTENT_TYPE });
  if (extraHeaders) {
    for (const [name, value] of Object.entries(extraHeaders)) {
      headers.set(name, value);
    }
  }
  return new Response(serializedBody, { status, headers });
}

function methodNotAllowed(allowed: string): Response {
  return jsonResponse({ error: "method_not_allowed" }, 405, { Allow: allowed });
}

function handleHealth(request: Request): Response {
  if (request.method.toUpperCase() !== "GET") {
    return methodNotAllowed("GET");
  }
  return jsonResponse({ ok: true }, 200);
}

async function handleEcho(request: Request): Promise<Response> {
  if (request.method.toUpperCase() !== "POST") {
    return methodNotAllowed("POST");
  }

  const contentType = request.headers.get("Content-Type");
  if (
    contentType === null ||
    !contentType.toLowerCase().includes(JSON_CONTENT_TYPE)
  ) {
    return jsonResponse({ error: "unsupported_media_type" }, 415);
  }

  let serialized: string;
  try {
    const text = await request.text();
    const parsed: unknown = JSON.parse(text);

    // Only JSON objects or arrays are accepted (no primitives / null).
    if (parsed === null || typeof parsed !== "object") {
      return jsonResponse({ error: "invalid_json" }, 400);
    }

    serialized = JSON.stringify(parsed);
  } catch {
    // Covers unreadable bodies, malformed JSON, and pathological nesting.
    return jsonResponse({ error: "invalid_json" }, 400);
  }

  return rawJsonResponse(serialized, 200);
}

export async function handle(request: Request): Promise<Response> {
  try {
    let pathname: string;
    try {
      pathname = new URL(request.url).pathname;
    } catch {
      return jsonResponse({ error: "not_found" }, 404);
    }

    switch (pathname) {
      case "/health":
        return handleHealth(request);
      case "/echo":
        return await handleEcho(request);
      default:
        return jsonResponse({ error: "not_found" }, 404);
    }
  } catch {
    return jsonResponse({ error: "internal_error" }, 500);
  }
}
