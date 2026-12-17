import type { Alternative, Bus } from './types'

// Backend client (backend/main.py, backend/transport.py). In dev, Vite proxies /api
// and /live to the backend (vite.config.ts), so URLs stay relative and the app works
// from a phone on the same Wi-Fi. A deployed build sets VITE_API_URL to the backend.

const API_URL = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

/** WebSocket pushing the whole bus list every 2 s. */
export function liveUrl(): string {
  if (API_URL) return `${API_URL.replace(/^http/, 'ws')}/live`
  const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${location.host}/live`
}

/** A bus as GET /api/buses and WS /live return it (backend/simulator.py). */
export interface ApiBus {
  vehicle_id: number
  route_number: number
  plate: string
  latitude: number
  longitude: number
  people_count: number
  has_camera: boolean
  /** ISO time of the last camera reading. */
  camera_ts: string | null
  /** ISO time of the last update of any kind (rewritten every tick). */
  ts: string
  source: 'CAMERA' | 'SIMULATION'
  data_origin?: 'RECORDED_VIDEO'
  /** Set by the demo panel: the simulation leaves its passengers alone. */
  manual: boolean
}

/** Half-width of the range shown for an estimate («≈ 75–95 пассажиров»). */
const ESTIMATE_SPREAD = 10

export function toBus(api: ApiBus): Bus {
  const camera = api.source === 'CAMERA'
  const n = api.people_count
  return {
    id: String(api.vehicle_id),
    route: String(api.route_number),
    plate: api.plate,
    lat: api.latitude,
    lon: api.longitude,
    source: camera ? 'camera' : 'estimate',
    count: camera ? n : null,
    // Symmetric around the backend count, so its middle gives the backend's level.
    range: camera ? null : [Math.max(0, n - ESTIMATE_SPREAD), n + ESTIMATE_SPREAD],
    // `ts` changes every tick; for a camera the reading's own time decides staleness.
    ts: Date.parse(camera && api.camera_ts ? api.camera_ts : api.ts),
    manual: api.manual,
    recorded: api.data_origin === 'RECORDED_VIDEO',
  }
}

/** One option of GET /api/buses/{id}/alternatives. */
interface ApiAlternative {
  vehicle_id: number
  estimated_eta_seconds: number
}

/** Less crowded buses for someone waiting where `busId` is now, best first. */
export async function fetchAlternatives(busId: string, signal: AbortSignal): Promise<Alternative[]> {
  const res = await fetch(`${API_URL}/api/buses/${encodeURIComponent(busId)}/alternatives`, { signal })
  if (!res.ok) throw new Error(`alternatives: HTTP ${res.status}`)
  const items = (await res.json()) as ApiAlternative[]
  return items.map((a) => ({
    busId: String(a.vehicle_id),
    etaMin: Math.max(1, Math.ceil(a.estimated_eta_seconds / 60)),
  }))
}

// Demo panel next to the phone (backend/demo.py, on unless DEMO_CONTROLS=0).

export async function fetchDemoEnabled(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/api/demo`)
    return res.ok && ((await res.json()) as { enabled: boolean }).enabled
  } catch {
    return false
  }
}

async function demoRequest(busId: string, init: RequestInit): Promise<ApiBus> {
  const res = await fetch(`${API_URL}/api/demo/buses/${encodeURIComponent(busId)}`, init)
  if (!res.ok) throw new Error(`demo: HTTP ${res.status}`)
  return (await res.json()) as ApiBus
}

/** Fixes the bus's passenger count, as a camera reading, until released. */
export function setManual(busId: string, peopleCount: number): Promise<ApiBus> {
  return demoRequest(busId, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ people_count: peopleCount }),
  })
}

/** Hands the bus back to the simulation. */
export function releaseManual(busId: string): Promise<ApiBus> {
  return demoRequest(busId, { method: 'DELETE' })
}
