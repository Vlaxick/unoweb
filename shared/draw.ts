import type { Round } from './model'
export function shuffle<T>(list: T[]) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
  return list
}
export function draw(r: Round, index: number, n: number) {
  const cards = []
  for (let i = 0; i < n; i++) {
    if (!r.deck.length) r.deck = shuffle(r.pile.splice(0, r.pile.length - 1))
    if (!r.deck.length) break
    cards.push(r.deck.pop()!)
  }
  r.hands[index].push(...cards)
  return cards
}
