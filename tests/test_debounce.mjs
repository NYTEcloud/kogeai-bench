import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { test, before, after } from "node:test";

const dir = process.env.SOLUTION_DIR;
if (!dir) throw new Error("SOLUTION_DIR required");

const realSet = globalThis.setTimeout;
const realClear = globalThis.clearTimeout;

let now = 0;
/** @type {{id:number, fn:Function, when:number}[]} */
let timers = [];
let nextId = 1;

function installClock() {
  now = 0;
  timers = [];
  nextId = 1;
  globalThis.setTimeout = (fn, ms, ...args) => {
    const id = nextId++;
    timers.push({ id, fn: () => fn(...args), when: now + Number(ms) });
    return id;
  };
  globalThis.clearTimeout = (id) => {
    timers = timers.filter((t) => t.id !== id);
  };
}

function advance(ms) {
  const target = now + ms;
  while (true) {
    const due = timers.filter((t) => t.when <= target).sort((a, b) => a.when - b.when);
    if (due.length === 0) {
      now = target;
      return;
    }
    const t = due[0];
    timers = timers.filter((x) => x.id !== t.id);
    now = t.when;
    t.fn();
  }
}

function restoreClock() {
  globalThis.setTimeout = realSet;
  globalThis.clearTimeout = realClear;
}

const { debounce } = await import(pathToFileURL(join(dir, "debounce.ts")).href);

before(() => installClock());
after(() => restoreClock());

test("trailing debounce calls once with last args", () => {
  installClock();
  const calls = [];
  const d = debounce((x) => calls.push(x), 100);
  d(1);
  d(2);
  d(3);
  assert.deepEqual(calls, []);
  advance(99);
  assert.deepEqual(calls, []);
  advance(1);
  assert.deepEqual(calls, [3]);
  advance(1000);
  assert.deepEqual(calls, [3]);
});

test("cancel drops the pending call", () => {
  installClock();
  const calls = [];
  const d = debounce((x) => calls.push(x), 50);
  d("a");
  d.cancel();
  advance(100);
  assert.deepEqual(calls, []);
});

test("flush invokes immediately then does not fire again", () => {
  installClock();
  const calls = [];
  const d = debounce((x) => calls.push(x), 200);
  d("x");
  d.flush();
  assert.deepEqual(calls, ["x"]);
  advance(200);
  assert.deepEqual(calls, ["x"]);
  d.flush();
  assert.deepEqual(calls, ["x"]);
});

test("preserves this", () => {
  installClock();
  const seen = [];
  const obj = {
    n: 7,
    bump: debounce(function (k) {
      seen.push([this, k]);
    }, 10),
  };
  obj.bump("z");
  advance(10);
  assert.equal(seen.length, 1);
  assert.equal(seen[0][0], obj);
  assert.equal(seen[0][1], "z");
});
