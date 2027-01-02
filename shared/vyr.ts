import manifest from '../assets/decks/vyr/deck.json' with { type: 'json' }
import type { Card, Deck, Move, MoveChoice, Round, Scene, Table, VortexEvent } from './model'
import { draw, shuffle } from './draw'

const suits = ['red', 'blue', 'green', 'yellow']
const actions: Deck['actions'] = {
  magnet: ['Магніт', 'Доклади одне число будь-якого кольору. Дає +2 до шкали Виру.'],
  pocket: ['Кишеня', 'Захисти одну карту в руці від обмінів і Виру. Дає +1 до шкали.'],
  carousel: ['Карусель', 'Усі передають одну випадкову вільну карту далі за ходом. Дає +1.'],
  swap: ['Підміна', 'Обміняй усі вільні карти із суперником (різниця до 2). Дає +1.'],
  storm: ['Смерч', 'Обери колір і заповни шкалу Виру до максимуму.'],
  calm: ['Штиль', 'Обери колір, обнули шкалу й зупини вже запущений Вир.'],
}

const cards: Card[] = []
for (const { suit, kind, file, copies } of manifest.faces)
  for (let i = 0; i < copies; i++)
    cards.push({ id: cards.length, suit, kind, file: file.replace('.webp', '') })

const isNumber = (c: Card) => +c.kind > 0
const isWild = (c: Card) => c.kind === 'storm' || c.kind === 'calm'
const legal: Deck['legal'] = (r, c) =>
  isWild(c) || c.suit === r.color || c.kind === r.pile.at(-1)!.kind
const pair: Deck['pair'] = (a, b) => !!a && !!b && a.kind === b.kind && a.suit !== b.suit && isNumber(a)

const canAdd: NonNullable<Deck['canAdd']> = (selected, c) => {
  if (!selected.length) return false
  if (selected[0].kind === 'magnet') return selected.length === 1 && isNumber(c)
  return isNumber(selected[0]) && selected.length < suits.length && selected.every((other) => pair(other, c))
}

export function cardCharge(cards: Card[]): number {
  if (!cards.length) return 0
  const first = cards[0]
  if (first.kind === 'magnet') return 2
  if (first.kind === 'pocket' || first.kind === 'carousel' || first.kind === 'swap') return 1
  if (isNumber(first)) return cards.length - 1
  return 0
}

export function eligibleSwapTargets(
  source: Round | Table,
  seat: number,
  played: Card[],
): number[] {
  const isRound = 'hands' in source
  const hand = isRound ? source.hands[seat] : source.hand
  const counts = isRound ? source.hands.map((h) => h.length) : source.counts
  const myPocket = isRound ? source.vortex?.pockets[seat] ?? null : source.vortex?.pocket ?? null
  const pocketed = isRound
    ? source.vortex?.pockets.map((id) => id !== null) ?? counts.map(() => false)
    : source.vortex?.pocketed ?? counts.map(() => false)
  const playedIds = new Set(played.map((c) => c.id))
  const remaining = hand.filter((c) => !playedIds.has(c.id))
  const myFree = remaining.filter((c) => c.id !== myPocket).length
  if (myFree < 1) return []
  const targets: number[] = []
  for (let s = 0; s < counts.length; s++) {
    if (s === seat) continue
    const theirFree = counts[s] - (pocketed[s] ? 1 : 0)
    if (theirFree >= 1 && Math.abs(myFree - theirFree) <= 2) targets.push(s)
  }
  return targets
}

function init(r: Round, mode: Scene) {
  const n = r.hands.length
  const threshold = n + 2
  let charge = 0
  let armed = false
  if (mode === 'intro') charge = Math.max(0, threshold - 2)
  else if (mode === 'sevens') charge = Math.max(0, threshold - 1)
  else if (mode === 'draw') {
    charge = threshold
    armed = true
  } else if (mode === 'long') charge = Math.floor(threshold / 2)
  r.vortex = { charge, threshold, count: 0, armed, pockets: Array(n).fill(null) }
}

