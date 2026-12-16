import type { Bus } from '../data/types'

/** Older than this, a camera reading is shown as an estimate (Figma spec frame). */
const STALE_MS = 5 * 60 * 1000

export function isEstimate(bus: Bus, now = Date.now()): boolean {
  return bus.source !== 'camera' || now - bus.ts > STALE_MS
}

const pad = (n: number) => String(n).padStart(2, '0')

/** «14.12.2026 20:55», as in the bus popup. */
export function formatDateTime(ts: number): string {
  const d = new Date(ts)
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/** «2 мин назад», as in the estimate card. */
export function formatAgo(ts: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ts) / 1000))
  if (s < 60) return 'только что'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m} мин назад`
  return `${Math.floor(m / 60)} ч назад`
}
