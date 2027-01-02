import { Server } from 'socket.io'
import type { Server as HttpServer } from 'node:http'
import { execute, find, info, view, botDelay, type Repository } from '../shared/rooms'
import { phrases, type Request, type Room, type Reply } from '../shared/model'

export function attach(http: HttpServer, repo: Repository) {
  const io = new Server(http, { maxHttpBufferSize: 8192, serveClient: false })
  const timers = new Map<string, NodeJS.Timeout>()
  function publish(r: Room) {
    for (const socket of io.sockets.sockets.values()) {
      if (socket.data.code !== r.code) continue
      if (r.players.some((p) => p.key === socket.data.key)) socket.emit('snapshot', view(r, socket.data.key))
      else socket.data.code = null
    }
    schedule(r)
  }
  function schedule(r: Room) {
    clearTimeout(timers.get(r.code))
    timers.delete(r.code)
    const delay = botDelay(r)
    if (delay)
      timers.set(
        r.code,
        setTimeout(async () => {
          timers.delete(r.code)
          try {
            publish(await execute(repo, '', { type: 'auto', code: r.code, version: r.version }))
          } catch {
            /* A newer move or room teardown superseded this timer. */
          }
        }, delay),
      )
  }
  io.on('connection', (socket) => {
    const key = socket.handshake.auth.key
    if (typeof key !== 'string' || !/^([a-f0-9]{48})$/.test(key)) return socket.disconnect()
    socket.data.key = key
    let lastChat = 0,
      start = Date.now(),
      count = 0
    function listen<T>(name: string, fn: (data: T) => Promise<unknown>) {
      socket.on(name, async (data: T, reply: (r: Reply<unknown>) => void) => {
        if (typeof reply !== 'function') return
        try {
          if (Date.now() - start > 10000) {
            start = Date.now()
            count = 0
          }
          if (++count > 50) throw Error('Забагато запитів. Зачекай кілька секунд.')
          reply({ value: await fn(data) })
        } catch (e) {
          reply({ error: e instanceof Error && !('code' in e) ? e.message : 'Дія недоступна' })
        }
      })
    }
    listen<string>('peek', async (code) => info(await find(repo, code)))
    listen<Request>('action', async (q) => {
      if (
        !q ||
        !['create', 'join', 'vote', 'resume', 'leave', 'start', 'back', 'bot', 'remove', 'move'].includes(q.type)
      )
        throw Error('Недоступна дія')
      const r = await execute(repo, key, q)
      socket.data.code = q.type === 'leave' ? null : r.code
      if (q.type !== 'resume') publish(r)
      else if (!timers.has(r.code)) schedule(r)
      return q.type === 'leave' ? null : view(r, key)
    })
    listen<number>('chat', async (index) => {
      if (!Number.isInteger(index) || !phrases[index] || Date.now() - lastChat < 750) return
      lastChat = Date.now()
      const r = await find(repo, socket.data.code)
      const seat = r.players.findIndex((p) => p.key === key)
      if (seat < 0 || !r.match) return
      for (const peer of io.sockets.sockets.values())
        if (peer.data.code === r.code && peer !== socket)
          peer.emit('message', { index, seat, deal: r.deal, code: r.code })
    })
  })
  return () => {
    for (const t of timers.values()) clearTimeout(t)
    return io.close()
  }
}
