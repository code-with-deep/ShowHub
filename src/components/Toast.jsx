import { useApp } from '../context/AppContext'

// Toast notification — shown for online/offline transitions
export default function Toast() {
  const { state } = useApp()
  if (!state.toast) return null

  return (
    <div className={`toast toast-${state.toast.type}`} role="status" aria-live="polite">
      <span className="toast-icon">
        {state.toast.type === 'success' ? '✅' : '⚠️'}
      </span>
      {state.toast.msg}
    </div>
  )
}
