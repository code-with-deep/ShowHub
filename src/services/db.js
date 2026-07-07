// IndexedDB setup via idb library
// stores: titles (main cache), meta (pagination state)
import { openDB } from 'idb'

const DB_NAME = import.meta.env.VITE_APP_NAME || 'ShowHub'
const DB_VERSION = 1

let _db = null

async function getDB() {
  if (_db) return _db
  _db = await openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains('titles')) {
        const store = db.createObjectStore('titles', { keyPath: 'id' })
        store.createIndex('by_type', 'type')
        store.createIndex('by_year', 'startYear')
      }
      if (!db.objectStoreNames.contains('meta')) {
        db.createObjectStore('meta')
      }
    },
  })
  return _db
}

export async function cacheTitles(titles) {
  const db = await getDB()
  const tx = db.transaction('titles', 'readwrite')
  for (const t of titles) {
    tx.store.put(t)
  }
  await tx.done
}

export async function getAllCachedTitles() {
  const db = await getDB()
  return db.getAll('titles')
}

export async function getCachedTitle(id) {
  const db = await getDB()
  return db.get('titles', id)
}

export async function getCachedCount() {
  const db = await getDB()
  return db.count('titles')
}

export async function saveMeta(key, value) {
  const db = await getDB()
  return db.put('meta', value, key)
}

export async function getMeta(key) {
  const db = await getDB()
  return db.get('meta', key)
}

export async function clearCache() {
  const db = await getDB()
  await db.clear('titles')
  await db.clear('meta')
}
