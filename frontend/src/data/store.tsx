import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { liveUrl, toBus, type ApiBus } from './api'
import type { Bus } from './types'
import { StoreContext, type ConnectionStatus, type Store } from './useStore'

const ONBOARDED_KEY = 'orun:onboarded'

/** Reconnect delay after the socket drops: 1 s, 2 s, 4 s… up to this. */
const MAX_RETRY_MS = 10_000

function readOnboarded(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === '1'
  } catch {
    return false
  }
}

/** Live bus list from WS /live: the backend sends all buses on connect and every 2 s. */
function useLiveBuses(): { buses: Bus[]; status: ConnectionStatus; applyBus: (bus: ApiBus) => void } {
  const [buses, setBuses] = useState<Bus[]>([])
  const [status, setStatus] = useState<ConnectionStatus>('connecting')

  useEffect(() => {
    let socket: WebSocket | null = null
    let retry: ReturnType<typeof setTimeout> | undefined
    let attempts = 0
    let stopped = false

    const connect = () => {
      socket = new WebSocket(liveUrl())
      socket.onmessage = (event) => {
        attempts = 0
        setBuses((JSON.parse(event.data as string) as ApiBus[]).map(toBus))
        setStatus('live')
      }
      // Fires after an error too, so this is the only reconnect path.
      socket.onclose = () => {
        if (stopped) return
        setStatus('offline')
        retry = setTimeout(connect, Math.min(1000 * 2 ** attempts++, MAX_RETRY_MS))
      }
    }

    connect()
    return () => {
      stopped = true
      clearTimeout(retry)
      socket?.close()
    }
  }, [])

  const applyBus = useCallback((api: ApiBus) => {
    const updated = toBus(api)
    setBuses((list) => list.map((b) => (b.id === updated.id ? updated : b)))
  }, [])

  return { buses, status, applyBus }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { buses, status, applyBus } = useLiveBuses()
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

  const value = useMemo<Store>(
    () => ({
      byId: Object.fromEntries(buses.map((b) => [b.id, b])),
      buses,
      status,
      applyBus,
      orunOn,
      setOrunOn,
      onboarded,
      finishOnboarding,
    }),
    [buses, status, applyBus, orunOn, onboarded, finishOnboarding],
  )

  return <StoreContext value={value}>{children}</StoreContext>
}
