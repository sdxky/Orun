import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { MAP_BUS_IDS, makeBuses } from './mock'
import { StoreContext, type Store } from './useStore'

const ONBOARDED_KEY = 'orun:onboarded'

function readOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === '1'
  } catch {
    return false
  }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [buses] = useState(() => makeBuses())
  const [orunOn, setOrunOn] = useState(true)
  const [onboarded, setOnboarded] = useState(readOnboarded)

  const finishOnboarding = useCallback(() => {
    setOnboarded(true)
    try {
      localStorage.setItem(ONBOARDED_KEY, '1')
    } catch {
      // Private mode: show the explainer again next time, nothing else breaks.
    }
  }, [])

  const value = useMemo<Store>(() => {
    const byId = Object.fromEntries(buses.map((b) => [b.id, b]))
    return {
      byId,
      mapBuses: MAP_BUS_IDS.map((id) => byId[id]),
      orunOn,
      setOrunOn,
      onboarded,
      finishOnboarding,
    }
  }, [buses, orunOn, onboarded, finishOnboarding])

  return <StoreContext value={value}>{children}</StoreContext>
}
