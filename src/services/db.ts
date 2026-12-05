import type { StudyPack, ProgressStats, AppSettings, AlertSettings, DestinationPreset } from '../types';
import { STARTER_PACKS, DEFAULT_PROGRESS, DEFAULT_SETTINGS, DEFAULT_ALERT_SETTINGS, DESTINATION_PRESETS } from '../data/starterPacks';

const DB_NAME = 'safarstudy_db';
const DB_VERSION = 1;
const STORE_PACKS = 'study_packs';
const STORE_FILES = 'uploaded_files';
const STORE_KV = 'kv_store';

export interface StoredFileBlob {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
  createdAt: number;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not supported'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PACKS)) {
        db.createObjectStore(STORE_PACKS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_FILES)) {
        db.createObjectStore(STORE_FILES, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_KV)) {
        db.createObjectStore(STORE_KV);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(storeName, 'readonly');
      const store = tx.objectStore(storeName);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result as T[]);
      req.onerror = () => reject(req.error);
    });
  } catch {
    const raw = localStorage.getItem(`safar_${storeName}`);
    return raw ? (JSON.parse(raw) as T[]) : [];
  }
}

async function idbPut<T>(storeName: string, value: T, key?: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = key !== undefined ? store.put(value, key) : store.put(value);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Fallback handled by callers if needed
  }
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(storeName, 'readwrite');
      const store = tx.objectStore(storeName);
      const req = store.delete(key);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
}

async function kvGet<T>(key: string, fallback: T): Promise<T> {
  try {
    const db = await openDB();
    const val = await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE_KV, 'readonly');
      const store = tx.objectStore(STORE_KV);
      const req = store.get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
    if (val !== undefined) return val;
  } catch {
    // fallback to localStorage
  }
  const ls = localStorage.getItem(`safar_kv_${key}`);
  return ls ? (JSON.parse(ls) as T) : fallback;
}

async function kvSet<T>(key: string, value: T): Promise<void> {
  localStorage.setItem(`safar_kv_${key}`, JSON.stringify(value));
  await idbPut(STORE_KV, value, key);
}

export async function loadPacks(): Promise<StudyPack[]> {
  const initialized = await kvGet<boolean>('packs_initialized', false);
  const existing = await idbGetAll<StudyPack>(STORE_PACKS);
  if (!initialized && existing.length === 0) {
    for (const pack of STARTER_PACKS) {
      await idbPut(STORE_PACKS, pack);
    }
    localStorage.setItem(`safar_${STORE_PACKS}`, JSON.stringify(STARTER_PACKS));
    await kvSet('packs_initialized', true);
    return [...STARTER_PACKS].sort((a, b) => b.createdAt - a.createdAt);
  }
  return existing.sort((a, b) => b.createdAt - a.createdAt);
}

export async function savePack(pack: StudyPack): Promise<void> {
  await idbPut(STORE_PACKS, pack);
  const all = await idbGetAll<StudyPack>(STORE_PACKS);
  localStorage.setItem(`safar_${STORE_PACKS}`, JSON.stringify(all));
}

export async function deletePack(id: string): Promise<void> {
  await idbDelete(STORE_PACKS, id);
  const all = await idbGetAll<StudyPack>(STORE_PACKS);
  localStorage.setItem(`safar_${STORE_PACKS}`, JSON.stringify(all));
}

export async function saveUploadedFile(file: StoredFileBlob): Promise<void> {
  await idbPut(STORE_FILES, file);
}

export async function loadProgress(): Promise<ProgressStats> {
  return kvGet<ProgressStats>('progress', DEFAULT_PROGRESS);
}

export async function saveProgress(stats: ProgressStats): Promise<void> {
  await kvSet('progress', stats);
}

const RETIRED_GEMINI_MODELS = new Set(['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash']);

export async function loadSettings(): Promise<AppSettings> {
  const saved = await kvGet<AppSettings>('settings', DEFAULT_SETTINGS);
  const next: AppSettings = { ...saved };
  if (!next.geminiApiKey && DEFAULT_SETTINGS.geminiApiKey) {
    next.geminiApiKey = DEFAULT_SETTINGS.geminiApiKey;
  }
  if (!next.geminiModel || RETIRED_GEMINI_MODELS.has(next.geminiModel)) {
    next.geminiModel = DEFAULT_SETTINGS.geminiModel;
  }
  return next;
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await kvSet('settings', settings);
}

export async function loadAlertSettings(): Promise<AlertSettings> {
  return kvGet<AlertSettings>('alert_settings', DEFAULT_ALERT_SETTINGS);
}

export async function saveAlertSettings(settings: AlertSettings): Promise<void> {
  await kvSet('alert_settings', settings);
}

export async function loadCustomDestinations(): Promise<DestinationPreset[]> {
  return kvGet<DestinationPreset[]>('custom_destinations', DESTINATION_PRESETS);
}

export async function saveCustomDestinations(dests: DestinationPreset[]): Promise<void> {
  await kvSet('custom_destinations', dests);
}

export async function resetDemoData(): Promise<void> {
  for (const pack of STARTER_PACKS) {
    await idbPut(STORE_PACKS, pack);
  }
  await kvSet('packs_initialized', true);
  await kvSet('progress', DEFAULT_PROGRESS);
  await kvSet('alert_settings', DEFAULT_ALERT_SETTINGS);
  await kvSet('custom_destinations', DESTINATION_PRESETS);
}
