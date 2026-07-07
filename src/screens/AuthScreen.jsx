import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signUp, signIn } from '../services/authService'

export default function AuthScreen() {
  const [mode, setMode] = useState('signin') // 'signin' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [err, setErr] = useState(null)
  const [loading, setLoading] = useState(false)
  const nav = useNavigate()

  async function handleSubmit(e) {
    e.preventDefault()
    setErr(null)
    setLoading(true)

    try {
      if (mode === 'signup') {
        if (!name.trim()) { setErr('Name is required'); setLoading(false); return }
        await signUp(email, password, name.trim())
      } else {
        await signIn(email, password)
      }
      nav('/home')
    } catch (ex) {
      // firebase error codes are a bit ugly, clean them up
      const msg = ex.code?.includes('user-not-found') ? 'No account found with that email'
        : ex.code?.includes('wrong-password') ? 'Incorrect password'
        : ex.code?.includes('email-already') ? 'Email already in use'
        : ex.code?.includes('weak-password') ? 'Password must be 6+ characters'
        : ex.message || 'Something went wrong'
      setErr(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-bg" />

      <div className="auth-card">
        <div className="auth-logo">
          <span className="auth-logo-icon">🎬</span>
          <h1>{import.meta.env.VITE_APP_NAME}</h1>
          <p>Your short-form media universe</p>
        </div>

        <div className="auth-tabs">
          <button
            id="tab-signin"
            className={`auth-tab ${mode === 'signin' ? 'active' : ''}`}
            onClick={() => { setMode('signin'); setErr(null) }}
          >Sign In</button>
          <button
            id="tab-signup"
            className={`auth-tab ${mode === 'signup' ? 'active' : ''}`}
            onClick={() => { setMode('signup'); setErr(null) }}
          >Sign Up</button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {mode === 'signup' && (
            <div className="form-field">
              <label htmlFor="auth-name">Display name</label>
              <input
                id="auth-name"
                type="text"
                placeholder="Your name"
                value={name}
                onChange={e => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>
          )}

          <div className="form-field">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </div>

          <div className="form-field">
            <label htmlFor="auth-password">Password</label>
            <input
              id="auth-password"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            />
          </div>

          {err && <p className="auth-error" role="alert">{err}</p>}

          <button id="auth-submit" className="btn-primary" type="submit" disabled={loading}>
            {loading ? 'Please wait...' : mode === 'signup' ? 'Create Account' : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  )
}
