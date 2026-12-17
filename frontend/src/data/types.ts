// Frontend shapes; src/data/api.ts converts the backend responses into them.

/** camera: counted by YOLO in the cabin. estimate: no camera reading, the backend simulation. */
export type Source = 'camera' | 'estimate'

export interface Bus {
  id: string
  route: string
  plate: string
  lat: number
  lon: number
  source: Source
  /** Exact count from the camera; null for estimates. */
  count: number | null
  /** Estimated range [min, max] when there is no camera. */
  range: [number, number] | null
  /** When the count was measured, ms since epoch. */
  ts: number
  /** Passengers set by hand from the demo panel. */
  manual: boolean
  recorded?: boolean
}

export interface Alternative {
  busId: string
  /** Minutes until it reaches the stop, at least 1. */
  etaMin: number
}
