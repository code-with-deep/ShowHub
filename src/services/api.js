// API calls to api.imdbapi.dev
// All requests go through here so we can handle offline/online gracefully
import { cacheTitles, getAllCachedTitles, getCachedTitle, saveMeta, getMeta } from './db'

const BASE = import.meta.env.VITE_API_BASE_URL

async function apiFetch(path, params = {}, signal) {
  const url = new URL(BASE + path)
  for (const [k, v] of Object.entries(params)) {
    if (Array.isArray(v)) {
      v.forEach(val => url.searchParams.append(k, val))
    } else if (v !== undefined && v !== null) {
      url.searchParams.set(k, v)
    }
  }
  const res = await fetch(url.toString(), { signal })
  if (!res.ok) throw new Error(`API error ${res.status}`)
  return res.json()
}

// Known popular IMDb IDs — TV shows + movies
// /titles/{id} endpoint is stable and always returns full data
const SEED_IDS = [
  // top TV series
  'tt0944947','tt0903747','tt1475582','tt0108778','tt0098904',
  'tt0386676','tt4574334','tt0455275','tt0141842','tt2861424',
  'tt0185906','tt0417299','tt0773262','tt1266020','tt2802850',
  'tt3107288','tt0460649','tt1442437','tt1831164','tt0264235',
  'tt3581920','tt0306414','tt1520211','tt2707408','tt3032476',
  'tt0121955','tt3006802','tt5753856','tt0472954','tt2442560',
  'tt0795176','tt1695360','tt4227538','tt0903747','tt0944947',
  'tt1831164','tt0411008','tt0436992','tt1657255','tt5071412',
  'tt2661044','tt6468322','tt0813715','tt1041686','tt7366338',
  'tt4288182','tt1124373','tt5753856','tt1726592','tt8702752',
  // popular movies
  'tt0111161','tt0068646','tt0071562','tt0468569','tt0050083',
  'tt0108052','tt0167260','tt0110912','tt0060196','tt0137523',
  'tt0816692','tt0133093','tt0099685','tt0245429','tt0120737',
  'tt0080684','tt0167261','tt0073486','tt0114369','tt0102926',
  'tt0038650','tt0317248','tt0118799','tt0120815','tt0027977',
  'tt0021749','tt0076759','tt0120689','tt0172495','tt0482571',
  'tt0910970','tt0266697','tt0435761','tt0253474','tt0407887',
  'tt1375666','tt0209144','tt0110413','tt0114814','tt0119217',
  'tt0112573','tt0088763','tt0082971','tt0087843','tt0105236',
  'tt0032553','tt1853728','tt0361748','tt0986264','tt0093058',
  // more tv series
  'tt2442560','tt1826940','tt1937390','tt0773262','tt3107288',
  'tt2802850','tt1462059','tt0098904','tt1219024','tt2356777',
  'tt0203259','tt6048596','tt1355642','tt7975244','tt8398600',
  'tt0290978','tt1856010','tt3398228','tt3107288','tt3244754',
  'tt1560220','tt0421357','tt1837492','tt6767736','tt5645432',
  'tt6741278','tt7335184','tt5290382','tt1837492','tt7694982',
  'tt2085059','tt4093826','tt5753856','tt7569592','tt3581920',
  'tt0364845','tt7440726','tt6262980','tt8332922','tt2741602',
  // more movies
  'tt4154756','tt4154796','tt0120586','tt1201607','tt0145487',
  'tt0062622','tt0078788','tt0053125','tt0056172','tt0058946',
  'tt0075314','tt0116282','tt0062901','tt0072684','tt1454029',
  'tt0087544','tt0087332','tt0083658','tt0089881','tt0091763',
  'tt1345836','tt0180093','tt0198781','tt0266543','tt0286106',
  'tt0299658','tt0330373','tt0347149','tt0353969','tt0382932',
  'tt0395169','tt0401792','tt0417741','tt0418279','tt0421715',
  'tt0443543','tt0448157','tt0462538','tt0479952','tt0481141',
  'tt0492402','tt0493464','tt0498381','tt0499549','tt0499571',
  'tt0499634','tt0499634','tt0502042','tt0502072','tt0505357',
  'tt0506759','tt0512562','tt0512563','tt0519606','tt0519608',
  'tt0519630','tt0524506','tt0528085','tt0534351','tt0540523',
]