function pickBestSuit(hand: Card[], excluded: Card[] = []): string {
  const drop = new Set(excluded.map((c) => c.id))
  const counts = new Map(suits.map((s) => [s, 0]))
  for (const c of hand) if (!drop.has(c.id) && c.suit) counts.set(c.suit, (counts.get(c.suit) ?? 0) + 1)
  return suits.reduce((best, s) => ((counts.get(s) ?? 0) > (counts.get(best) ?? 0) ? s : best), suits[0])
}

function botMove(r: Round): Card[] {
  const hand = r.hands[r.turn]
  const v = r.vortex
  const minRival = Math.min(...r.hands.filter((_, i) => i !== r.turn).map((h) => h.length))

  // Immediate win beats everything.
  for (const c of hand) if (hand.length === 1 && legal(r, c)) return [c]
  for (const first of hand) {
    if (!legal(r, first) || first.kind !== 'magnet') continue
    const num = hand.find((c) => c !== first && isNumber(c))
    if (num && hand.length === 2) return [first, num]
  }

  // Calm stops an armed Vortex when we're ahead or at risk.
  if (v?.armed && hand.length <= minRival) {
    const calm = hand.find((c) => c.kind === 'calm')
    if (calm) return [calm]
  }

  // Storm arms the Vortex when we're behind.
  if (v && !v.armed && v.count < 2 && hand.length - minRival >= 2) {
    const storm = hand.find((c) => c.kind === 'storm')
    if (storm) return [storm]
  }

  // Best number series.
  let best: Card[] = []
  for (const first of hand) {
    if (!legal(r, first) || !isNumber(first)) continue
    const play = [first]
    for (const c of hand) if (canAdd(play, c)) play.push(c)
    if (play.length > best.length) best = play
  }
  if (best.length >= 2) return best

  // Magnet + number drops 2 cards fast.
  for (const mag of hand) {
    if (mag.kind !== 'magnet' || !legal(r, mag)) continue
    const num = hand.find((c) => c !== mag && isNumber(c))
    return num ? [mag, num] : [mag]
  }

  // Prefer Swap when an eligible rival has fewer free cards.
  const swapCard = hand.find((c) => c.kind === 'swap' && legal(r, c))
  if (swapCard) {
    const myPocket = v?.pockets[r.turn] ?? null
    const myFree = hand.filter((c) => c !== swapCard && c.id !== myPocket).length
    const targets = eligibleSwapTargets(r, r.turn, [swapCard])
    if (targets.some((s) => r.hands[s].length - (v?.pockets[s] != null ? 1 : 0) < myFree)) return [swapCard]
  }

  // Pocket or Carousel next.
  const utility = hand.find((c) => (c.kind === 'pocket' || c.kind === 'carousel') && legal(r, c))
  if (utility) return [utility]
  if (best.length) return best
  if (swapCard) return [swapCard]

  const wild = hand.find((c) => isWild(c))
  return wild ? [wild] : []
}

function botChoice(r: Round, cards: Card[]): MoveChoice {
  const player = r.turn
  const hand = r.hands[player]
  const last = cards.at(-1)
  if (!last) return {}
  const choice: MoveChoice = {}
  if (isWild(last)) choice.color = pickBestSuit(hand, cards)
  if (last.kind === 'pocket') {
    const remaining = hand.filter((c) => !cards.includes(c))
    if (remaining.length) {
      const favorite =
        remaining.find((c) => c.kind === 'calm') ||
        remaining.find((c) => c.kind === 'storm') ||
        remaining.find((c) => c.kind === 'magnet') ||
        remaining[0]
      choice.pocket = favorite.id
    }
  }
  if (last.kind === 'swap') {
    const targets = eligibleSwapTargets(r, player, cards)
    const v = r.vortex
    if (targets.length) {
      const best = targets.reduce((pick, s) => {
        const freePick = r.hands[pick].length - (v?.pockets[pick] != null ? 1 : 0)
        const freeS = r.hands[s].length - (v?.pockets[s] != null ? 1 : 0)
        return freeS < freePick ? s : pick
      })
      const myFree = hand.filter((c) => !cards.includes(c) && c.id !== v?.pockets[player]).length
      const theirFree = r.hands[best].length - (v?.pockets[best] != null ? 1 : 0)
      if (theirFree <= myFree) choice.target = best
    }
  }
  return choice
}

