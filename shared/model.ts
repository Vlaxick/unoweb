export type Card = { id: number; suit: string | null; kind: string; file: string }
export type Surface = { color: string; pile: Card[]; deckId: string }
export type Round = Surface & {
  hands: Card[][]
  deck: Card[]
  turn: number
  dir: number
  winner: number | null
  passes: number
}
export type Move = { player: number; recipient: number; cards: Card[]; drawn: Card[] }
export type Deck = {
  id: string
  name: string
  art: string
  handSize: number
  suits: string[]
  cards: Card[]
  actions: Record<string, [string, string]>
  kinds: string[]
  scenes?: Partial<Record<Exclude<Scene, 'shuffle'>, { pile: string[]; hand?: string[]; sizes: number[] }>>
  opening: (c: Card) => boolean
  rules: { play: string; draw: string; actions: [string, string][]; note: string }
  legal: (table: Surface, c: Card) => boolean
  pair: (a: Card, b: Card) => boolean
  apply: (r: Round, cards: Card[], color?: string) => Move
  bot: (r: Round) => Card[]
}
export type Scene = 'shuffle' | 'intro' | 'sevens' | 'long' | 'draw'
export type Profile = { name: string; face: number }
export type Player = Profile & { bot: boolean }
export type Room = {
  code: string
  owner: string
  version: number
  deal: number
  capacity: number
  deckId: string
  practice: boolean
  players: (Player & { key: string })[]
  match: Round | null
  last: Move | null
  until: number
}
export type Table = Surface &
  Pick<Round, 'turn' | 'winner' | 'dir'> & { hand: Card[]; counts: number[]; remaining: number }
export type EventView = Omit<Move, 'drawn'> & { drawn: (Card | null)[] }
export type Snapshot = Pick<Room, 'version' | 'deal' | 'capacity' | 'code' | 'deckId' | 'practice'> & {
  players: Player[]
  me: number
  host: number
  table: Table | null
  last: EventView | null
}
export type Request =
  | { type: 'create'; profile: Profile; capacity: number; practice?: boolean; deckId: string }
  | { type: 'join'; code: string; profile: Profile }
  | { type: 'resume' | 'leave' | 'bot' | 'start' | 'back'; code: string }
  | { type: 'remove'; code: string; seat: number }
  | { type: 'move'; code: string; ids: number[]; color?: string; version: number }
export type Message = { seat: number; index: number; deal: number; code: string }
export type Info = { names: string[]; faces: number[]; capacity: number; reason: string }
export type Reply<T> = { value: T } | { error: string }
export const phrases = [
  'Привіт!',
  'Нічого собі!',
  'Гарний хід!',
  'Ну за що?',
  'Я думаю…',
  'Ще партію?',
  '😂',
  '🔥',
  '😎',
  '😭',
  '🤝',
  '👀',
]
export const demo = '247369'
export const lifetime = 3 * 60 * 60 * 1000
