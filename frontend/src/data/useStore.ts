import { createContext, useContext } from 'react'
import type { ApiBus } from './api'
import type { Bus } from './types'

/** WS /live: waiting for the first message, receiving, or dropped and retrying. */
export type ConnectionStatus = 'connecting' | 'live' | 'offline'

export interface Store {
  byId: Record<string, Bus>
  /** Every bus the backend reports, all shown as map pins. */
  buses: Bus[]
  status: ConnectionStatus
  /** Shows a bus the backend just returned without waiting for the next /live push. */
  applyBus: (bus: ApiBus) => void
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