function move(r: Round, cards: Card[], choice?: MoveChoice): Move {
  const player = r.turn
  const hand = r.hands[player]
  const n = r.hands.length
  const last = cards.at(-1)
  const v = (r.vortex ??= { charge: 0, threshold: n + 2, count: 0, armed: false, pockets: Array(n).fill(null) })

  const color = choice?.color
  const pocketId = choice?.pocket
  const target = choice?.target
  const remaining = hand.filter((c) => !cards.includes(c))

  const badPocket =
    pocketId !== undefined &&
    (last?.kind !== 'pocket' || !remaining.some((c) => c.id === pocketId))
  const badTarget =
    target !== undefined &&
    (last?.kind !== 'swap' || !eligibleSwapTargets(r, player, cards).includes(target))
  const badCombo = cards.some((c, i) => i > 0 && !canAdd(cards.slice(0, i), c))

  const invalid =
    r.winner !== null ||
    cards.length > suits.length ||
    cards.some((c) => !hand.includes(c)) ||
    new Set(cards).size !== cards.length ||
    (cards.length === 0 ? hand.some((c) => legal(r, c)) : !legal(r, cards[0])) ||
    badCombo ||
    (!!last && isWild(last) && !suits.includes(color!)) ||
    badPocket ||
    badTarget
  if (invalid) throw Error('Неможливий хід')

  const wasArmed = v.armed
  let cancelled = false
  let vortexEvent: VortexEvent | undefined
  const events: Move = { player, cards, drawn: [], recipient: player }

  if (!cards.length) {
    events.drawn = draw(r, player, 1)
    r.passes = events.drawn.length ? 0 : r.passes + 1
    if (r.passes === n) {
      r.winner = -1
      v.armed = false
      return events
    }
  } else {
    r.passes = 0
    r.pile.push(...cards)
    r.hands[player] = remaining
    if (v.pockets[player] !== null && cards.some((c) => c.id === v.pockets[player])) {
      v.pockets[player] = null
    }
    r.color = last!.suit || color!

    // Victory always beats Vortex and any remaining action effects.
    if (!r.hands[player].length) {
      r.winner = player
      v.armed = false
      v.pockets[player] = null
      return events
    }

    if (last!.kind === 'pocket' && pocketId !== undefined) {
      v.pockets[player] = pocketId
    } else if (last!.kind === 'carousel') {
      const participants: number[] = []
      const picks = new Map<number, Card>()
      for (let s = 0; s < n; s++) {
        const free = r.hands[s].filter((c) => c.id !== v.pockets[s])
        if (free.length) {
          participants.push(s)
          picks.set(s, free[Math.floor(Math.random() * free.length)])
        }
      }
      if (participants.length >= 2) {
        const transfers: { from: number; to: number; card: Card }[] = []
        for (let idx = 0; idx < participants.length; idx++) {
          const from = participants[idx]
          const to = participants[(idx + 1) % participants.length]
          const card = picks.get(from)!
          r.hands[from] = r.hands[from].filter((c) => c.id !== card.id)
          transfers.push({ from, to, card })
        }
        for (const t of transfers) r.hands[t.to].push(t.card)
        vortexEvent = { kind: 'carousel', transfers }
      }
    } else if (last!.kind === 'swap' && target !== undefined) {
      const myPocket = v.pockets[player]
      const theirPocket = v.pockets[target]
      const myKeep = r.hands[player].filter((c) => c.id === myPocket)
      const myFree = r.hands[player].filter((c) => c.id !== myPocket)
      const theirKeep = r.hands[target].filter((c) => c.id === theirPocket)
      const theirFree = r.hands[target].filter((c) => c.id !== theirPocket)
      r.hands[player] = [...myKeep, ...theirFree]
      r.hands[target] = [...theirKeep, ...myFree]
      vortexEvent = { kind: 'swap', from: player, to: target, give: myFree.length, take: theirFree.length }
    } else if (last!.kind === 'storm') {
      if (v.count < 2 && !wasArmed) {
        v.charge = v.threshold
        v.armed = true
      }
    } else if (last!.kind === 'calm') {
      if (v.count < 2) {
        v.charge = 0
        v.armed = false
        if (wasArmed) {
          cancelled = true
          vortexEvent = { kind: 'calm' }
        }
      }
    }

    const delta = cardCharge(cards)
    if (v.count < 2 && !wasArmed && delta > 0) {
      v.charge = Math.min(v.threshold, v.charge + delta)
      if (v.charge >= v.threshold) v.armed = true
    }
  }

  r.turn = (player + r.dir + n) % n

  if (wasArmed && !cancelled) {
    const before = r.hands.map((h) => h.length)
    const pocketed = v.pockets.map((id) => id !== null)
    const kept: (Card | null)[] = Array(n).fill(null)
    const pool: Card[] = []
    for (let s = 0; s < n; s++) {
      for (const c of r.hands[s]) {
        if (c.id === v.pockets[s]) kept[s] = c
        else pool.push(c)
      }
    }
    shuffle(pool)
    const total = r.hands.reduce((sum, h) => sum + h.length, 0)
    const base = Math.floor(total / n)
    const rem = total % n
    const start = r.turn
    const nextHands: Card[][] = Array.from({ length: n }, () => [])
    for (let offset = 0; offset < n; offset++) {
      const seat = (start + offset) % n
      const quota = base + (offset < rem ? 1 : 0)
      if (kept[seat]) nextHands[seat].push(kept[seat]!)
      const need = Math.max(0, quota - nextHands[seat].length)
      nextHands[seat].push(...pool.splice(0, need))
    }
    // Safety fallback if any seat somehow had more than quota kept cards (impossible with max 1 pocket and total >= n).
    while (pool.length) {
      const seat = nextHands.reduce((min, h, idx) => (h.length < nextHands[min].length ? idx : min), 0)
      nextHands[seat].push(pool.pop()!)
    }
    r.hands = nextHands
    v.pockets.fill(null)
    v.count++
    v.armed = false
    v.charge = 0
    if (v.count === 1) v.threshold = n + 4
    vortexEvent = { kind: 'vortex', before, after: r.hands.map((h) => h.length), pocketed }
  }

  if (vortexEvent) events.vortex = vortexEvent
  return events
}

