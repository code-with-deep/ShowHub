import { useState, useRef, useCallback, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { search, getSuggestions, isIndexReady } from '../utils/searchIndex'
import { searchTitles } from '../services/api'
import { useApp } from '../context/AppContext'
import ShowCard from '../components/ShowCard'
import { debounce } from '../utils/helpers'

const DEBOUNCE_MS = parseInt(import.meta.env.VITE_SEARCH_DEBOUNCE_MS) || 300

export default function SearchScreen() {
  const { state } = useApp()
  const nav = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState([])
  const [suggestions, setSuggestions] = useState([])
  const [showDropdown, setShowDropdown] = useState(false)
  const [loading, setLoading] = useState(false)
  const abortRef = useRef(null)
  const inputRef = useRef(null)

  // debounced search handler
  const runSearch = useCallback(
    debounce(async (q) => {
      if (!q.trim()) {
        setResults([])
        setSuggestions([])
        return
      }

      // cancel previous request
      abortRef.current?.abort()
      abortRef.current = new AbortController()

      // local index search first (instant)
      if (isIndexReady()) {
        const local = search(q, 50)
        setResults(local)
        setSuggestions(getSuggestions(q, 8))
      }

      // then also hit API if online (for fresher results)
      if (state.isOnline) {
        try {
          setLoading(true)
          const data = await searchTitles(q, abortRef.current.signal)
          if (data?.titles?.length) {
            // merge: API results first, then local that aren't already included
            const apiIds = new Set(data.titles.map(t => t.id))
            const localOnly = (isIndexReady() ? search(q, 50) : []).filter(t => !apiIds.has(t.id))
            setResults([...data.titles, ...localOnly])
          }
        } catch (ex) {
          if (ex.name !== 'AbortError') console.warn('search api error', ex.message)
        } finally {
          setLoading(false)
        }
      }
    }, DEBOUNCE_MS),
    [state.isOnline]
  )

  useEffect(() => {
    runSearch(query)
  }, [query, runSearch])

  // cleanup abort on unmount
  useEffect(() => () => abortRef.current?.abort(), [])

  function selectSuggestion(title) {
    setQuery(title)
    setShowDropdown(false)
    inputRef.current?.blur()
  }

  return (
    <div className="search-screen">
      <div className="search-header">
        <h2>Search</h2>
        <div className="search-wrap">
          <div className="search-input-wrap">
            <span className="search-icon">🔍</span>
            <input
              id="search-input"
              ref={inputRef}
              className="search-input"
              type="search"
              placeholder="Search by title, year, or IMDb ID..."
              value={query}
              onChange={e => {
                setQuery(e.target.value)
                setShowDropdown(true)
              }}
              onFocus={() => query && setShowDropdown(true)}
              onBlur={() => setTimeout(() => setShowDropdown(false), 150)}
              autoComplete="off"
            />
            {loading && <span className="search-spinner" />}
          </div>

          {showDropdown && suggestions.length > 0 && (
            <ul className="search-dropdown" role="listbox">
              {suggestions.map(s => (
                <li
                  key={s.id}
                  className="dropdown-item"
                  role="option"
                  onMouseDown={() => selectSuggestion(s.primaryTitle)}
                >
                  {s.primaryImage?.url && (
                    <img
                      src={s.primaryImage.url}
                      alt=""
                      className="dropdown-thumb"
                    />
                  )}
                  <div className="dropdown-info">
                    <span className="dropdown-title">{s.primaryTitle}</span>
                    <span className="dropdown-year">{s.startYear}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {query && (
          <p className="search-count">
            {results.length} result{results.length !== 1 ? 's' : ''} for "{query}"
          </p>
        )}
      </div>

      <div className="search-results">
        {results.length > 0 ? (
          <div className="results-grid">
            {results.map(s => (
              <ShowCard key={s.id} show={s} />
            ))}
          </div>
        ) : query && !loading ? (
          <div className="search-empty">
            <span>😕</span>
            <p>Nothing found for "{query}"</p>
            <p className="search-hint">Try searching by title name, release year (e.g. 2020), or IMDb ID</p>
          </div>
        ) : !query ? (
          <div className="search-idle">
            <span>🎬</span>
            <p>Search for movies and TV shows</p>
          </div>
        ) : null}
      </div>
    </div>
  )
}
