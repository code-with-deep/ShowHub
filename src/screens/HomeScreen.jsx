import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import ShowRow from '../components/ShowRow'
import { getDailyFeatured, formatRuntime, truncate, resizeImg } from '../utils/helpers'

function groupByGenre(titles) {
  const map = {}
  for (const t of titles) {
    for (const g of (t.genres || [])) {
      if (!map[g]) map[g] = []
      if (map[g].length < 30) map[g].push(t)
    }
  }
  return map
}

function HeroSkeleton() {
  return (
    <div className="hero hero-skeleton">
      <div className="hero-skeleton-content">
        <div className="sk-line sk-badge" />
        <div className="sk-line sk-title" />
        <div className="sk-line sk-meta" />
        <div className="sk-line sk-plot" />
        <div className="sk-line sk-plot w60" />
        <div className="sk-actions">
          <div className="sk-btn" />
          <div className="sk-btn sk-btn-sm" />
        </div>
      </div>
      <p className="loading-hint">Fetching content...</p>
    </div>
  )
}

export default function HomeScreen() {
  const { state } = useApp()
  const nav = useNavigate()

  const featured = useMemo(() => getDailyFeatured(state.titles), [state.titles])
  const genreGroups = useMemo(() => groupByGenre(state.titles), [state.titles])

  const heroImg = resizeImg(featured?.primaryImage?.url, 1280)
  const rating = featured?.rating?.aggregateRating

  return (
    <div className="home-screen">

      {/* hero */}
      {featured ? (
        <section
          className="hero"
          style={heroImg ? { backgroundImage: `url(${heroImg})` } : {}}
        >
          <div className="hero-gradient" />
          <div className="hero-content">
            <span className="hero-badge">Today's Top Show</span>
            <h1 className="hero-title">{featured.primaryTitle}</h1>
            <div className="hero-meta">
              {featured.startYear && <span>{featured.startYear}</span>}
              {featured.runtimeSeconds && <span>{formatRuntime(featured.runtimeSeconds)}</span>}
              {rating && <span>⭐ {rating.toFixed(1)}</span>}
              {featured.genres?.slice(0, 3).map(g => <span key={g}>{g}</span>)}
            </div>
            <p className="hero-plot">{truncate(featured.plot, 180)}</p>
            <div className="hero-actions">
              <button
                id="hero-play"
                className="btn-primary btn-lg"
                onClick={() => nav(`/show/${featured.id}`)}
              >
                ▶ View Details
              </button>
              <button
                id="hero-more"
                className="btn-secondary btn-lg"
                onClick={() => nav(`/show/${featured.id}`)}
              >
                More Info
              </button>
            </div>
          </div>
        </section>
      ) : (
        <HeroSkeleton />
      )}

      {/* loading progress */}
      {!state.syncDone && (
        <div className="sync-bar">
          <div
            className="sync-fill"
            style={{ width: state.syncProgress > 0 ? `${Math.min((state.syncProgress / 200) * 100, 95)}%` : '5%' }}
          />
          <span className="sync-label">
            {state.syncProgress > 0
              ? `Loaded ${state.syncProgress} titles...`
              : 'Connecting to library...'}
          </span>
        </div>
      )}

      {/* rows */}
      <div className="rows-container">
        {state.titles.length > 0 ? (
          <>
            <ShowRow title="Popular Now" shows={state.titles.slice(0, 30)} />
            <ShowRow title="All Titles" shows={state.titles.slice(0, 50)} />
            {Object.entries(genreGroups).map(([genre, shows]) => (
              <ShowRow key={genre} title={genre} shows={shows} />
            ))}
          </>
        ) : (
          // visible skeleton rows while loading
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="row-placeholder">
              <div className="row-placeholder-title" />
              <div className="row-placeholder-cards">
                {Array.from({ length: 8 }).map((_, j) => (
                  <div key={j} className="card-skeleton" />
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
