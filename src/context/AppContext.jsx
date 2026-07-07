import { createContext, useContext, useEffect, useReducer, useRef } from 'react'
import { watchAuthState } from '../services/authService'
import { getUserProfile, initUserProfile } from '../services/userService'
import { getAllCachedTitles } from '../services/db'
import { startBackgroundSync } from '../services/api'
import { buildIndex } from '../utils/searchIndex'

const AppCtx = createContext(null)

const init = {
  user: null,
  profile: null,
  authLoading: true,
  titles: [],
  syncProgress: 0,
  syncDone: false,
  isOnline: navigator.onLine,
  toast: null,
}

function reducer(state, action) {
  switch (action.type) {
    case 'SET_USER': return { ...state, user: action.payload, authLoading: false }
    case 'SET_PROFILE': return { ...state, profile: action.payload }
    case 'SET_TITLES': return { ...state, titles: action.payload }
    case 'SYNC_PROGRESS': return { ...state, syncProgress: action.count, syncDone: action.done }
    case 'SET_ONLINE': return { ...state, isOnline: action.payload }
    case 'SET_TOAST': return { ...state, toast: action.payload }
    case 'AUTH_LOADED': return { ...state, authLoading: false }
    default: return state
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, init)
  const stopSyncRef = useRef(null)

  // watch auth state
  useEffect(() => {
    const unsub = watchAuthState(async (user) => {
      if (user) {
        dispatch({ type: 'SET_USER', payload: user })
        let profile = await getUserProfile(user.uid)
        if (!profile) {
          await initUserProfile(user.uid, { email: user.email, displayName: user.displayName })
          profile = await getUserProfile(user.uid)
        }
        dispatch({ type: 'SET_PROFILE', payload: profile })
      } else {
        dispatch({ type: 'SET_USER', payload: null })
        dispatch({ type: 'AUTH_LOADED' })
      }
    })
    return unsub
  }, [])

  // load cached titles + start background sync
  useEffect(() => {
    async function initSync() {
      // clear stale cache if the cache version changed
      const CACHE_VER = import.meta.env.VITE_CACHE_VERSION || 'v1'
      const { getMeta, saveMeta, clearCache } = await import('../services/db')

      const savedVer = await getMeta('cacheVersion')
      if (savedVer && savedVer !== CACHE_VER) {
        await clearCache()
      }
      await saveMeta('cacheVersion', CACHE_VER)

      const cached = await getAllCachedTitles()
      if (cached.length) {
        dispatch({ type: 'SET_TITLES', payload: cached })
        buildIndex(cached)
        dispatch({ type: 'SYNC_PROGRESS', count: cached.length, done: false })
      }

      stopSyncRef.current = startBackgroundSync(({ done, count }) => {
        dispatch({ type: 'SYNC_PROGRESS', count, done })
        // refresh titles list as new batches come in
        getAllCachedTitles().then(all => {
          if (all.length > 0) {
            dispatch({ type: 'SET_TITLES', payload: all })
            buildIndex(all)
          }
        })
      })
    }

    initSync()
    return () => stopSyncRef.current?.()
  }, [])


  // online/offline detection
  useEffect(() => {
    const goOnline = () => {
      dispatch({ type: 'SET_ONLINE', payload: true })
      dispatch({ type: 'SET_TOAST', payload: { msg: 'Back online — refreshing content', type: 'success' } })
      setTimeout(() => dispatch({ type: 'SET_TOAST', payload: null }), 4000)

      // re-sync when back online
      stopSyncRef.current?.()
      stopSyncRef.current = startBackgroundSync(({ done, count }) => {
        dispatch({ type: 'SYNC_PROGRESS', count, done })
      })
    }

    const goOffline = () => {
      dispatch({ type: 'SET_ONLINE', payload: false })
      dispatch({ type: 'SET_TOAST', payload: { msg: 'You\'re offline — showing cached content', type: 'warn' } })
    }

    window.addEventListener('online', goOnline)
    window.addEventListener('offline', goOffline)
    return () => {
      window.removeEventListener('online', goOnline)
      window.removeEventListener('offline', goOffline)
    }
  }, [])

  return <AppCtx.Provider value={{ state, dispatch }}>{children}</AppCtx.Provider>
}

export function useApp() {
  return useContext(AppCtx)
}
