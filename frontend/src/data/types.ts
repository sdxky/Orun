// Shapes mirror the planned backend API (docs/architecture.md).

/** camera: counted by YOLO in the cabin. estimate: from card payments and passenger reports. */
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
}

export interface Alternative {
  busId: string
  etaMin: number
  /** Ride time for the same route, shown as «в пути 25 мин». */
  rideMin?: number
  /** Extra minutes compared with the crowded bus, shown as «+3 мин в пути». */
  extraMin?: number
}
