// Occupancy levels: the single source of truth for thresholds, labels and colors.
// Taken from the Figma spec frame «цвета»: 4 levels by passenger count for a bus
// with 28 seats and a standard capacity of 70.

export const SEATS = 28
export const CAPACITY = 70

export type LevelId = 'free' | 'standing' | 'heavy' | 'full'

export interface Level {
  id: LevelId
  /** Lowest passenger count of the level, inclusive. */
  min: number
  label: string
  /** Scale label under the load bar: «до 28», «29–70», «71–90», «90+». */
  range: string
  color: string
  bg: string
  /** Text color on top of `color` (pins, route badges). */
  onColor: string
}

export const LEVELS: Level[] = [
  {
    id: 'free',
    min: 0,
    label: 'Свободно',
    range: 'до 28',
    color: '#22C55E',
    bg: '#DCFCE7',
    onColor: '#FFFFFF',
  },
  {
    id: 'standing',
    min: 29,
    label: 'Только стоя',
    range: '29–70',
    color: '#FACC15',
    bg: '#FEF9C3',
    onColor: '#1E2A3A',
  },
  {
    id: 'heavy',
    min: 71,
    label: 'Сильно забит',
    range: '71–90',
    color: '#EF4444',
    bg: '#FFF1E6',
    onColor: '#FFFFFF',
  },
  {
    id: 'full',
    min: 91,
    label: 'Битком',
    range: '90+',
    color: '#501D1D',
    bg: '#FEE2E2',
    onColor: '#FFFFFF',
  },
]

export function levelOf(count: number): Level {
  let found = LEVELS[0]
  for (const level of LEVELS) if (count >= level.min) found = level
  return found
}

/** The «Найти свободнее» button is offered for these levels (spec frame rule). */
export function suggestsAlternatives(level: Level): boolean {
  return level.id === 'heavy' || level.id === 'full'
}

/** Neutral pin color when the ORUN layer is switched off. */
export const NEUTRAL = { color: '#3D8FE0', onColor: '#FFFFFF' }
