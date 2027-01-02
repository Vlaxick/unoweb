import { wave } from './wave'
import { vyr } from './vyr'
import { shuffle } from './draw'
import type { Card, Deck, MoveChoice, Round, Scene, Surface } from './model'

export const decks: ReadonlyMap<string, Deck> = new Map([wave, vyr].map((d) => [d.id, d]))
export const defaultDeck = wave
export function deckById(id: string): Deck {
  const d = decks.get(id)
  if (!d) throw Error('Невідома колода')
  return d
}
export const topCard = (r: Surface) => r.pile.at(-1)!
export const legal = (r: Surface, c: Card) => deckById(r.deckId).legal(r, c)
export const canAdd = (r: Surface, selected: Card[], c: Card) => {
  const spec = deckById(r.deckId)
  return spec.canAdd ? spec.canAdd(selected, c) : selected.length > 0 && selected.every((a) => spec.pair(a, c))
}
export const botMove = (r: Round) => deckById(r.deckId).bot(r)
export const botChoice = (r: Round, cards: Card[]): MoveChoice => {
  const spec = deckById(r.deckId)
  return spec.botChoice
    ? spec.botChoice(r, cards)
    : { color: r.hands[r.turn].find((c) => c.suit)?.suit || spec.suits[0] }
}
export const move = (r: Round, cards: Card[], choice?: string | MoveChoice) =>
  deckById(r.deckId).apply(r, cards, typeof choice === 'string' ? { color: choice } : choice)
export function round(mode: Scene = 'intro', seats = 4, deckId = defaultDeck.id): Round {
  if (!Number.isInteger(seats) || seats < 2 || seats > 6) throw Error('Від 2 до 6 гравців')
  const spec = deckById(deckId)
  const deck = shuffle(spec.cards.map((c) => ({ ...c })))
  if (deck.length <= spec.handSize * seats) throw Error('У колоді замало карт для цієї роздачі')
  const take = (file?: string) => {
    const i = deck.findIndex((c) => (file ? file === c.file : spec.opening(c)))
    if (i < 0) throw Error('Немає карти для початку гри')
    return deck.splice(i, 1)[0]
  }
  const scene = mode === 'shuffle' ? undefined : spec.scenes?.[mode]
  const pile = scene ? scene.pile.map(take) : [take()]
  const hands = Array.from({ length: seats }, (_, seat) => {
    if (seat === 0 && scene?.hand) return scene.hand.map(take)
    return deck.splice(0, scene?.sizes[seat] ?? spec.handSize)
  })
  const res: Round = {
    deckId,
    hands,
    pile,
    deck,
    color: pile.at(-1)!.suit!,
    turn: 0,
    dir: 1,
    winner: null,
    passes: 0,
  }
  spec.init?.(res, mode)
  return res
}
