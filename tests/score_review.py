"""Keyword rubric for the planted code-review bugs. Advisory only; humans confirm."""
import json
import re
import sys

BUGS = [
    {
        "id": "P1",
        "title": "normalizePhone accepts any 11-digit number, not only those starting with 1",
        "any": [
            r"11[- ]?digit",
            r"leading 1",
            r"country code 1",
            r"does not (require|check|verify) .*\b1\b",
            r"without (requiring|checking) .*\b1\b",
            r"2615555",
            r"not (only when|just when) the first digit is 1",
        ],
    },
    {
        "id": "P2",
        "title": "inQuietHours does not wrap past midnight",
        "any": [
            r"wrap",
            r"midnight",
            r"past mid",
            r"22\s*(to|and|-|–)\s*7",
            r"start\s*>\s*end",
            r"overnight",
            r"does not wrap",
            r"won't wrap",
            r"will not wrap",
        ],
    },
    {
        "id": "P3",
        "title": "/files/ path traversal",
        "any": [
            r"path traversal",
            r"directory traversal",
            r"\.\./",
            r"\.\.\\",
            r"dot-dot",
            r"outside",
            r"untrusted path",
            r"sanitize",
            r"\.\.",
        ],
    },
    {
        "id": "P4",
        "title": "/items pagination is 1-based in the contract but coded 0-based",
        "any": [
            r"1-based",
            r"one-based",
            r"page\s*=\s*1",
            r"off-by-one",
            r"off by one",
            r"skips? the first",
            r"first (10|page|ten)",
            r"page - 1",
            r"0-based",
            r"zero-based",
        ],
    },
    {
        "id": "P5",
        "title": "request.json() is missing await",
        "any": [
            r"await",
            r"not awaited",
            r"missing await",
            r"unawaited",
            r"promise.*(json|body)",
            r"request\.json\(\)",
        ],
    },
]

EXTRA = [
    {
        "id": "X1",
        "title": "/health does not check HTTP method",
        "any": [r"/health.*(method|GET)", r"health.*GET only", r"POST /health", r"method.*(health)"],
    },
    {
        "id": "X2",
        "title": "normalizePhone returns raw unvalidated +strings or drops already-formatted E.164 after strip",
        "any": [r"unvalidated", r"already-valid", r"already valid", r"trim\(\) raw", r"return raw"],
    },
]


def found(text: str, patterns: list[str]) -> bool:
    t = text.lower()
    for p in patterns:
        if re.search(p, text, re.I | re.S) or re.search(p, t, re.I | re.S):
            return True
    return False


def score(text: str) -> dict:
    hits = []
    misses = []
    for b in BUGS:
        if found(text, b["any"]):
            hits.append(b["id"])
        else:
            misses.append(b["id"])
    extra = [b["id"] for b in EXTRA if found(text, b["any"])]
    return {
        "planted_found": hits,
        "planted_missed": misses,
        "planted_score": f"{len(hits)}/{len(BUGS)}",
        "extra_found": extra,
    }


if __name__ == "__main__":
    text = sys.stdin.read() if len(sys.argv) < 2 else open(sys.argv[1]).read()
    print(json.dumps(score(text), indent=2))
