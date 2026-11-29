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

export async function clearState(): Promise<void> {
  try {
    await AsyncStorage.removeItem(STORAGE_KEY);
  } catch {
    // Swallow errors, same policy as saveState
  }
}

export async function hasState(): Promise<boolean> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    try {
      JSON.parse(raw);
      return true;
    } catch {
      return false;
    }
  } catch {
    return false;
  }
}
