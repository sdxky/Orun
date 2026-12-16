import { SEATS, levelOf, type Level } from '../data/levels'
import type { Bus } from '../data/types'
import { plural } from './plural'

/** Count used for the level: the camera count, or the middle of the estimated range. */
export function busCount(bus: Bus): number {
  if (bus.count !== null) return bus.count
  if (bus.range) return Math.round((bus.range[0] + bus.range[1]) / 2)
  return 0
}

export function busLevel(bus: Bus): Level {
  return levelOf(busCount(bus))
}

const passengers = (n: number) => plural(n, ['пассажир', 'пассажира', 'пассажиров'])

/** Seat situation: «6 сидячих мест», «сидячих мест нет», «автобус заполнен». */
function seatsText(count: number): string {
  if (levelOf(count).id === 'full') return 'автобус заполнен'
  const free = SEATS - count
  if (free <= 0) return 'сидячих мест нет'
  return `${free} ${plural(free, ['сидячее место', 'сидячих места', 'сидячих мест'])}`
}

/** Popup line: «≈ 82 пассажира · сидячих мест нет». Estimates: «≈ 75–90 пассажиров · это оценка». */
export function loadDetails(bus: Bus): string {
  if (bus.count === null && bus.range) {
    return `≈ ${bus.range[0]}–${bus.range[1]} ${passengers(bus.range[1])} · это оценка`
  }
  const n = busCount(bus)
  return `≈ ${n} ${passengers(n)} · ${seatsText(n)}`
}

/** Short line for the alternatives list: «≈ 22 пасс. · есть сидячие». */
export function shortLoad(bus: Bus): string {
  const n = busCount(bus)
  return `≈ ${n} пасс. · ${n < SEATS ? 'есть сидячие' : busLevel(bus).label.toLowerCase()}`
}
