Write a single TypeScript module that exports:

    export async function handle(request: Request): Promise<Response>

This is a small Cloudflare Worker-style fetch handler. Use the standard Request and Response APIs only.

Routes:
- GET /health -> 200, Content-Type application/json, body {"ok":true}
- POST /echo -> 200, Content-Type application/json, body equal to the parsed JSON request body (must be a JSON object or array).
  - If Content-Type is missing or does not contain "application/json", return 415 with {"error":"unsupported_media_type"}
  - If the body is not valid JSON, return 400 with {"error":"invalid_json"}
- For /health or /echo with the wrong method, return 405, header Allow set to the allowed method (GET or POST), body {"error":"method_not_allowed"}
- Any other path -> 404 with {"error":"not_found"}

Match the path from the request URL pathname only (ignore query strings). No third-party packages. No network calls.

Output only the complete TypeScript file in one fenced code block. No preamble or explanation.
