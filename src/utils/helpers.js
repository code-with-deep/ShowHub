export function formatRuntime(secs) {
  if (!secs) return null
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  if (h > 0) return `${h}h ${m}m`
  return `${m}m`
}

export function getRatingColor(rating) {
  if (rating >= 8) return '#4caf50'
  if (rating >= 6) return '#ff9800'
  return '#f44336'
}

// picks a daily featured show — deterministic based on date
// so every user sees the same "top show" on the same day
export function getDailyFeatured(titles) {
  if (!titles.length) return null
  const today = new Date()
  const seed = today.getFullYear() * 10000 + (today.getMonth() + 1) * 100 + today.getDate()
  return titles[seed % titles.length]
}

export function debounce(fn, delay) {
  let timer
  return (...args) => {
    clearTimeout(timer)
    timer = setTimeout(() => fn(...args), delay)
  }
}

export function truncate(str, len = 120) {
  if (!str || str.length <= len) return str
  return str.slice(0, len).trimEnd() + '...'
}

// imdb image URLs can be resized by tweaking the ._V1_ part
export function resizeImg(url, width = 300) {
  if (!url) return null
  return url.replace(/\._V1_.*\.jpg/, `._V1_SX${width}.jpg`)
}
