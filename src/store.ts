import { create } from 'zustand'
import type { Card, Profile, Request, Scene, Snapshot, Message, Room, EventView } from '../shared/model'
import { round, move, defaultDeck, botMove, deckById, legal } from '../shared/game'
import { view } from '../shared/rooms'
import { connect, previous, remember, key } from './transport'

type Modal = 'create' | 'join' | 'profile' | 'rules' | 'leave' | 'prefs' | 'prism' | 'end' | null
type State = {
  current: Snapshot | null
  pending: Snapshot | null
  selected: Card[]
  profile: Profile
  modal: Modal
  intro: boolean
  sorted: boolean
  motion: boolean
  banter: boolean
  sound: boolean
  notice: string
  messages: Message[]
  chat: boolean
  disconnected: boolean
  sending: boolean
  remark: string
}
export const invitation = location.hash.match(/^#room=(\d{6})$/)?.[1] || ''
let profile: Profile = { name: 'Гравець', face: 0 },
  banter = true
try {
  const saved = JSON.parse(localStorage.getItem('vzhukh.profile') || 'null')
  if (saved?.name && Number.isInteger(saved.face) && saved.face >= 0 && saved.face < 6) profile = saved
  banter = localStorage.getItem('vzhukh.banter') !== 'off'
} catch {}
export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
export const useGame = create<State>(() => ({
  current: null,
  pending: null,
  selected: [],
  profile,
  modal: previous
    ? null
    : invitation || location.hash === '#join'
      ? 'join'
      : location.hash === '#create'
        ? 'create'
        : null,
  intro: false,
  sorted: false,
  motion: !reduced.matches,
  banter,
  sound: false,
  notice: '',
  messages: [],
  chat: false,
  disconnected: false,
  sending: false,
  remark: '',
}))
export const get = useGame.getState,
  set = useGame.setState
export const pos = (s: Snapshot, index: number) =>
  index < 0 ? index : (index + s.players.length - s.me) % s.players.length
export const busy = () =>
  !!(get().disconnected && get().current?.code) || get().intro || !!get().pending || get().sending
export const activeDeck = () => deckById(get().current?.deckId ?? defaultDeck.id)
export const img = (file: string) => activeDeck().art + file + '.webp'
export const colors = ['Червоний', 'Синій', 'Зелений', 'Жовтий']
export const colorName = (s: string) => colors[activeDeck().suits.indexOf(s)]
export const effect = (kind: string) => activeDeck().actions[kind]?.[0] || kind
export const label = (c: Card) => (c.suit ? colorName(c.suit) + ' · ' : '') + effect(c.kind)
export function localEvent(s: Snapshot): EventView {
  const e = s.last!
  return { ...e, player: pos(s, e.player), recipient: pos(s, e.recipient) }
}
let noticeTimer: ReturnType<typeof setTimeout>
export function notify(notice: string) {
  set({ notice })
  clearTimeout(noticeTimer)
  noticeTimer = setTimeout(() => set({ notice: '' }), 1900)
}
export function modal(modal: Modal) {
  if (busy()) return
  set({ modal, chat: false, remark: '' })
}
export function save(p: Profile) {
  set({ profile: p })
  try {
    localStorage.setItem('vzhukh.profile', JSON.stringify(p))
  } catch {}
}
let solo: Room | null = null,
  botTimer: ReturnType<typeof setTimeout>,
  replyTimer: ReturnType<typeof setTimeout>
let deal = 0,
  turnCount = 0
function receive(s: Snapshot) {
  const { current: old, pending, motion } = get()
  if (old && s.code !== old.code) return
  if (old && s.version <= Math.max(old.version, pending?.version ?? 0)) return
  if (old?.table && s.table && s.deal === old.deal && s.last && s.version === old.version + 1 && motion) {
    set({ intro: false, pending: s, sending: false, notice: '' })
    return
  }
  apply(s)
}
function apply(s: Snapshot) {
  const old = get().current
  const fresh = !!s.table && (!old?.table || old.deal !== s.deal)
  const intro = fresh && s.deal === s.version && get().motion
  const ended = s.table && s.table.winner !== null
  const reset = fresh || !s.table
  if (reset) {
    turnCount = 0
    clearTimeout(replyTimer)
  }
  set({
    current: s,
    pending: null,
    selected: [],
    sending: false,
    intro: !!intro,
    modal: ended ? 'end' : reset ? null : get().modal,
    ...(reset ? { messages: [], chat: false, remark: '', notice: '' } : {}),
  })
  if (s.last && s.table && !ended && !get().modal && !get().chat && get().banter) {
    const c = s.last.cards
    const lines = jokes[c.length > 1 ? 'combo' : c[0]?.kind || 'draw']
    if (++turnCount >= (lines ? 3 : 6)) {
      const pool = (lines || jokes.normal).filter((line) => line !== get().remark)
      set({ remark: pool[Math.floor(Math.random() * pool.length)] })
      turnCount = 0
    }
  }
  if (solo && s.table && s.table.turn !== 0 && !ended) {
    const next = botMove(solo.match!)
    if (get().motion)
      for (const c of next) {
        const a = new Image()
        a.src = img(c.file)
        a.decode().catch(() => {})
      }
    botTimer = setTimeout(bot, get().motion ? 940 : 640)
  }
}
export function finish(s: Snapshot) {
  if (get().pending === s) apply(s)
}
function bot() {
  if (!solo?.match || get().pending || get().modal || !solo.match.turn || solo.match.winner !== null) return
  const m = solo.match
  playLocal(botMove(m), m.hands[m.turn].find((c) => c.suit)?.suit || 'red')
}
function playLocal(cards: Card[], color?: string) {
  const r = solo!,
    m = r.match!
  r.last = move(
    m,
    cards.map((c) => m.hands[m.turn].find((x) => x.id === c.id)!),
    color,
  )
  r.version++
  receive(view(r, key))
}
export function start(mode: Scene) {
  restoring = ''
  clearTimeout(botTimer)
  const data = get().profile
  solo = {
    code: '',
    owner: key,
    deal: ++deal,
    version: deal,
    capacity: 4,
    practice: true,
    until: 0,
    deckId: defaultDeck.id,
    last: null,
    match: round(mode),
    players: [
      { ...data, name: 'Ти', bot: false, key },
      ...['Софія', 'Макс', 'Даня'].map((name, i) => ({
        name,
        face: [0, 1, 2, 3].filter((x) => x !== data.face)[i],
        bot: true,
        key: name,
      })),
    ],
  }
  set({ current: null })
  apply(view(solo, key))
}
export function close() {
  if (get().modal === 'end') return
  set({ modal: null })
  if (solo && get().current?.table?.turn && !get().pending) {
    clearTimeout(botTimer)
    botTimer = setTimeout(bot, 300)
  }
}
export function home() {
  clearTimeout(botTimer)
  clearTimeout(replyTimer)
  restoring = ''
  solo = null
  remember('')
  history.replaceState(null, '', location.pathname)
  set({
    current: null,
    pending: null,
    selected: [],
    messages: [],
    chat: false,
    modal: null,
    intro: false,
    sending: false,
    remark: '',
    notice: '',
  })
}
function message(m: Message) {
  const s = get().current
  if (!s?.table || m.code !== s.code || m.deal !== s.deal || !s.players[m.seat]) return
  set({ messages: [...get().messages.slice(-9), m] })
}
let wasOffline = false,
  restoring = previous
const client = connect({
  snapshot: (s) => {
    if (get().current?.code === s.code) receive(s)
  },
  message,
  online(ok) {
    set({ disconnected: !ok })
    if (!ok) {
      wasOffline = true
      return
    }
    const code = get().current?.code ?? restoring
    if (code && wasOffline) void resume(code)
    wasOffline = false
  },
})
export const peek = async (code: string) => (await client).peek(code)
export async function request(q: Request) {
  const s = await (await client).request(q)
  if (!s) return home()
  restoring = ''
  if (q.type === 'create' || q.type === 'join') history.replaceState(null, '', location.pathname)
  remember(s.code)
  receive(s)
}
async function resume(code: string) {
  try {
    const s = await (await client).request({ type: 'resume', code })
    if (!s || (get().current?.code ?? restoring) !== code) return
    restoring = ''
    remember(code)
    receive(s)
  } catch (e) {
    const message = (e as Error).message
    if (!get().disconnected && !/сервер/.test(message)) home()
    notify(message)
  }
}
export function manage(q: Request) {
  request(q).catch((e) => notify(e.message))
}
export function pick(c: Card) {
  const { current: s, selected } = get()
  if (!s?.table || busy() || s.table.turn !== s.me || s.table.winner !== null) return
  const pair = activeDeck().pair
  let next: Card[]
  if (selected.includes(c)) {
    next = selected.filter((x) => x !== c)
    if (next.length && !legal(s.table, next[0])) next = []
  } else if (selected.length && selected.every((x) => pair(x, c))) next = [...selected, c]
  else if (+c.kind && selected.some((x) => x.file === c.file)) return notify('Цей колір уже вибрано')
  else if (legal(s.table, c)) next = [c]
  else {
    const match = s.table.hand.find((x) => legal(s.table!, x) && pair(x, c))
    return notify(match ? 'Спочатку обери ' + label(match) : 'Обери той самий колір або знак')
  }
  set({ selected: next, notice: '' })
}
export function play(cards: Card[], color?: string) {
  const s = get().current
  if (!s?.table || busy() || s.table.turn !== s.me) return
  if (cards.at(-1)?.kind === 'prism' && !color) return modal('prism')
  set({ modal: null })
  if (solo) return playLocal(cards, color)
  set({ sending: true })
  request({ type: 'move', code: s.code, version: s.version, ids: cards.map((c) => c.id), color }).catch(
    (e) => {
      set({ sending: false })
      notify(e.message)
    },
  )
}
let lastChat = 0
export async function say(index: number) {
  const s = get().current
  if (!s || Date.now() - lastChat < 800) return
  lastChat = Date.now()
  const msg = { code: s.code, index, seat: s.me, deal: s.deal }
  message(msg)
  set({ chat: false })
  if (s.code)
    try {
      await (await client).chat(index)
    } catch {
      notify('Не вдалося надіслати повідомлення')
    }
  if (s.players.every((p, i) => p.bot || i === s.me)) {
    clearTimeout(replyTimer)
    const seat = (s.me + 1 + Math.floor(Math.random() * (s.players.length - 1))) % s.players.length
    replyTimer = setTimeout(
      () => message({ ...msg, seat, index: [0, 8, 10, 11, 11, 10, 6, 7, 8, 9, 10, 11][index] }),
      1080,
    )
  }
}
reduced.addEventListener('change', (e) => set({ motion: !e.matches, intro: false }))
export function boot() {
  if (previous) void resume(previous)
  else if (location.hash === '#table') start('intro')
}
const jokes: Record<string, string[]> = {
  plus2: ['Дві за ціною однієї!', 'Пакет потрібен?', 'Ой, а чек де?'],
  boost: ['Ще разок. Я моргнув!', 'Черга? Яка черга?'],
  reverse: ['Я так додому йду.', 'А тепер задом наперед!'],
  prism: ['А можна в горошок?', 'Мій улюблений колір!'],
  combo: ['Хто розмножив карти?', 'Це що, сімейне фото?', 'Опт пішов!'],
  draw: ['Ця точно щаслива.', 'Ще тепла!'],
  normal: [
    'Стопка потроху росте.',
    'Я теж колись був сімкою.',
    'Я тут заради хрускоту карт.',
    'Хто бачив мій другий бік?',
  ],
}
