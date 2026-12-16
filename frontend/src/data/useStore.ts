import { createContext, useContext } from 'react'
import type { Bus } from './types'

export interface Store {
  byId: Record<string, Bus>
  mapBuses: Bus[]
  /** ORUN layer: pins colored by occupancy (on) or plain (off). */
  orunOn: boolean
  setOrunOn: (on: boolean) => void
  /** First-launch explainer (screen 9) was dismissed. */
  onboarded: boolean
  finishOnboarding: () => void
}

export const StoreContext = createContext<Store | null>(null)

export function useStore(): Store {
  const store = useContext(StoreContext)
  if (!store) throw new Error('useStore must be used inside <StoreProvider>')
  return store
}
