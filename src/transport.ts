import type { Info, Message, Request, Reply, Snapshot } from '../shared/model'

export type Events = {
  snapshot: (s: Snapshot) => void
  message: (m: Message) => void
  online: (connected: boolean) => void
}
export type Transport = {
  request: (q: Request) => Promise<Snapshot | null>
  peek: (code: string) => Promise<Info>
  chat: (index: number) => Promise<void>
}
export const offline = import.meta.env.MODE === 'static'
const reload =
  (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming)?.type === 'reload'
const random = () =>
  [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, '0')).join('')
export let key = random()
export let previous = ''
try {
  if (reload) {
    key = sessionStorage.getItem('vzhukh.key') || key
    previous = sessionStorage.getItem('vzhukh.code') || ''
  }
  sessionStorage.setItem('vzhukh.key', key)
  if (!reload) sessionStorage.removeItem('vzhukh.code')
} catch {}
export function remember(code: string) {
  try {
    sessionStorage.setItem('vzhukh.code', code)
  } catch {}
}
export async function connect(events: Events): Promise<Transport> {
  if (offline) return (await import('./offline')).local(key, events)
  const { io } = await import('socket.io-client')
  const socket = io({ auth: { key } })
  socket.on('snapshot', events.snapshot)
  socket.on('message', events.message)
  socket.on('disconnect', () => events.online(false))
  socket.on('connect_error', () => events.online(false))
  socket.on('connect', () => events.online(true))
  function call<T>(kind: string, data: unknown): Promise<T> {
    return new Promise((resolve, reject) => {
      const send = () =>
        socket.timeout(6000).emit(kind, data, (err: Error | null, r: Reply<T>) => {
          if (err) reject(Error('Сервер не відповідає'))
          else if ('error' in r) reject(Error(r.error))
          else resolve(r.value)
        })
      if (socket.connected) return send()
      const timer = setTimeout(() => {
        socket.off('connect', ready)
        reject(Error('Немає зв’язку із сервером'))
      }, 5500)
      function ready() {
        clearTimeout(timer)
        send()
      }
      socket.once('connect', ready)
    })
  }
  return {
    request: (q) => call('action', q),
    peek: (code) => call('peek', code),
    chat: (index) => call('chat', index),
  }
}
