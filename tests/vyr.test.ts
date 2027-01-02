import test from 'node:test'
import assert from 'node:assert/strict'
import { botChoice, botMove, canAdd, move, round, topCard } from '../shared/game'
import { eligibleSwapTargets } from '../shared/vyr'
import manifest from '../assets/decks/vyr/deck.json' with { type: 'json' }

test('vyr manifest matches 100 cards and all deals conserve every card', () => {
  const files = manifest.faces.flatMap((c) => Array(c.copies).fill(c.file)).sort()
  assert.equal(files.length, 100)
  for (const seats of [2, 3, 4, 5, 6]) {
    for (let n = 0; n < 10; n++) {
      const r = round('shuffle', seats, 'vyr')
      assert.ok(r.hands.every((h) => h.length === 7))
      assert.equal(r.vortex?.threshold, seats + 2)
      const all = () => [...r.hands.flat(), ...r.pile, ...r.deck]
      assert.deepEqual(
        all()
          .map((c) => c.file + '.webp')
          .sort(),
        files,
      )
      for (let t = 0; r.winner === null && t < 1500; t++) {
        const cards = botMove(r)
        move(r, cards, botChoice(r, cards))
        assert.equal(new Set(all().map((c) => c.id)).size, 100)
        assert.ok(topCard(r))
      }
      assert.notEqual(r.winner, null)
    }
  }
})

test('magnet allows attaching one number of any color and charges +2', () => {
  const r = round('intro', 4, 'vyr')
  const mag = r.hands[0].find((c) => c.kind === 'magnet')!
  const greenNum = r.deck.find((c) => c.suit === 'green' && +c.kind > 0)!
  const yellowNum = r.deck.find((c) => c.suit === 'yellow' && +c.kind > 0)!
  const pocket = r.hands[0].find((c) => c.kind === 'pocket')!
  r.hands[0].push(greenNum, yellowNum)
  assert.equal(canAdd(r, [mag], greenNum), true)
  assert.equal(canAdd(r, [mag], pocket), false)
  assert.equal(canAdd(r, [mag, greenNum], yellowNum), false)

  // Reject Magnet + 2 numbers atomically.
  const before = structuredClone(r)
  assert.throws(() => move(r, [mag, greenNum, yellowNum]))
  assert.deepEqual(r, before)

  r.vortex!.charge = 3
  move(r, [mag, greenNum])
  assert.equal(r.color, 'green')
  assert.equal(r.pile.at(-1)?.id, greenNum.id)
  assert.equal(r.vortex!.charge, 5)
  assert.equal(r.vortex!.armed, false)

  // Magnet alone also charges +2 and arms Vortex at threshold.
  const r2 = round('intro', 4, 'vyr')
  const mag2 = r2.hands[0].find((c) => c.kind === 'magnet')!
  assert.equal(r2.vortex!.charge, 4)
  move(r2, [mag2])
  assert.equal(r2.vortex!.charge, 6)
  assert.equal(r2.vortex!.armed, true)
})

test('pocket protects one card from carousel, swap and vortex and rejects invalid ids', () => {
  const r = round('intro', 4, 'vyr')
  const pocket = r.hands[0].find((c) => c.kind === 'pocket')!
  r.color = pocket.suit!
  const keep = r.hands[0][0]
  assert.throws(() => move(r, [pocket], { pocket: 99999 }))
  move(r, [pocket], { pocket: keep.id })
  assert.equal(r.vortex!.pockets[0], keep.id)
  assert.equal(r.vortex!.charge, 5)

  // Carousel must never move seat 0's pocketed card.
  for (let i = 0; i < 20; i++) {
    const copy = structuredClone(r)
    copy.turn = 0
    const idx = copy.deck.findIndex((c) => c.kind === 'carousel' && c.suit === copy.color)
    const [carousel] = copy.deck.splice(idx, 1)
    copy.hands[0].push(carousel)
    move(copy, [carousel])
    assert.ok(copy.hands[0].some((c) => c.id === keep.id))
    assert.equal(copy.hands.flat().length + copy.pile.length + copy.deck.length, 100)
  }

  // Playing the pocketed card itself clears the pocket.
  r.turn = 0
  r.color = keep.suit!
  move(r, [keep])
  assert.equal(r.vortex!.pockets[0], null)
})