const sample = { pile: ['yellow-3', 'blue-3', 'red-3'], sizes: [7, 5, 6, 4] }
export const vyr: Deck = {
  id: 'vyr',
  name: manifest.name,
  tagline: 'Шкала Виру · 100 карт',
  preview: 'storm',
  art: '/assets/decks/vyr/',
  handSize: 7,
  suits,
  cards,
  kinds: [...new Set(cards.map((c) => c.kind))],
  actions,
  opening: isNumber,
  scenes: {
    intro: {
      ...sample,
      hand: ['red-7', 'blue-7', 'green-7', 'red-magnet', 'green-pocket', 'blue-swap', 'storm'],
    },
    sevens: {
      ...sample,
      hand: ['red-7', 'blue-7', 'green-7', 'yellow-7', 'calm', 'red-carousel', 'blue-magnet'],
    },
    draw: { ...sample, hand: ['green-1', 'blue-5', 'yellow-6', 'green-pocket'] },
    long: { ...sample, sizes: [16, 5, 6, 4] },
  },
  rules: {
    play: 'Грай карту кольору, числа або дії зверху. Серії з 2–4 однакових чисел заряджають шкалу Виру (+1 за кожну додаткову карту). До Магніта можна докласти будь-яке число.',
    draw: 'Немає ходу? Візьми одну карту з колоди. На заповненій шкалі наступний гравець має один хід на відповідь — лише перемога або Штиль зупиняють Вир.',
    actions: [
      ['blue-magnet', 'Магніт +2'],
      ['green-pocket', 'Кишеня +1'],
      ['yellow-carousel', 'Карусель +1'],
      ['red-swap', 'Підміна +1'],
      ['storm', 'Смерч'],
      ['calm', 'Штиль'],
    ],
    note: 'За партію буває максимум два Вири: поріг першого — кількість гравців + 2, другого — +4. Після другого Виру Смерч і Штиль лише змінюють колір.',
  },
  init,
  legal,
  pair,
  canAdd,
  apply: move,
  bot: botMove,
  botChoice,
}
