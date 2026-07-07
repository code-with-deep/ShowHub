// search index - works off locally cached titles
// uses Map for fast lookups, prefix map handles autocomplete

let titleMap = new Map()
let prefixIdx = new Map()
let yearIdx = new Map()
let indexReady = false

export function buildIndex(titles) {
  titleMap.clear()
  prefixIdx.clear()
  yearIdx.clear()

  for (const t of titles) {
    titleMap.set(t.id, t)

    if (t.startYear) {
      const yr = String(t.startYear)
      if (!yearIdx.has(yr)) yearIdx.set(yr, new Set())
      yearIdx.get(yr).add(t.id)
    }

    // index first 20 chars of title as prefixes
    const name = (t.primaryTitle || '').toLowerCase()
    for (let i = 1; i <= Math.min(name.length, 20); i++) {
      const prefix = name.slice(0, i)
      if (!prefixIdx.has(prefix)) prefixIdx.set(prefix, new Set())
      prefixIdx.get(prefix).add(t.id)
    }
  }

  indexReady = true
  console.log(`[search] indexed ${titleMap.size} titles`)
}

export function isIndexReady() {
  return indexReady
}

// handles id, year, and name prefix searches
export function search(query, limit = 20) {
  if (!query || !indexReady) return []

  const q = query.trim().toLowerCase()
  const results = new Map()

  // direct ID lookup (handles "tt0944947" format)
  if (q.startsWith('tt')) {
    const byId = titleMap.get(q)
    if (byId) results.set(byId.id, byId)
  }

  if (/^\d+$/.test(q)) {
    const byId = titleMap.get('tt' + q)
    if (byId) results.set(byId.id, byId)

    // check as year too
    const byYear = yearIdx.get(q)
    if (byYear) {
      for (const id of byYear) {
        if (results.size >= limit) break
        results.set(id, titleMap.get(id))
      }
    }
  }

  // prefix search on name — always runs so partial matches work
  const matches = prefixIdx.get(q)
  if (matches) {
    for (const id of matches) {
      if (results.size >= limit) break
      results.set(id, titleMap.get(id))
    }
  }

  return Array.from(results.values()).filter(Boolean).slice(0, limit)
}

export function getSuggestions(query, max = 8) {
  if (!query || !indexReady) return []
  const q = query.trim().toLowerCase()
  const ids = prefixIdx.get(q)
  if (!ids) return []
  return Array.from(ids)
    .slice(0, max)
    .map(id => titleMap.get(id))
    .filter(Boolean)
}

export function getById(id) {
  return titleMap.get(id) || null
}
