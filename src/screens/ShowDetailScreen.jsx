import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { getTitleById } from '../services/api'
import { addToWatchlist, removeFromWatchlist, addToHistory, getUserProfile } from '../services/userService'
import { formatRuntime, getRatingColor, resizeImg } from '../utils/helpers'

export default function ShowDetailScreen() {
  const { id } = useParams()
  const nav = useNavigate()
  const { state, dispatch } = useApp()
  const [show, setShow] = useState(null)
  const [loading, setLoading] = useState(true)
  const [err, setErr] = useState(null)
  const abortRef = useRef(new AbortController())

  const watchlist = state.profile?.watchlist || []
  const inWatchlist = watchlist.some(w => w.id === id)

  useEffect(() => {
    setLoading(true)
    setErr(null)

    getTitleById(id, abortRef.current.signal)
      .then(data => {
        setShow(data)
        // log to history
        if (state.user && data) {
          addToHistory(state.user.uid, data).then(() => {
            getUserProfile(state.user.uid).then(p =>
              dispatch({ type: 'SET_PROFILE', payload: p })
            )
          })
        }
      })
      .catch(ex => {
        if (ex.name !== 'AbortError') setErr('Failed to load show details')
      })
      .finally(() => setLoading(false))

    return () => {
      abortRef.current.abort()
      abortRef.current = new AbortController()
    }
  }, [id])

  async function toggleWatchlist() {
    if (!state.user) return
    if (inWatchlist) {
      await removeFromWatchlist(state.user.uid, id)
    } else {
      await addToWatchlist(state.user.uid, show)
    }
    const p = await getUserProfile(state.user.uid)
    dispatch({ type: 'SET_PROFILE', payload: p })
  }

  if (loading) {
    return (
      <div className="detail-screen detail-loading">
        <div className="detail-skeleton-hero" />
        <div className="detail-skeleton-body">
          <div className="skeleton-line w60" />
          <div className="skeleton-line w40" />
          <div className="skeleton-line w80" />
        </div>
      </div>
    )
  }

  if (err || !show) {
    return (
      <div className="detail-screen detail-error">
        <p>{err || 'Show not found'}</p>
        <button className="btn-secondary" onClick={() => nav(-1)}>Go Back</button>
      </div>
    )
  }

  const img = resizeImg(show.primaryImage?.url, 1280)
  const rating = show.rating?.aggregateRating
  const ratingColor = rating ? getRatingColor(rating) : null

  return (
    <div className="detail-screen">
      <div className="detail-hero" style={img ? { backgroundImage: `url(${img})` } : {}}>
        <div className="detail-hero-gradient" />
        <button className="btn-back" onClick={() => nav(-1)}>← Back</button>
        <div className="detail-hero-content">
          <h1 className="detail-title">{show.primaryTitle}</h1>
          {show.originalTitle !== show.primaryTitle && (
            <p className="detail-original-title">{show.originalTitle}</p>
          )}
          <div className="detail-meta">
            {show.startYear && <span>{show.startYear}{show.endYear ? ` – ${show.endYear}` : ''}</span>}
            {show.runtimeSeconds && <span>{formatRuntime(show.runtimeSeconds)}</span>}
            {show.type && <span className="detail-type">{show.type.replace('_', ' ')}</span>}
          </div>
          {rating && (
            <div className="detail-rating" style={{ color: ratingColor }}>
              ⭐ {rating.toFixed(1)}
              {show.rating.voteCount && (
                <span className="vote-count"> ({show.rating.voteCount.toLocaleString()} votes)</span>
              )}
            </div>
          )}
          {show.genres?.length > 0 && (
            <div className="detail-genres">
              {show.genres.map(g => <span key={g} className="genre-tag">{g}</span>)}
            </div>
          )}
          <p className="detail-plot">{show.plot}</p>
          <div className="detail-actions">
            <button id="btn-watchlist-detail" className={`btn-watchlist-lg ${inWatchlist ? 'active' : ''}`} onClick={toggleWatchlist}>
              {inWatchlist ? '✓ In Watchlist' : '+ Add to Watchlist'}
            </button>
          </div>
        </div>
      </div>

      <div className="detail-body">
        {show.stars?.length > 0 && (
          <div className="detail-credits">
            <h3>Stars</h3>
            <div className="credit-list">
              {show.stars.map(s => (
                <span key={s.id} className="credit-name">{s.displayName}</span>
              ))}
            </div>
          </div>
        )}
        {show.directors?.length > 0 && (
          <div className="detail-credits">
            <h3>Directors</h3>
            <div className="credit-list">
              {show.directors.map(d => (
                <span key={d.id} className="credit-name">{d.displayName}</span>
              ))}
            </div>
          </div>
        )}
        {show.originCountries?.length > 0 && (
          <div className="detail-credits">
            <h3>Country</h3>
            <div className="credit-list">
              {show.originCountries.map(c => (
                <span key={c.code} className="credit-name">{c.name}</span>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
