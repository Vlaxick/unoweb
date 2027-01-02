import { find, view, execute, info, botDelay, type Repository } from '../shared/rooms'
import type { Events, Transport } from './transport'
import type { Message, Room } from '../shared/model'

// Standalone static preview only. The Node build uses the Socket.IO server.
export function local(key: string, events: Events): Transport {
  const prefix = 'vzhukh.preview.'
  const repo: Repository = {
    async read(code) {
      return JSON.parse(localStorage.getItem(prefix + code) || 'null')
    },
    async save(r, prior) {
      const current = await this.read(r.code)
      if ((current && current.until > Date.now() ? current.version : 0) !== prior) return false
      if (r.owner) localStorage.setItem(prefix + r.code, JSON.stringify(r))
      else localStorage.removeItem(prefix + r.code)
      return true
    },
  }
  let code = '',
    timer: ReturnType<typeof setTimeout>
  const lock = <T>(name: string, job: () => Promise<T>) =>
    navigator.locks ? navigator.locks.request(prefix + name, job) : job()
  function publish(r: Room) {
    if (code !== r.code) return
    clearTimeout(timer)
    events.snapshot(view(r, key))
    const delay = botDelay(r)
    if (delay)
      timer = setTimeout(
        () =>
          lock(r.code, async () => {
            try {
              publish(await execute(repo, '', { type: 'auto', code: r.code, version: r.version }))
            } catch {
              /* Another tab advanced. */
            }
          }),
        delay,
      )
  }
  window.addEventListener('storage', (e) => {
    if (!code || !e.newValue) return
    if (e.key === prefix + code) publish(JSON.parse(e.newValue))
    if (e.key === prefix + 'chat.' + code) events.message(JSON.parse(e.newValue))
  })
  return {
    peek: async (code) => info(await find(repo, code)),
    request: (q) =>
      lock(q.type === 'create' ? 'create' : q.code, async () => {
        const r = await execute(repo, key, q)
        if (q.type === 'leave') {
          code = ''
          clearTimeout(timer)
          return null
        }
        code = r.code
        publish(r)
        return view(r, key)
      }),
    chat: async (index) => {
      const r = await find(repo, code)
      const msg: Message = { code, index, deal: r.deal, seat: view(r, key).me }
      localStorage.setItem(prefix + 'chat.' + code, JSON.stringify(msg))
      localStorage.removeItem(prefix + 'chat.' + code)
    },
  }
}
