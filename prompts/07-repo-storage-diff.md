You are editing a real file from the NYTEcloud/spinny repo:

  src/storage.ts

Do not change any other file. Produce a unified diff (git-style, paths relative to the repo root) that can be applied with `git apply` onto the current file contents below.

Requested changes:
1. Add `export async function clearState(): Promise<void>` that removes `STORAGE_KEY` from AsyncStorage. Swallow errors (same policy as `saveState`).
2. Add `export async function hasState(): Promise<boolean>` that returns true only when a value exists at `STORAGE_KEY` and `JSON.parse` succeeds on it. Return false on missing keys, invalid JSON, or storage errors.

Do not reformat unrelated code. Do not add dependencies.

Current file:

```ts
import AsyncStorage from "@react-native-async-storage/async-storage";
import { STORAGE_KEY } from "./config";
import { defaultState, mergeState } from "../public/engine/js/coins.js";

export type GameState = ReturnType<typeof mergeState>;

export async function loadState(): Promise<GameState> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return mergeState(defaultState());
    return mergeState(JSON.parse(raw) as unknown);
  } catch {
    return mergeState(defaultState());
  }
}

export async function saveState(state: GameState): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(mergeState(state)));
  } catch {
    // On-device only; a full disk is not fatal to play.
  }
}
```

Output only the unified diff in one fenced code block (diff or patch). No preamble or explanation.
