import { openDB, DBSchema, IDBPDatabase } from 'idb';

interface GhostDB extends DBSchema {
  identity: {
    key: string;
    value: string;
  };
}

const DB_NAME = 'orbit_ghost';
const STORE_NAME = 'identity';
const GHOST_KEY = 'ghost_id';

async function getDB(): Promise<IDBPDatabase<GhostDB>> {
  return openDB<GhostDB>(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    },
  });
}

/**
 * Save Ghost ID to IndexedDB
 */
export async function saveGhostID(ghostId: string): Promise<void> {
  const db = await getDB();
  await db.put(STORE_NAME, ghostId, GHOST_KEY);
}

/**
 * Retrieve Ghost ID from IndexedDB
 */
export async function getGhostID(): Promise<string | null> {
  const db = await getDB();
  const val = await db.get(STORE_NAME, GHOST_KEY);
  return val || null;
}

/**
 * Clear Ghost ID from storage
 */
export async function clearGhostID(): Promise<void> {
  const db = await getDB();
  await db.delete(STORE_NAME, GHOST_KEY);
}
