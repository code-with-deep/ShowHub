import { useApp } from '../context/AppContext'
import { NavLink, useNavigate } from 'react-router-dom'
import { signOut } from '../services/authService'

export default function Navbar() {
  const { state } = useApp()
  const nav = useNavigate()

  async function handleSignOut() {
    await signOut()
    nav('/auth')
  }

  return (
    <nav className="navbar">
      <div className="nav-brand" onClick={() => nav('/home')}>
        <span className="brand-icon">🎬</span>
        <span className="brand-name">{import.meta.env.VITE_APP_NAME}</span>
      </div>

      <div className="nav-links">
        <NavLink to="/home" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          Home
        </NavLink>
        <NavLink to="/search" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          Search
        </NavLink>
        <NavLink to="/profile" className={({ isActive }) => isActive ? 'nav-link active' : 'nav-link'}>
          Profile
        </NavLink>
      </div>

      <div className="nav-right">
        {!state.isOnline && (
          <span className="offline-badge">Offline</span>
        )}
        {state.user && (
          <div className="nav-user">
            <span className="nav-username">
              {state.user.displayName || state.user.email?.split('@')[0]}
            </span>
            <button className="btn-signout" onClick={handleSignOut}>Sign Out</button>
          </div>
        )}
      </div>
    </nav>
  )
}
