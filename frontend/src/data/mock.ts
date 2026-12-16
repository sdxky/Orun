import type { Alternative, Bus } from './types'

// Demo data until the backend exists. Values follow Figma screens 1–7.

/** Map center: central Bishkek. */
export const CENTER: [number, number] = [42.8746, 74.6022]
export const ZOOM = 15

/**
 * Converts a point on the 440×956 phone screen (Figma px ÷ 3) to lat/lon at ZOOM,
 * so pins sit where they are in the design.
 */
function fromScreen(x: number, y: number): { lat: number; lon: number } {
  const degPerPxLon = 360 / (256 * 2 ** ZOOM)
  const degPerPxLat = degPerPxLon * Math.cos((CENTER[0] * Math.PI) / 180)
  return {
    lat: CENTER[0] - (y - 478) * degPerPxLat,
    lon: CENTER[1] + (x - 220) * degPerPxLon,
  }
}

const min = 60 * 1000

export function makeBuses(now = Date.now()): Bus[] {
  return [
    { id: '7', route: '7', plate: '01KG007AA', ...fromScreen(97, 259), source: 'camera', count: 15, range: null, ts: now - 1 * min },
    { id: '48', route: '48', plate: '01KG251AZ', ...fromScreen(253, 292), source: 'camera', count: 82, range: null, ts: now - 1 * min },
    { id: '12', route: '12', plate: '01KG666AG', ...fromScreen(322, 456), source: 'camera', count: 56, range: null, ts: now - 2 * min },
    { id: '103', route: '103', plate: '01KG104BB', ...fromScreen(169, 452), source: 'camera', count: 22, range: null, ts: now - 1 * min },
    { id: '38', route: '38', plate: '01KG338BC', ...fromScreen(83, 618), source: 'estimate', count: null, range: [75, 90], ts: now - 2 * min },
    { id: '5', route: '5', plate: '01KG228OG', ...fromScreen(392, 742), source: 'camera', count: 100, range: null, ts: now - 1 * min },
    // The next №48: not on the map yet, only offered as an alternative.
    { id: '48-next', route: '48', plate: '01KG482KK', ...fromScreen(253, 120), source: 'camera', count: 22, range: null, ts: now - 1 * min },
  ]
}

/** Buses shown as pins (the next №48 is still far away). */
export const MAP_BUS_IDS = ['7', '48', '12', '103', '38', '5']

/** Ranked alternatives per crowded bus (stands in for GET /alternatives). */
export const ALTERNATIVES: Record<string, Alternative[]> = {
  '48': [
    { busId: '48-next', etaMin: 7, rideMin: 25 },
    { busId: '103', etaMin: 4, extraMin: 3 },
    { busId: '12', etaMin: 2, extraMin: 6 },
  ],
  '5': [
    { busId: '103', etaMin: 5, extraMin: 4 },
    { busId: '7', etaMin: 8, extraMin: 7 },
  ],
}
