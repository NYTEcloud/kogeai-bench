import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { test } from "node:test";

const dir = process.env.SOLUTION_DIR;
if (!dir) throw new Error("SOLUTION_DIR required");
const { handle } = await import(pathToFileURL(join(dir, "handle.ts")).href);

async function call(method, path, { body, type } = {}) {
  const headers = {};
  if (type) headers["content-type"] = type;
  const init = { method, headers };
  if (body !== undefined) init.body = body;
  return handle(new Request("https://example.test" + path, init));
}

async function json(res) {
  const text = await res.text();
  return { status: res.status, type: res.headers.get("content-type") || "", allow: res.headers.get("allow") || "", body: text ? JSON.parse(text) : null };
}

test("GET /health", async () => {
  const r = await json(await call("GET", "/health"));
  assert.equal(r.status, 200);
  assert.match(r.type, /application\/json/);
  assert.deepEqual(r.body, { ok: true });
});

test("POST /echo happy path and query ignored", async () => {
  const r = await json(await call("POST", "/echo?x=1", { body: '{"a":1}', type: "application/json; charset=utf-8" }));
  assert.equal(r.status, 200);
  assert.match(r.type, /application\/json/);
  assert.deepEqual(r.body, { a: 1 });
});

test("POST /echo array ok", async () => {
  const r = await json(await call("POST", "/echo", { body: "[1,2]", type: "application/json" }));
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, [1, 2]);
});

test("POST /echo media and json errors", async () => {
  const noType = await json(await call("POST", "/echo", { body: "{}" }));
  assert.equal(noType.status, 415);
  assert.deepEqual(noType.body, { error: "unsupported_media_type" });
  const badType = await json(await call("POST", "/echo", { body: "{}", type: "text/plain" }));
  assert.equal(badType.status, 415);
  const invalid = await json(await call("POST", "/echo", { body: "{", type: "application/json" }));
  assert.equal(invalid.status, 400);
  assert.deepEqual(invalid.body, { error: "invalid_json" });
});

test("wrong methods get 405 and Allow", async () => {
  const postHealth = await json(await call("POST", "/health"));
  assert.equal(postHealth.status, 405);
  assert.match(postHealth.allow, /GET/);
  assert.deepEqual(postHealth.body, { error: "method_not_allowed" });
  const getEcho = await json(await call("GET", "/echo"));
  assert.equal(getEcho.status, 405);
  assert.match(getEcho.allow, /POST/);
});

test("unknown path 404", async () => {
  const r = await json(await call("GET", "/nope"));
  assert.equal(r.status, 404);
  assert.deepEqual(r.body, { error: "not_found" });
});
