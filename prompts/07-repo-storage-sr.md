You are editing a real file from the NYTEcloud/spinny repo:

  src/storage.ts

Requested changes:
1. Add `export async function clearState(): Promise<void>` that removes `STORAGE_KEY` from AsyncStorage. Swallow errors (same policy as `saveState`).
2. Add `export async function hasState(): Promise<boolean>` that returns true only when a value exists at `STORAGE_KEY` and `JSON.parse` succeeds on it. Return false on missing keys, invalid JSON, or storage errors.

Do not reformat unrelated code. Do not add dependencies. Do not output a unified diff or a git patch.

Return one or more SEARCH/REPLACE blocks for that file only. Each block must use this exact format (SEARCH text must match the current file uniquely):

FILE: src/storage.ts
<<<<<<< SEARCH
exact text from the current file
=======
replacement text
>>>>>>> REPLACE

You may use more than one block. Do not return the whole file. Do not return a unified diff. No preamble.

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
