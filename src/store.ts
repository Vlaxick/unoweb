import { create } from 'zustand'
import type {
  Card,
  EventView,
  Message,
  MoveChoice,
  Profile,
  Request,
  Room,
  Scene,
  Snapshot,
  VortexEvent,
} from '../shared/model'
import { botChoice, botMove, canAdd, deckById, decks, defaultDeck, legal, move, round } from '../shared/game'
import { eligibleSwapTargets } from '../shared/vyr'
import { view } from '../shared/rooms'
import { connect, key, previous, remember } from './transport'

type Modal = 'create' | 'join' | 'profile' | 'rules' | 'leave' | 'prefs' | 'prism' | 'pocket' | 'swap' | 'end' | null
type State = {
  current: Snapshot | null
  pending: Snapshot | null
  selected: Card[]
  deckId: string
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
  banter = true,
  savedDeck = defaultDeck.id
try {
  const saved = JSON.parse(localStorage.getItem('vzhukh.profile') || 'null')
  if (saved?.name && Number.isInteger(saved.face) && saved.face >= 0 && saved.face < 6) profile = saved
  banter = localStorage.getItem('vzhukh.banter') !== 'off'
  const storedDeck = localStorage.getItem('vzhukh.deck')
  if (storedDeck && decks.has(storedDeck)) savedDeck = storedDeck
} catch {}
export const reduced = matchMedia('(prefers-reduced-motion: reduce)')
export const useGame = create<State>(() => ({
  current: null,
  pending: null,
  selected: [],
  deckId: savedDeck,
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
export const activeDeck = () => deckById(get().current?.deckId ?? get().deckId)
export const img = (file: string) => activeDeck().art + file + '.webp'
export const colors = ['Червоний', 'Синій', 'Зелений', 'Жовтий']
export const colorName = (s: string) => colors[activeDeck().suits.indexOf(s)]
export const effect = (kind: string) => activeDeck().actions[kind]?.[0] || kind
export const label = (c: Card) => (c.suit ? colorName(c.suit) + ' · ' : '') + effect(c.kind)
export function setDeck(deckId: string) {
  if (!decks.has(deckId)) return
  set({ deckId })
  try {
    localStorage.setItem('vzhukh.deck', deckId)
  } catch {}
}
export function localEvent(s: Snapshot): EventView {
  const e = s.last!
  const n = s.players.length
  const remap = <T,>(arr: T[]) => arr.map((_, i) => arr[(i + s.me) % n])
  let vortex: VortexEvent | undefined = e.vortex
  if (vortex?.kind === 'carousel') {
    vortex = {
      kind: 'carousel',
      transfers: vortex.transfers.map((t) => ({ ...t, from: pos(s, t.from), to: pos(s, t.to) })),
    }
  } else if (vortex?.kind === 'swap') {
    vortex = { ...vortex, from: pos(s, vortex.from), to: pos(s, vortex.to) }
  } else if (vortex?.kind === 'vortex') {
    vortex = {
      kind: 'vortex',
      before: remap(vortex.before),
      after: remap(vortex.after),
      pocketed: remap(vortex.pocketed),
    }
  }
  return { ...e, player: pos(s, e.player), recipient: pos(s, e.recipient), vortex }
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
    const vEvent = s.last.vortex
    if (vEvent?.kind === 'vortex') {
      const pool = jokes.vortex
      set({ remark: pool[Math.floor(Math.random() * pool.length)] })
      turnCount = 0
    } else if (vEvent?.kind === 'calm') {
      set({ remark: jokes.calm[0] })
      turnCount = 0
    } else if (s.table.vortex?.armed && !old?.table?.vortex?.armed && s.table.counts.some((c) => c === 1)) {
      set({ remark: 'Одна карта залишилась? Було б шкода…' })
      turnCount = 0
    } else {
      const c = s.last.cards
      const keyName = c.length > 1 ? (c[0].kind === 'magnet' ? 'magnet' : 'combo') : c[0]?.kind || 'draw'
      const lines = jokes[keyName]
      if (++turnCount >= (lines ? 3 : 6)) {
        const pool = (lines || jokes.normal).filter((line) => line !== get().remark)
        set({ remark: pool[Math.floor(Math.random() * pool.length)] })
        turnCount = 0
      }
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
  const cards = botMove(m)
  playLocal(cards, botChoice(m, cards))
}
function playLocal(cards: Card[], choice?: MoveChoice) {
  const r = solo!,
    m = r.match!
  r.last = move(
    m,
    cards.map((c) => m.hands[m.turn].find((x) => x.id === c.id)!),
    choice,
  )
  r.version++
  receive(view(r, key))
}
export function start(mode: Scene, deckId?: string) {
  restoring = ''
  clearTimeout(botTimer)
  const chosenDeck = deckId && decks.has(deckId) ? deckId : get().deckId
  setDeck(chosenDeck)
  const data = get().profile
  solo = {
    code: '',
    owner: key,
    deal: ++deal,
    version: deal,
    capacity: 4,
    practice: true,
    until: 0,
    deckId: chosenDeck,
    last: null,
    match: round(mode, 4, chosenDeck),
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
  } else if (selected.length && canAdd(s.table, selected, c)) next = [...selected, c]
  else if (selected[0]?.kind === 'magnet') {
    if (selected.length >= 2 && +c.kind > 0) return notify('До Магніта можна докласти лише одне число')
    if (!(+c.kind > 0) && !legal(s.table, c)) return notify('До Магніта підходить лише числова карта')
    if (legal(s.table, c)) next = [c]
    else return notify('До Магніта підходить лише числова карта')
  } else if (+c.kind && selected.some((x) => x.file === c.file)) return notify('Цей колір уже вибрано')
  else if (legal(s.table, c)) next = [c]
  else {
    const match = s.table.hand.find((x) => legal(s.table!, x) && (x.kind === 'magnet' || pair(x, c)))
    return notify(match ? 'Спочатку обери ' + label(match) : 'Обери той самий колір або знак')
  }
  set({ selected: next, notice: '' })
}
export function play(cards: Card[], choice?: MoveChoice) {
  const s = get().current
  if (!s?.table || busy() || s.table.turn !== s.me) return
  const last = cards.at(-1)
  if (last && !last.suit && !choice?.color) return modal('prism')
  if (last?.kind === 'pocket' && s.table.hand.length > 1 && choice === undefined) return modal('pocket')
  if (last?.kind === 'swap' && s.table.hand.length > 1 && choice === undefined) {
    if (eligibleSwapTargets(s.table, s.me, cards).length) return modal('swap')
  }
  set({ modal: null })
  if (solo) return playLocal(cards, choice)
  set({ sending: true })
  request({
    type: 'move',
    code: s.code,
    version: s.version,
    ids: cards.map((c) => c.id),
    color: choice?.color,
    pocket: choice?.pocket,
    target: choice?.target,
  }).catch((e) => {
    set({ sending: false })
    notify(e.message)
  })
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
  else if (location.hash === '#table-vyr') start('intro', 'vyr')
  else if (location.hash === '#table') start('intro')
}
const jokes: Record<string, string[]> = {
  plus2: ['Дві за ціною однієї!', 'Пакет потрібен?', 'Ой, а чек де?'],
  boost: ['Ще разок. Я моргнув!', 'Черга? Яка черга?'],
  reverse: ['Я так додому йду.', 'А тепер задом наперед!'],
  prism: ['А можна в горошок?', 'Мій улюблений колір!'],
  magnet: ['Ого, притягнув так притягнув!', 'Ще плюс два в шкалу!'],
  pocket: ['Тсс, я нікому не скажу.', 'Кишеня — святе діло!'],
  carousel: ['Поїхали по колу!', 'Крутиться, аж очі розбігаються!'],
  swap: ['Махнулись не дивлячись!', 'А тепер це твої проблеми!'],
  storm: ['Окуляри на очі — зараз буде!', 'Хто замовляв турбулентність?'],
  calm: ['Ну от. А я вже розкрутився.', 'Окей, видихаємо…'],
  vortex: ['А хто сказав, що це твої карти?', 'Так, зараз усім буде порівну погано.'],
  combo: ['Хто розмножив карти?', 'Це що, сімейне фото?', 'Опт пішов!'],
  draw: ['Ця точно щаслива.', 'Ще тепла!'],
  normal: [
    'Стопка потроху росте.',
    'Я теж колись був сімкою.',
    'Я тут заради хрускоту карт.',
    'Хто бачив мій другий бік?',
  ],
}
