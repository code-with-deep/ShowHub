// Firestore helpers for watchlist and watch history
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  arrayUnion,
  arrayRemove,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from './firebase'

function userDoc(uid) {
  return doc(db, 'users', uid)
}

export async function getUserProfile(uid) {
  const snap = await getDoc(userDoc(uid))
  return snap.exists() ? snap.data() : null
}

export async function initUserProfile(uid, data) {
  await setDoc(userDoc(uid), {
    watchlist: [],
    history: [],
    createdAt: serverTimestamp(),
    ...data,
  })
}

export async function addToWatchlist(uid, show) {
  // store just the essentials to keep doc lean
  const entry = {
    id: show.id,
    title: show.primaryTitle,
    image: show.primaryImage?.url || null,
    type: show.type,
  }
  await updateDoc(userDoc(uid), { watchlist: arrayUnion(entry) })
}

export async function removeFromWatchlist(uid, showId) {
  const profile = await getUserProfile(uid)
  if (!profile) return
  const updated = profile.watchlist.filter(s => s.id !== showId)
  await updateDoc(userDoc(uid), { watchlist: updated })
}

export async function addToHistory(uid, show) {
  const entry = {
    id: show.id,
    title: show.primaryTitle,
    image: show.primaryImage?.url || null,
    watchedAt: new Date().toISOString(),
  }
  // keep history to last 50 items — remove dupes then unshift
  const profile = await getUserProfile(uid)
  let hist = profile?.history || []
  hist = hist.filter(h => h.id !== show.id)
  hist.unshift(entry)
  if (hist.length > 50) hist = hist.slice(0, 50)
  await updateDoc(userDoc(uid), { history: hist })
}
