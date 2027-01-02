import { round, move, botMove, deckById } from './game'
import { demo, lifetime } from './model'
import type { Profile, Room, Snapshot, Request, Info, Player } from './model'

export interface Repository {
  read(code: string): Promise<Room | null>
  save(room: Room, prior: number): Promise<boolean>
}
export function profile(p: Profile): Profile {
  if (
    typeof p?.name !== 'string' ||
    !p.name.trim() ||
    p.name.length > 14 ||
    !Number.isInteger(p.face) ||
    p.face < 0 ||
    p.face > 5
  )
    throw Error('Перевір нік і аватар')
  return { name: p.name.trim(), face: p.face }
}
function bot(r: Room) {
  const name = ['Софія', 'Макс', 'Даня', 'Кіра', 'Лев', 'Остап', 'Іра'].find(
    (n) => !r.players.some((p) => p.name === n),
  )!
  const face = [1, 2, 3, 4, 5, 0].find((f) => !r.players.some((p) => p.face === f)) ?? 0
  return { name, face, key: 'bot-' + name, bot: true }
}
export function info(r: Room): Info {
  return {
    capacity: r.capacity,
    names: r.players.map((p) => p.name),
    faces: r.players.map((p) => p.face),
    reason: r.match
      ? 'Гра вже триває. Спробуй після партії.'
      : r.players.length >= r.capacity
        ? 'У кімнаті немає вільних місць.'
        : '',
  }
}
export function view(r: Room, key: string): Snapshot {
  const me = r.players.findIndex((p) => p.key === key && !p.bot)
  if (me < 0) throw Error('Твоє місце вже недоступне.')
  const { code, capacity, version, deal, practice, deckId, match: m, last } = r
  const players = r.players.map(({ name, face, bot }): Player => ({ name, face, bot }))
  return {
    code,
    capacity,
    version,
    deal,
    practice,
    deckId,
    players,
    me,
    host: r.players.findIndex((p) => p.key === r.owner),
    table: m
      ? {
          deckId,
          hand: m.hands[me],
          counts: m.hands.map((h) => h.length),
          remaining: m.deck.length,
          pile: m.pile.slice(-3),
          color: m.color,
          turn: m.turn,
          dir: m.dir,
          winner: m.winner,
        }
      : null,
    last: last ? { ...last, drawn: last.drawn.map((c) => (last.recipient === me ? c : null)) } : null,
  }
}
export type Command = Request | { type: 'auto'; code: string; version: number }
export async function find(repo: Repository, code: string) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) throw Error('Введи шість цифр коду')
  const r = await repo.read(code)
  if (!r || r.until <= Date.now()) throw Error('Кімнату не знайдено. Перевір код.')
  return r
}
export async function execute(repo: Repository, key: string, q: Command): Promise<Room> {
  if (q.type === 'create') {
    const { capacity, deckId, practice = false } = q
    deckById(deckId)
    if (
      !Number.isInteger(capacity) ||
      capacity < (practice ? 3 : 2) ||
      capacity > 6 ||
      typeof practice !== 'boolean'
    )
      throw Error('Перевір кількість місць')
    for (let i = 0; i < 10; i++) {
      const code = String(100000 + Math.floor(Math.random() * 900000))
      if (code === demo) continue
      const r: Room = {
        code,
        capacity,
        deckId,
        version: 1,
        deal: 0,
        practice,
        owner: key,
        match: null,
        last: null,
        until: Date.now() + lifetime,
        players: [{ ...profile(q.profile), key, bot: false }],
      }
      if (practice) {
        r.players.unshift(bot(r))
        r.players.push(bot(r))
      }
      if (await repo.save(r, 0)) return r
    }
    throw Error('Не вдалося створити кімнату')
  }
  const r = await find(repo, q.code)
  const i = r.players.findIndex((p) => p.key === key && !p.bot)
  if (q.type === 'auto' || q.type === 'move') {
    const m = r.match
    if (!m || m.winner !== null || q.version !== r.version) throw Error('Хід уже змінився')
    const auto = q.type === 'auto'
    if (auto ? !r.players[m.turn].bot : i !== m.turn) throw Error('Зараз хід іншого гравця')
    if (!auto && (!Array.isArray(q.ids) || q.ids.length > m.hands[m.turn].length))
      throw Error('Неможливий хід')
    const cards = auto ? botMove(m) : q.ids.map((id) => m.hands[m.turn].find((c) => c.id === id)!)
    const color = auto ? m.hands[m.turn].find((c) => c.suit)?.suit || deckById(r.deckId).suits[0] : q.color
    r.last = move(m, cards, color)
  } else {
    r.last = null
    if (q.type === 'join') {
      if (i >= 0) throw Error('Ти вже в кімнаті')
      const reason = info(r).reason
      if (reason) throw Error(reason)
      const p = profile(q.profile)
      if (r.players.some((a) => a.name.toLowerCase() === p.name.toLowerCase()))
        throw Error('Цей нік зайнято. Обери інший.')
      r.players.push({ ...p, key, bot: false })
    } else {
      if (i < 0) throw Error('Твоє місце вже недоступне.')
      if (q.type === 'resume') return r
      if (q.type === 'leave') {
        if (r.match) {
          const face = r.players[i].face
          r.players[i] = { ...bot(r), face }
        } else r.players.splice(i, 1)
        if (r.owner === key) r.owner = r.players.find((p) => !p.bot)?.key || ''
      } else {
        if (r.owner !== key) throw Error('Це може зробити лише ведучий.')
        if (q.type === 'back') r.match = null
        else if (r.match) throw Error('Гра вже триває.')
        else if (q.type === 'start') {
          if (r.players.length < 2) throw Error('Додай ще одного гравця.')
          r.deal = r.version + 1
          r.match = round('shuffle', r.players.length, r.deckId)
        } else if (q.type === 'bot' && r.players.length < r.capacity) r.players.push(bot(r))
        else if (q.type === 'remove' && Number.isInteger(q.seat) && r.players[q.seat]?.bot)
          r.players.splice(q.seat, 1)
        else throw Error('Недоступна дія')
      }
    }
  }
  r.until = r.owner ? Date.now() + lifetime : 0
  r.version++
  if (!(await repo.save(r, r.version - 1))) throw Error('Кімната змінилася. Спробуй ще раз.')
  return r
}
export function botDelay(r: Room) {
  const m = r.match
  if (!m || !r.owner || m.winner !== null || !r.players[m.turn].bot) return 0
  const ev = r.last
  const time = (n: number) => (n ? 330 + (n - 1) * 105 : 0)
  return 1350 + (r.version === r.deal ? 3900 : ev ? time(ev.cards.length) + time(ev.drawn.length) : 0)
}
