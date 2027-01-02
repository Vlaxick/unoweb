import manifest from '../assets/decks/pererva/deck.json' with { type: 'json' }
import type { Card, Deck, Move, MoveChoice, Round } from './model'
import { draw } from './draw'
const actions: Deck['actions'] = {
  boost: ['Ривок', 'Ходи ще раз. Немає ходу? Візьми одну карту.'],
  reverse: ['Розворот', 'Зміни напрямок гри. Якщо граєте вдвох, ходиш ще раз.'],
  plus2: ['Вантаж +2', 'Наступний гравець бере дві карти, а потім робить свій хід.'],
  prism: ['Призма', 'Зіграй на будь-яку карту й вибери наступний колір.'],
}
const cards: Card[] = []
for (const { suit, kind, file, copies } of manifest.faces)
  for (let i = 0; i < copies; i++)
    cards.push({ id: cards.length, suit, kind, file: file.replace('.webp', '') })
const suits = ['red', 'blue', 'green', 'yellow']
const legal: Deck['legal'] = (r, c) =>
  c.kind === 'prism' || c.suit === r.color || c.kind === r.pile.at(-1)!.kind
const pair: Deck['pair'] = (a, b) =>
  !!a && !!b && a.kind === b.kind && a.suit !== b.suit && Number(a.kind) > 0
const canExtend = (cards: Card[], c: Card) => cards.length > 0 && cards.every((other) => pair(other, c))
function botMove(r: Round) {
  const hand = r.hands[r.turn]
  let best: Card[] = []
  for (const first of hand) {
    if (!first.suit || !legal(r, first)) continue
    const play = [first]
    for (const card of hand) if (canExtend(play, card)) play.push(card)
    if (play.length > best.length) best = play
  }
  return best.length ? best : hand.filter((c) => c.kind === 'prism').slice(0, 1)
}
// Validate the complete move before mutating anything. Return events for the UI.
function move(r: Round, cards: Card[], choice?: MoveChoice): Move {
  const color = choice?.color
  const player = r.turn,
    hand = r.hands[player],
    last = cards.at(-1)
  const invalid =
    r.winner !== null ||
    cards.length > suits.length ||
    cards.some((c) => !hand.includes(c)) ||
    (cards.length === 0 ? hand.some((c) => legal(r, c)) : !legal(r, cards[0])) ||
    cards.some((c, i) => i > 0 && !canExtend(cards.slice(0, i), c)) ||
    (last?.kind === 'prism' && !suits.includes(color!))
  if (invalid) throw Error('Неможливий хід')
  const events: Move = { player, cards, drawn: [], recipient: player }
  if (!cards.length) {
    events.drawn = draw(r, player, 1)
    r.passes = events.drawn.length ? 0 : r.passes + 1
    if (r.passes === r.hands.length) r.winner = -1
  } else {
    r.passes = 0
    r.pile.push(...cards)
    r.hands[player] = hand.filter((c) => !cards.includes(c))
    r.color = last!.suit || color!
    if (!r.hands[player].length) {
      r.winner = player
      return events
    }
    if (last!.kind === 'reverse') {
      if (r.hands.length === 2) return events
      r.dir *= -1
    }
    if (last!.kind === 'boost') return events
  }
  r.turn = (player + r.dir + r.hands.length) % r.hands.length
  if (last?.kind === 'plus2') {
    events.recipient = r.turn
    events.drawn = draw(r, r.turn, 2)
  }
  return events
}

const sample = { pile: ['yellow-3', 'blue-3', 'red-3'], sizes: [6, 5, 6, 4] }
export const wave: Deck = {
  scenes: {
    intro: { ...sample, hand: ['red-7', 'yellow-boost', 'blue-7', 'green-7', 'red-plus2', 'prism'] },
    sevens: { ...sample, hand: ['red-7', 'blue-7', 'green-7', 'yellow-7', 'blue-7', 'prism'] },
    draw: { ...sample, hand: ['green-1', 'blue-5', 'yellow-6', 'green-reverse'] },
    long: { ...sample, sizes: [16, 5, 6, 4] },
  },
  id: 'wave',
  name: manifest.name,
  tagline: 'Класика · 92 карти',
  preview: 'red-7',
  art: '/assets/decks/pererva/',
  handSize: 6,
  opening: (c) => +c.kind > 0,
  rules: {
    play: 'Зіграй карту того ж кольору, числа або дії, що й верхня карта. Якщо перша підходить, можеш скинути до чотирьох карт з однаковим числом. Кожен колір — лише раз. Остання карта задає колір.',
    draw: 'Немає збігу? Візьми одну карту із закритої колоди. Хід переходить далі.',
    actions: [
      ['yellow-boost', 'Ходи ще'],
      ['green-reverse', 'Розворот'],
      ['blue-plus2', 'Сусіду +2'],
      ['prism', 'Обери колір'],
    ],
    note: '«+2» дістається наступному гравцеві. Він бере карти й робить свій хід. Удвох після «Розвороту» ходиш ще раз.',
  },
  actions,
  cards,
  suits,
  kinds: [...new Set(cards.map((c) => c.kind))],
  legal,
  pair,
  apply: move,
  bot: botMove,
}
