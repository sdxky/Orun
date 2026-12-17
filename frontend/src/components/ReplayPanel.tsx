import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
type Replay = {
  enabled: boolean
  run_id: number
  state: 'idle' | 'playing' | 'finished'
  position: number
  duration: number
  people_count: number
}

export function ReplayPanel() {
  const navigate = useNavigate()
  const video = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<Replay | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let alive = true
    let timeout: ReturnType<typeof setTimeout>
    async function poll() {
      try {
        const response = await fetch(API + '/api/replay', { cache: 'no-store' })
        if (!response.ok) throw new Error('Replay unavailable')
        const data = await response.json() as Replay
        if (alive) setState(data)
      } catch {
        if (alive) setError('Нет связи с сервером')
      } finally {
        if (alive) timeout = setTimeout(poll, 500)
      }
    }
    void poll()
    return () => { alive = false; clearTimeout(timeout) }
  }, [])

  useEffect(() => {
    const player = video.current
    if (!player || !state?.enabled || player.readyState === 0) return
    if (Math.abs(player.currentTime - state.position) > 0.8)
      player.currentTime = state.position
    if (state.state === 'playing') {
      void player.play().catch(() => setError('Нажмите на видео для воспроизведения'))
    } else {
      player.pause()
    }
  }, [state])

  async function start() {
    setBusy(true)
    setError('')
    try {
      const response = await fetch(API + '/api/replay/start', { method: 'POST' })
      if (!response.ok) throw new Error('Start failed')
      const data = await response.json() as Replay
      setState(data)
      if (video.current) {
        video.current.currentTime = data.position
        void video.current.play().catch(() => setError('Нажмите на видео для воспроизведения'))
      }
      navigate('/bus/1')
    } catch {
      setError('Не удалось запустить запись')
    } finally { setBusy(false) }
  }


  async function stop() {
    setBusy(true)
    setError('')
    try {
      const response = await fetch(
        API + '/api/demo/buses/1',
        { method: 'DELETE' }
      )

      if (!response.ok) throw new Error('Stop failed')

      video.current?.pause()

      const result = await fetch(API + '/api/replay')
      setState(await result.json())

    } catch {
      setError('Не удалось вернуть симуляцию')
    } finally {
      setBusy(false)
    }
  }

  if (!state?.enabled) return null
  return (
    <section className="replay-panel">
      <h2>YOLO · автобус №12</h2>
      <p>Запись YOLO · начальная загрузка 65 пассажиров (симуляция)</p>
      <video
        ref={video}
        src={API + '/api/replay/video'}
        muted playsInline preload="auto"
        onClick={() => {
          if (state.state === 'playing') void video.current?.play().catch(() => undefined)
        }}
        aria-label="Обработанная запись посадки пассажиров"
      />
      <div className="replay-stats">
        <span>Пассажиров <strong>{state.people_count}</strong></span>
        <span>Загрузка <strong>{Math.round(state.people_count / 70 * 100)}%</strong></span>
      </div>
      <button className="button demo-panel__release" type="button" onClick={start}
        disabled={busy || state.state === 'playing'}>
        {state.state === 'playing' ? 'Демонстрация идёт' : state.state === 'finished' ? 'Повторить запись' : 'Запустить демонстрацию'}
      </button>
      <button
        className="button demo-panel__release"
        type="button"
        onClick={stop}
        disabled={busy || state.state === 'idle'}
      >
        Вернуть симуляцию
      </button>
      {error && <p role="status">{error}</p>}
    </section>
  )
}
