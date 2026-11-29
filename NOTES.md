# Benchmark notes

Date: 2026-11-28 (America/Chicago).

## Model IDs used

`~/.local/bin` was missing on this box (no `nyte-fast-code`, `nyte-triage`, `nyte-verify`, or `op` binaries), so IDs were taken from AGENTS.md, the live provider `/v1/models` lists, and the KOGEAI gateway config:

| Wrapper | Provider | Model ID used | How chosen |
|---|---|---|---|
| KOGEAI | Kyle's 2-Mac EXO cluster via LiteLLM `http://127.0.0.1:4000/v1` | `kogeai` → `mlx-community/gpt-oss-20b-MXFP4-Q8` | Gateway config. Every response must have `fallbacks_attempted=0` and `api_base` on `kyles-macbook-pro.tail40f6e6.ts.net`. Groq fallbacks are not counted as KOGEAI. |
| nyte-fast-code | Cerebras | `qwen-3.8-27b` | Only two public Cerebras models were on the NYTE key: `qwen-3.8-27b` and `gpt-oss-120b`. Qwen 3.8 27B is Cerebras's coding/agentic model. Called with `reasoning_effort=low` to keep the run cheap. |
| nyte-triage | Groq | `openai/gpt-oss-120b` | Same model the KOGEAI fallback uses (`nyte-cloud-fast`) and the one named in the ops loop for triage. `reasoning_effort=low`. Direct Groq calls from this box need a browser User-Agent (Cloudflare 1010 otherwise). |
| nyte-verify | Anthropic | `claude-fable-5-2` | AGENTS.md: nyte-verify picks the newest model from `/v1/models`; today that is `claude-fable-5-2`. Claude once per task only. |

## Cost list prices (uncached, Nov 2026)

- Cerebras `qwen-3.8-27b`: $0.99 / $1.49 per M input/output
- Groq `openai/gpt-oss-120b`: $0.15 / $0.60 per M
- Anthropic `claude-fable-5-2`: $8 / $40 per M
- KOGEAI: $0 on the Mac cluster

## Safety

Generated code is not executed on the operations box. Hidden tests run only on GitHub-hosted `ubuntu-latest` in the public scratch repo. `git apply --check` is local and does not execute code.
