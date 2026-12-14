import { openDB, type IDBPDatabase } from 'idb';
import type { AppEvent } from '../engine/events';

const DB_NAME = 'rekenbij';
const VERSION = 1;

let dbp: Promise<IDBPDatabase> | null = null;

function db() {
  dbp ??= openDB(DB_NAME, VERSION, {
    upgrade(d) {
      if (!d.objectStoreNames.contains('events')) d.createObjectStore('events', { keyPath: 'id' });
      if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv');
    },
  });
  return dbp;
}

export async function loadEvents(): Promise<AppEvent[]> {
  return (await db()).getAll('events');
}

export async function saveEvents(events: AppEvent[]): Promise<void> {
  const tx = (await db()).transaction('events', 'readwrite');
  await Promise.all([...events.map((e) => tx.store.put(e)), tx.done]);
}

export async function getKV<T>(key: string): Promise<T | undefined> {
  return (await db()).get('kv', key);
}

export async function setKV<T>(key: string, value: T): Promise<void> {
  await (await db()).put('kv', value, key);
}

export async function clearAll(): Promise<void> {
  const d = await db();
  await d.clear('events');
  await d.clear('kv');
}

/** Vraag de browser om de opslag niet op te ruimen (Safari ruimt anders na weken niet-gebruik op). */
export async function requestPersistence() {
  try {
    if (navigator.storage?.persist) await navigator.storage.persist();
  } catch {
    /* niet erg */
  }
}
