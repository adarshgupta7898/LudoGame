import AsyncStorage from '@react-native-async-storage/async-storage';
import { DEFAULT_LOCAL_DATA, deserializeLocalData, serializeLocalData, type LocalData } from './local-data';

const STORAGE_KEY = 'ludo.local.v1';

/** Storage is best-effort: unavailable, corrupt, or old data never blocks a match. */
export async function loadLocalData(): Promise<LocalData> {
  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    return deserializeLocalData(saved);
  } catch (error) {
    if (__DEV__) console.warn('[storage] Unable to load local preferences:', error);
    return DEFAULT_LOCAL_DATA;
  }
}

export async function saveLocalData(data: LocalData): Promise<void> {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, serializeLocalData(data));
  } catch (error) {
    if (__DEV__) console.warn('[storage] Unable to save local preferences:', error);
    // Persistence is optional; the in-memory game remains authoritative.
  }
}
