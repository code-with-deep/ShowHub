import { memo } from 'react'
import { useNavigate } from 'react-router-dom'
import { resizeImg, truncate } from '../utils/helpers'

// Using memo so the grid doesn't re-render every card on parent state change
const ShowCard = memo(function ShowCard({ show, onWatchlistToggle, inWatchlist }) {
  const nav = useNavigate()
  const img = resizeImg(show.primaryImage?.url, 300)
  const rating = show.rating?.aggregateRating

  function handleClick() {
    nav(`/show/${show.id}`)
  }

  function handleWatchlist(e) {
    e.stopPropagation()
    onWatchlistToggle?.(show)
  }

  return (
    <div className="show-card" onClick={handleClick} role="button" tabIndex={0}
      onKeyDown={e => e.key === 'Enter' && handleClick()}
    >
      <div className="card-img-wrap">
        {img
          ? <img src={img} alt={show.primaryTitle} loading="lazy" />
          : <div className="card-no-img"><span>No Image</span></div>
        }
        <div className="card-overlay">
          <p className="card-plot">{truncate(show.plot, 100)}</p>
          <div className="card-overlay-actions">
            <button
              className={`btn-watchlist ${inWatchlist ? 'active' : ''}`}
              onClick={handleWatchlist}
              title={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
            >
              {inWatchlist ? '✓ Saved' : '+ Watchlist'}
            </button>
          </div>
        </div>
      </div>
      <div className="card-info">
        <h3 className="card-title">{show.primaryTitle}</h3>
        <div className="card-meta">
          {show.startYear && <span className="card-year">{show.startYear}</span>}
          {rating && (
            <span className="card-rating">⭐ {rating.toFixed(1)}</span>
          )}
        </div>
        {show.genres?.length > 0 && (
          <div className="card-genres">
            {show.genres.slice(0, 2).map(g => (
              <span key={g} className="genre-tag">{g}</span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
})

export default ShowCard
