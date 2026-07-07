import { useEffect, useRef, useState, useCallback } from 'react'

import ShowCard from './ShowCard'
import { useApp } from '../context/AppContext'
import { addToWatchlist, removeFromWatchlist, getUserProfile } from '../services/userService'

export default function ShowRow({ title, shows }) {
  const { state, dispatch } = useApp()
  const rowRef = useRef(null)
  const [visible, setVisible] = useState(false)
  const observerRef = useRef(null)

  useEffect(() => {
    observerRef.current = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true)
          // once visible, no need to keep watching
          observerRef.current?.disconnect()
        }
      },
      { rootMargin: '200px' } // start loading a bit before it hits the screen
    )

    if (rowRef.current) observerRef.current.observe(rowRef.current)

    return () => observerRef.current?.disconnect()
  }, [])

  const watchlistIds = new Set(state.profile?.watchlist?.map(w => w.id) || [])

  const handleWatchlist = useCallback(async (show) => {
    if (!state.user) return
    const inList = watchlistIds.has(show.id)
    if (inList) {
      await removeFromWatchlist(state.user.uid, show.id)
    } else {
      await addToWatchlist(state.user.uid, show)
    }
    const updated = await getUserProfile(state.user.uid)
    dispatch({ type: 'SET_PROFILE', payload: updated })
  }, [state.user, watchlistIds, dispatch])

  if (!shows?.length) return null

  return (
    <section className="show-row" ref={rowRef}>
      <h2 className="row-title">{title}</h2>
      <div className="row-scroll">
        {visible
          ? shows.map(s => (
              <ShowCard
                key={s.id}
                show={s}
                inWatchlist={watchlistIds.has(s.id)}
                onWatchlistToggle={handleWatchlist}
              />
            ))
          : <div className="row-skeleton" />
        }
      </div>
    </section>
  )
}
