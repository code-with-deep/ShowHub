import { Navigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'

// redirects to /auth if user not logged in
export default function ProtectedRoute({ children }) {
  const { state } = useApp()

  if (state.authLoading) {
    return (
      <div className="loading-screen">
        <div className="spinner" />
      </div>
    )
  }

  if (!state.user) {
    return <Navigate to="/auth" replace />
  }

  return children
}
