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

/**
 * Removes the persisted game state from AsyncStorage.
 * Errors are swallowed to match the behaviour of `saveState`.
 */
export async function clearState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Swallow errors – non‑fatal for gameplay.
  }
}

/**
 * Checks whether a valid persisted state exists.
 * Returns `true` only if a value is present at `STORAGE_KEY` and can be parsed as JSON.
 * Any missing key, parse error, or storage error results in `false`.
 */
export async function hasState(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    JSON.parse(raw);
    return true;
  } catch {
    return false;
  }
}