test('swap enforces delta <= 2 free cards, preserves pockets and allows skipping exchange', () => {
  const r = round('shuffle', 3, 'vyr')
  const swapCard = r.deck.find((c) => c.kind === 'swap' && c.suit === r.color)!
  r.hands[0] = [swapCard, ...r.hands[0].slice(0, 4)] // 4 free after playing swap
  r.hands[1] = r.hands[1].slice(0, 6) // 6 free -> eligible (diff 2)
  r.hands[2] = r.hands[2].slice(0, 1) // 1 free -> ineligible (diff 3)
  assert.deepEqual(eligibleSwapTargets(r, 0, [swapCard]), [1])
  assert.throws(() => move(r, [swapCard], { target: 2 }))

  // Pocket seat 1's card -> seat 1 has 5 free -> diff 1 -> still eligible, pocket stays!
  const kept1 = r.hands[1][0]
  r.vortex!.pockets[1] = kept1.id
  const copy = structuredClone(r)
  const ev = move(copy, [copy.hands[0][0]], { target: 1 })
  assert.equal(ev.vortex?.kind, 'swap')
  assert.ok(copy.hands[1].some((c) => c.id === kept1.id))
  assert.equal(copy.hands[0].length, 5) // took 5 free from seat 1
  assert.equal(copy.hands[1].length, 5) // 1 kept + 4 free from seat 0

  // Optional skip (no target) still works and adds +1 charge.
  const ev2 = move(r, [swapCard])
  assert.equal(ev2.vortex, undefined)
  assert.equal(r.vortex!.charge, 1)
})

test('storm, calm, two-vortex cap and exact 14-card redistribution match spec', () => {
  const r = round('shuffle', 4, 'vyr')
  const storm = r.deck.find((c) => c.kind === 'storm')!
  const storm2 = r.deck.find((c) => c.kind === 'storm' && c.id !== storm.id)!
  const calm = r.deck.find((c) => c.kind === 'calm')!
  r.hands[0].push(storm)
  r.hands[1].push(calm)
  r.hands[2].push(storm2)

  move(r, [storm], { color: 'blue' })
  assert.equal(r.vortex!.armed, true)
  assert.equal(r.vortex!.charge, 6)
  assert.equal(r.turn, 1)

  // Calm cancels the armed Vortex without increasing count.
  const evCalm = move(r, [calm], { color: 'green' })
  assert.equal(evCalm.vortex?.kind, 'calm')
  assert.equal(r.vortex!.armed, false)
  assert.equal(r.vortex!.charge, 0)
  assert.equal(r.vortex!.count, 0)

  // Exact spec example: 14 cards across 4 seats after responder plays (seat 0 responds, seat 1 starts).
  const spec = round('shuffle', 4, 'vyr')
  const all = [...spec.hands.flat(), ...spec.deck]
  let idx = 0
  const take = (n: number) => all.slice(idx, (idx += n))
  const playCard = { id: 900, suit: spec.color, kind: '1', file: `${spec.color}-1` }
  spec.hands = [[playCard, ...take(2)], take(5), take(4), take(3)] // after seat 0 plays: 2, 5, 4, 3 = 14
  spec.vortex = {
    charge: 6,
    threshold: 6,
    count: 0,
    armed: true,
    pockets: [null, spec.hands[1][0].id, null, null],
  }
  const pocketId = spec.hands[1][0].id
  const evVortex = move(spec, [playCard])
  assert.equal(evVortex.vortex?.kind, 'vortex')
  assert.equal(spec.turn, 1)
  assert.deepEqual(
    spec.hands.map((h) => h.length),
    [3, 4, 4, 3], // start at seat 1: [1]=4, [2]=4, [3]=3, [0]=3
  )
  assert.ok(spec.hands[1].some((c) => c.id === pocketId))
  assert.deepEqual(spec.vortex!.pockets, [null, null, null, null])
  assert.equal(spec.vortex!.count, 1)
  assert.equal(spec.vortex!.threshold, 8) // raised from 6 to 8

  // After 2nd Vortex, Storm & Calm only change color.
  spec.vortex!.count = 2
  spec.vortex!.charge = 0
  spec.vortex!.armed = false
  const s3 = spec.deck.find((c) => c.kind === 'storm')!
  spec.hands[1].push(s3)
  move(spec, [s3], { color: 'yellow' })
  assert.equal(spec.color, 'yellow')
  assert.equal(spec.vortex!.armed, false)
  assert.equal(spec.vortex!.charge, 0)
})

test('winning move beats an armed Vortex', () => {
  const r = round('shuffle', 2, 'vyr')
  const last = { id: 999, suit: r.color, kind: '5', file: `${r.color}-5` }
  r.hands[0] = [last]
  r.vortex = { charge: 4, threshold: 4, count: 0, armed: true, pockets: [null, null] }
  const ev = move(r, [last])
  assert.equal(r.winner, 0)
  assert.equal(r.vortex!.armed, false)
  assert.equal(ev.vortex, undefined)
})
