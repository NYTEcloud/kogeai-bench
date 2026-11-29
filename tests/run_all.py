#!/usr/bin/env python3
"""Run hidden tests against extracted solutions. Never used as an AI-code executor on the ops box."""
from __future__ import annotations

import json
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOLUTIONS = ROOT / "solutions"
OUT = ROOT / "results" / "ci-results.json"

TASKS = {
    "01-phone-e164": {
        "kind": "python",
        "file": "normalize_to_e164.py",
        "cmd": ["python3", "-m", "unittest", "tests.test_phone", "-v"],
    },
    "01-phone-e164-complete": {
        "kind": "python",
        "file": "normalize_to_e164.py",
        "cmd": ["python3", "-m", "unittest", "tests.test_phone", "-v"],
    },
    "02-debounce": {
        "kind": "node-ts",
        "file": "debounce.ts",
        "cmd": ["node", "--experimental-strip-types", "--test", "tests/test_debounce.mjs"],
    },
    "03-csv-to-json": {
        "kind": "python",
        "file": "csv_to_records.py",
        "cmd": ["python3", "-m", "unittest", "tests.test_csv", "-v"],
    },
    "04-merge-intervals": {
        "kind": "node-ts",
        "file": "merge_intervals.ts",
        "cmd": ["node", "--experimental-strip-types", "--test", "tests/test_intervals.mjs"],
    },
    "05-worker-route": {
        "kind": "node-ts",
        "file": "handle.ts",
        "cmd": ["node", "--experimental-strip-types", "--test", "tests/test_worker.mjs"],
    },
    "06-repo-time-whole": {
        "kind": "node-ts",
        "file": "worker/src/util/time.ts",
        "cmd": ["node", "--experimental-strip-types", "--test", "tests/test_time_edit.mjs"],
    },
    "06-repo-time-sr": {
        "kind": "node-ts",
        "file": "worker/src/util/time.ts",
        "cmd": ["node", "--experimental-strip-types", "--test", "tests/test_time_edit.mjs"],
    },
    "07-repo-storage-whole": {
        "kind": "node-ts",
        "file": "src/storage.ts",
        "cmd": ["node", "--experimental-strip-types", "--import", "./tests/register-ext.mjs", "--test", "tests/test_storage_edit.mjs"],
    },
    "07-repo-storage-sr": {
        "kind": "node-ts",
        "file": "src/storage.ts",
        "cmd": ["node", "--experimental-strip-types", "--import", "./tests/register-ext.mjs", "--test", "tests/test_storage_edit.mjs"],
    },
}


def run_one(model: str, task: str, meta: dict) -> dict:
    sdir = SOLUTIONS / model / task
    target = sdir / meta["file"]
    if not target.is_file():
        return {"model": model, "task": task, "status": "missing", "pass": False, "detail": f"no {meta['file']}"}
    env = os.environ.copy()
    env["SOLUTION_DIR"] = str(sdir.resolve())
    env["PYTHONPATH"] = str(ROOT)
    # unittest import path
    cmd = meta["cmd"]
    p = subprocess.run(
        cmd,
        cwd=ROOT,
        env=env,
        text=True,
        capture_output=True,
        timeout=60,
    )
    out = (p.stdout or "") + ("\n" + p.stderr if p.stderr else "")
    return {
        "model": model,
        "task": task,
        "status": "pass" if p.returncode == 0 else "fail",
        "pass": p.returncode == 0,
        "exit_code": p.returncode,
        "detail": out[-4000:],
    }


def main() -> int:
    rows = []
    if not SOLUTIONS.exists():
        print("no solutions/", file=sys.stderr)
        OUT.parent.mkdir(parents=True, exist_ok=True)
        OUT.write_text(json.dumps({"results": [], "error": "no solutions"}, indent=2))
        return 1
    models = sorted(p.name for p in SOLUTIONS.iterdir() if p.is_dir())
    for model in models:
        for task, meta in TASKS.items():
            rec = run_one(model, task, meta)
            if rec.get("status") == "missing":
                continue  # task not part of this model's solution set
            rows.append(rec)
    # review scores if present
    reviews = []
    for model in models:
        review = SOLUTIONS / model / "08-code-review" / "review.md"
        if review.is_file():
            p = subprocess.run(
                ["python3", str(ROOT / "tests" / "score_review.py"), str(review)],
                capture_output=True,
                text=True,
            )
            try:
                s = json.loads(p.stdout)
            except Exception:
                s = {"error": p.stderr[-500:]}
            s["model"] = model
            reviews.append(s)
    summary = {}
    for r in rows:
        s = summary.setdefault(r["model"], {"passed": 0, "total": 0})
        s["total"] += 1
        if r["pass"]:
            s["passed"] += 1
    doc = {"results": rows, "reviews": reviews, "summary": summary}
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(doc, indent=2))
    print(json.dumps({"summary": summary, "reviews": reviews}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
