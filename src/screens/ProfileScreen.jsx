import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { signOut } from '../services/authService'
import { removeFromWatchlist, getUserProfile } from '../services/userService'
import { resizeImg } from '../utils/helpers'

export default function ProfileScreen() {
  const { state, dispatch } = useApp()
  const nav = useNavigate()
  const { user, profile } = state

  async function handleSignOut() {
    await signOut()
    nav('/auth')
  }

  function removeFromWatchlistItem(id) {
    removeFromWatchlist(user.uid, id).then(() => {
      getUserProfile(user.uid).then(p => dispatch({ type: 'SET_PROFILE', payload: p }))
    })
  }

  const watchlist = profile?.watchlist || []
  const history = profile?.history || []

  return (
    <div className="profile-screen">
      {/* user info */}
      <div className="profile-header">
        <div className="profile-avatar">
          {user?.photoURL
            ? <img src={user.photoURL} alt="avatar" />
            : <span>{(user?.displayName || user?.email || 'U')[0].toUpperCase()}</span>
          }
        </div>
        <div className="profile-info">
          <h2>{user?.displayName || 'Anonymous'}</h2>
          <p className="profile-email">{user?.email}</p>
          <div className="profile-stats">
            <span>{watchlist.length} in watchlist</span>
            <span>·</span>
            <span>{history.length} watched</span>
          </div>
        </div>
        <button id="btn-signout" className="btn-danger" onClick={handleSignOut}>
          Sign Out
        </button>
      </div>

      {/* watchlist */}
      <section className="profile-section">
        <h3 className="section-heading">My Watchlist</h3>
        {watchlist.length > 0 ? (
          <div className="profile-list">
            {watchlist.map(item => (
              <div key={item.id} className="profile-list-item">
                {item.image && (
                  <img
                    src={resizeImg(item.image, 80)}
                    alt={item.title}
                    className="list-item-thumb"
                  />
                )}
                <div className="list-item-info">
                  <span
                    className="list-item-title"
                    onClick={() => nav(`/show/${item.id}`)}
                  >
                    {item.title}
                  </span>
                  <span className="list-item-type">{item.type}</span>
                </div>
                <button
                  className="btn-remove"
                  onClick={() => removeFromWatchlistItem(item.id)}
                  title="Remove"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="profile-empty">Nothing saved yet — browse the home screen and add to your watchlist.</p>
        )}
      </section>

      {/* watch history */}
      <section className="profile-section">
        <h3 className="section-heading">Watch History</h3>
        {history.length > 0 ? (
          <div className="profile-list">
            {history.map(item => (
              <div key={item.id + item.watchedAt} className="profile-list-item">
                {item.image && (
                  <img
                    src={resizeImg(item.image, 80)}
                    alt={item.title}
                    className="list-item-thumb"
                  />
                )}
                <div className="list-item-info">
                  <span
                    className="list-item-title"
                    onClick={() => nav(`/show/${item.id}`)}
                  >
                    {item.title}
                  </span>
                  <span className="list-item-date">
                    {new Date(item.watchedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="profile-empty">Your watch history will appear here.</p>
        )}
      </section>
    </div>
  )
}