// dedupe the seed list
const UNIQUE_SEEDS = [...new Set(SEED_IDS)]

// fetch up to 5 IDs at once via batchGet
async function batchGetTitles(ids, signal) {
  const data = await apiFetch('/titles:batchGet', { titleIds: ids }, signal)
  return data.titles || []
}

// Main background sync — uses batchGet with known IDs (stable endpoint)
// then tries search queries for variety
export function startBackgroundSync(onProgress) {
  let stopped = false

  async function run() {
    try {
      const cached = await getAllCachedTitles()
      const seenIds = new Set(cached.map(t => t.id))
      let totalFetched = cached.length

      if (totalFetched > 0) {
        onProgress?.({ done: false, count: totalFetched })
      }

      // batch fetch the seed IDs we don't have yet
      const missing = UNIQUE_SEEDS.filter(id => !seenIds.has(id))
      const batchSize = 5

      for (let i = 0; i < missing.length; i += batchSize) {
        if (stopped) break
        const chunk = missing.slice(i, i + batchSize)
        try {
          const titles = await batchGetTitles(chunk)
          const fresh = titles.filter(t => t && !seenIds.has(t.id))
          if (fresh.length) {
            await cacheTitles(fresh)
            fresh.forEach(t => seenIds.add(t.id))
            totalFetched += fresh.length
            onProgress?.({ done: false, count: totalFetched })
          }
          await new Promise(r => setTimeout(r, 250))
        } catch (e) {
          // skip failed batch
        }
      }

      // also try search queries for extra content
      const queries = [
        'action', 'drama', 'comedy', 'thriller', 'crime',
        'sci-fi', 'fantasy', 'horror', 'romance', 'mystery',
        'breaking bad', 'game of thrones', 'friends', 'office',
        'stranger things', 'lost', 'dexter', 'succession', 'house',
      ]

      for (const q of queries) {
        if (stopped) break
        try {
          const data = await apiFetch('/search/titles', { query: q, limit: 50 })
          const titles = (data.titles || []).filter(t => t && !seenIds.has(t.id))
          if (titles.length) {
            await cacheTitles(titles)
            titles.forEach(t => seenIds.add(t.id))
            totalFetched += titles.length
            onProgress?.({ done: false, count: totalFetched })
          }
          await new Promise(r => setTimeout(r, 350))
        } catch (e) {
          // search endpoint sometimes fails, just skip
        }
      }

      onProgress?.({ done: true, count: totalFetched })
    } catch (err) {
      console.warn('[sync]', err.message)
      onProgress?.({ done: true, count: 0 })
    }
  }

  run()
  return () => { stopped = true }
}

export async function getTitleById(id, signal) {
  const cached = await getCachedTitle(id)
  if (cached) return cached
  return apiFetch(`/titles/${id}`, {}, signal)
}

export async function searchTitles(query, signal) {
  return apiFetch('/search/titles', { query, limit: 50 }, signal)
}

export async function fetchTitlesPage(pageToken = null) {
  const params = {
    types: ['MOVIE', 'TV_SERIES', 'TV_MINI_SERIES'],
    sortBy: 'SORT_BY_POPULARITY',
    sortOrder: 'DESC',
  }
  if (pageToken) params.pageToken = pageToken
  return apiFetch('/titles', params)
}

export async function getTitleImages(id, signal) {
  return apiFetch(`/titles/${id}/images`, { pageSize: 10 }, signal)
}
