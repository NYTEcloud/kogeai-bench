import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { join, dirname } from "node:path";
import { mkdirSync, writeFileSync, existsSync } from "node:fs";
import { test, before } from "node:test";

const dir = process.env.SOLUTION_DIR;
if (!dir) throw new Error("SOLUTION_DIR required");

const store = new Map();
const asyncStorage = {
  async getItem(k) {
    return store.has(k) ? store.get(k) : null;
  },
  async setItem(k, v) {
    store.set(k, String(v));
  },
  async removeItem(k) {
    store.delete(k);
  },
};

// Write stubs next to the applied file so relative imports resolve, and a
// node_modules shim for the AsyncStorage package. These are test fixtures,
// not model code.
const srcDir = join(dir, "src");
mkdirSync(srcDir, { recursive: true });
if (!existsSync(join(srcDir, "config.ts")) && !existsSync(join(srcDir, "config.js"))) {
  writeFileSync(join(srcDir, "config.ts"), 'export const STORAGE_KEY = "spinny-state";\n');
}
const coinsDir = join(dir, "public/engine/js");
mkdirSync(coinsDir, { recursive: true });
if (!existsSync(join(coinsDir, "coins.js"))) {
  writeFileSync(
    join(coinsDir, "coins.js"),
    "export function defaultState() { return { coins: 0 }; }\nexport function mergeState(s) { return { coins: 0, ...s }; }\n",
  );
}
const shimDir = join(dir, "node_modules/@react-native-async-storage/async-storage");
mkdirSync(shimDir, { recursive: true });
writeFileSync(
  join(shimDir, "package.json"),
  JSON.stringify({ name: "@react-native-async-storage/async-storage", type: "module", main: "index.js" }),
);
writeFileSync(
  join(shimDir, "index.js"),
  "const store = new Map();\nconst api = { async getItem(k){ return store.has(k)?store.get(k):null; }, async setItem(k,v){ store.set(k,String(v)); }, async removeItem(k){ store.delete(k); }, _reset(){ store.clear(); } };\nexport default api;\nexport { api as __store };\n",
);

const storagePath = existsSync(join(dir, "src/storage.ts")) ? join(dir, "src/storage.ts") : join(dir, "storage.ts");
const { clearState, hasState, saveState, loadState } = await import(pathToFileURL(storagePath).href);
const { default: AS } = await import(pathToFileURL(join(dir, "node_modules/@react-native-async-storage/async-storage/index.js")).href);

before(async () => {
  if (typeof AS._reset === "function") AS._reset();
});

test("hasState is false when empty", async () => {
  if (typeof AS._reset === "function") AS._reset();
  assert.equal(await hasState(), false);
});

test("hasState is true after a valid save, false after clearState", async () => {
  if (typeof AS._reset === "function") AS._reset();
  await saveState({ coins: 3 });
  assert.equal(await hasState(), true);
  await clearState();
  assert.equal(await hasState(), false);
});

test("hasState is false on invalid JSON", async () => {
  if (typeof AS._reset === "function") AS._reset();
  await AS.setItem("spinny-state", "{not-json");
  assert.equal(await hasState(), false);
});
