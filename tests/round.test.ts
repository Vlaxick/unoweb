import test from 'node:test'
import assert from 'node:assert/strict'
import { round, move, botMove, legal, topCard } from '../shared/game'
import manifest from '../assets/decks/pererva/deck.json' with { type: 'json' }
test('demo allows a pair, but not in reverse order', () => {
  const r = round(),
    [red, , blue] = r.hands[0]
  const before = JSON.stringify(r)
  assert.throws(() => move(r, [blue, red]))
  assert.throws(() => move(r, []))
  assert.equal(JSON.stringify(r), before)
  move(r, [red, blue])
  assert.equal(r.color, 'blue')
  assert.equal(r.turn, 1)
  assert.equal(r.hands[0].length, 4)
})
test('force draw and draw two', () => {
  const r = round('draw')
  assert.ok(!r.hands[0].some((c) => legal(r, c)))
  move(r, [])
  assert.equal(r.hands[0].length, 5)
  const demo = round()
  move(demo, [demo.hands[0][4]])
  assert.equal(demo.hands[1].length, 7)
  assert.equal(demo.turn, 1)
})
test('a prism changes color and a final action has no side effect', () => {
  const r = round()
  const prism = r.hands[0].at(-1)!
  assert.throws(() => move(r, [prism]))
  move(r, [prism], 'yellow')
  assert.equal(r.color, 'yellow')
  const d = round()
  d.hands[0] = [d.hands[0][4]]
  move(d, d.hands[0])
  assert.equal(d.winner, 0)
  assert.equal(d.hands[1].length, 5)
})
test('reverse and boost change turn correctly', () => {
  for (const [kind, who] of [
    ['reverse', 3],
    ['boost', 0],
  ] as const) {
    const r = round()
    const card = { id: 999, file: 'red-' + kind, suit: 'red', kind }
    r.hands[0].push(card)
    move(r, [card])
    assert.equal(r.turn, who)
  }
})
test('every scene matches the manifest and conserves all 92 cards', () => {
  const files = manifest.faces.flatMap((c) => Array(c.copies).fill(c.file)).sort()
  for (const mode of ['shuffle', 'draw', 'intro', 'long', 'sevens'] as const) {
    for (let n = 0; n < 25; n++) {
      const r = round(mode)
      const all = () => [...r.hands.flat(), ...r.pile, ...r.deck]
      assert.deepEqual(
        all()
          .map((c) => c.file + '.webp')
          .sort(),
        files,
      )
      for (let turn = 0; r.winner === null && turn < 1000; turn++) {
        move(r, botMove(r), 'red')
        assert.equal(new Set(all().map((c) => c.id)).size, 92)
        assert.ok(topCard(r))
      }
      assert.notEqual(r.winner, null)
    }
  }
})

test('three or four sevens go down in click order and cost one turn', () => {
  for (const order of [
    [0, 2, 1],
    [0, 3, 1, 2],
  ]) {
    const r = round('sevens')
    const cards = order.map((i) => r.hands[0][i])
    const ev = move(r, cards)
    assert.deepEqual(r.pile.slice(-cards.length), cards)
    assert.deepEqual(ev.cards, cards)
    assert.equal(r.color, cards.at(-1)!.suit)
    assert.equal(r.hands[0].length, 6 - cards.length)
    assert.equal(r.turn, 1)
  }
})
test('a repeated suit, duplicate card, mixed number or illegal opener rejects the entire move', () => {
  const r = round('sevens'),
    [red, blue, green, yellow, copy, prism] = r.hands[0]
  const other = r.deck.find((c) => c.kind === '4')!
  r.hands[0].push(other)
  const before = structuredClone(r)
  for (const group of [
    [red, blue, copy],
    [red, blue, red],
    [red, blue, green, yellow, copy],
    [red, blue, prism],
    [red, blue, other],
    [blue, red, green],
    [red, blue, undefined],
  ]) {
    assert.throws(() => move(r, group as typeof r.deck), /Неможливий хід/)
    assert.deepEqual(r, before)
  }
})
test('bots can finish with a series and leave the extra copy out', () => {
  const r = round('sevens')
  const play = botMove(r)
  assert.deepEqual(
    play.map((c) => c.suit),
    ['red', 'blue', 'green', 'yellow'],
  )
  r.hands[0] = play.slice(0, 3)
  move(r, botMove(r))
  assert.equal(r.winner, 0)
  assert.equal(r.color, 'green')
  assert.equal(r.hands[0].length, 0)
})
test('action cards never form a series', () => {
  const r = round()
  const a = r.hands[0][4],
    b = r.deck.find((c) => c.file === 'blue-plus2')!
  r.hands[0].push(b)
  assert.throws(() => move(r, [a, b]))
})
