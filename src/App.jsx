import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { useApp } from './context/AppContext'
import Navbar from './components/Navbar'
import Toast from './components/Toast'
import ProtectedRoute from './components/ProtectedRoute'
import AuthScreen from './screens/AuthScreen'
import HomeScreen from './screens/HomeScreen'
import SearchScreen from './screens/SearchScreen'
import ProfileScreen from './screens/ProfileScreen'
import ShowDetailScreen from './screens/ShowDetailScreen'
import './index.css'

export default function App() {
  const { state } = useApp()
  const location = useLocation()

  const onAuthPage = location.pathname === '/auth'

  return (
    <div className={`app ${state.isOnline ? '' : 'offline'}`}>
      {!onAuthPage && <Navbar />}
      <Toast />

      <main className={onAuthPage ? 'main-content no-nav' : 'main-content'}>
        {/* key={location.pathname} forces remount on route change = triggers fade-in animation */}
        <div className="page-transition" key={location.pathname}>
          <Routes location={location}>
            <Route path="/auth" element={
              state.user && !state.authLoading
                ? <Navigate to="/home" replace />
                : <AuthScreen />
            } />
            <Route path="/home" element={
              <ProtectedRoute><HomeScreen /></ProtectedRoute>
            } />
            <Route path="/search" element={
              <ProtectedRoute><SearchScreen /></ProtectedRoute>
            } />
            <Route path="/profile" element={
              <ProtectedRoute><ProfileScreen /></ProtectedRoute>
            } />
            <Route path="/show/:id" element={
              <ProtectedRoute><ShowDetailScreen /></ProtectedRoute>
            } />
            <Route path="*" element={<Navigate to={state.user ? '/home' : '/auth'} replace />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}
