import { useSyncExternalStore } from 'react'

export interface Toast {
  id: number
  icon: string
  title: string
  body?: string
}

let toasts: Toast[] = []
let seq = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function showToast(t: Omit<Toast, 'id'>, ms = 3200) {
  const toast = { ...t, id: ++seq }
  toasts = [...toasts, toast]
  emit()
  window.setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== toast.id)
    emit()
  }, ms)
}

export function Toasts() {
  const list = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => toasts,
  )
  return (
    <div className="toasts" aria-live="polite">
      {list.map((t) => (
        <div key={t.id} className="toast">
          <span className="toast-icon">{t.icon}</span>
          <div>
            <div className="toast-title">{t.title}</div>
            {t.body && <div className="toast-body">{t.body}</div>}
          </div>
        </div>
      ))}
    </div>
  )
}
