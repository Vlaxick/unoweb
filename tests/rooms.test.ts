import test from 'node:test'
import assert from 'node:assert/strict'
import { botMove, defaultDeck, move, round } from '../shared/game'
import { execute, view, find, type Repository } from '../shared/rooms'
import type { Room } from '../shared/model'

function memory(): Repository {
  const rooms = new Map<string, Room>()
  return {
    async read(code) {
      return structuredClone(rooms.get(code) ?? null)
    },
    async save(r, prior) {
      if ((rooms.get(r.code)?.version ?? 0) !== prior) return false
      if (!r.owner) rooms.delete(r.code)
      else rooms.set(r.code, structuredClone(r))
      return true
    },
  }
}
const create = {
  type: 'create',
  deckId: defaultDeck.id,
  profile: { name: 'Тарас', face: 4 },
  capacity: 6,
} as const
const guest = { name: 'Оля', face: 5 }
test('only the owner can manage seats and a new deal clears past moves', async () => {
  const repo = memory()
  await assert.rejects(execute(repo, 'a', { ...create, deckId: 'missing' }))
  const { code } = await execute(repo, 'a', create)
  await assert.rejects(execute(repo, 'a', { type: 'start', code }))
  await execute(repo, 'b', { type: 'join', code, profile: guest })
  await assert.rejects(execute(repo, 'b', { type: 'bot', code }))
  for (let i = 0; i < 4; i++) await execute(repo, 'a', { type: 'bot', code })
  await assert.rejects(execute(repo, 'a', { type: 'bot', code }))
  await execute(repo, 'a', { type: 'remove', code, seat: 5 })
  const r = await execute(repo, 'a', { type: 'start', code })
  await assert.rejects(execute(repo, 'c', { type: 'join', code, profile: guest }), /триває/)
  assert.equal(r.deal, r.version)
  const m = await execute(repo, 'a', {
    type: 'move',
    code,
    version: r.version,
    ids: botMove(r.match!).map((c) => c.id),
    color: 'red',
  })
  assert.equal(m.deal, r.deal)
  await execute(repo, 'a', { type: 'back', code })
  const next = await execute(repo, 'a', { type: 'start', code })
  assert.notEqual(next.deal, r.deal)
  assert.equal(next.last, null)
  assert.equal(next.deal, view(next, 'b').deal)
})
test('leaving a full table retains distinct portraits, transfers ownership and cleans up', async () => {
  const repo = memory(),
    { code } = await execute(repo, 'a', create)
  await execute(repo, 'b', { type: 'join', code, profile: guest })
  for (let i = 0; i < 4; i++) await execute(repo, 'a', { type: 'bot', code })
  await execute(repo, 'a', { type: 'start', code })
  const r = await execute(repo, 'a', { type: 'leave', code })
  assert.equal(new Set(r.players.map((p) => p.face)).size, 6)
  assert.equal(r.owner, 'b')
  assert.throws(() => view(r, 'a'))
  await execute(repo, 'b', { type: 'leave', code })
  assert.equal(await repo.read(code), null)
})
test('reject illegal series atomically and share valid series in order', async () => {
  const repo = memory(),
    { code } = await execute(repo, 'a', create)
  await execute(repo, 'b', { type: 'join', code, profile: guest })
  const r = await execute(repo, 'a', { type: 'start', code })
  r.match = round('sevens', 2)
  await repo.save(r, r.version)
  const [red, blue, green, , copy] = r.match.hands[0]
  const q = { type: 'move', code, version: r.version, ids: [red.id, blue.id, copy.id] } as const
  await assert.rejects(execute(repo, 'a', { ...q, ids: [...q.ids] }))
  assert.deepEqual(await find(repo, code), r)
  const after = view(await execute(repo, 'a', { ...q, ids: [red.id, blue.id, green.id] }), 'b')
  assert.deepEqual(after.last?.cards, [red, blue, green])
  assert.equal(after.table?.color, 'green')
  assert.equal(after.table?.turn, 1)
})
test('complete deals at every table size using the same bot and player commands', async () => {
  const repo = memory()
  for (let n = 2; n <= 6; n++) {
    let r = await execute(repo, 'a', { ...create, capacity: n, practice: n > 2 })
    const code = r.code
    while (r.players.length < n) r = await execute(repo, 'a', { type: 'bot', code })
    r = await execute(repo, 'a', { type: 'start', code })
    assert.ok(r.match!.hands.every((h) => h.length === 6))
    for (let i = 0; i < 1000 && r.match!.winner === null; i++) {
      const m = r.match!,
        version = r.version
      r = r.players[m.turn].bot
        ? await execute(repo, '', { type: 'auto', code, version })
        : await execute(repo, 'a', {
            type: 'move',
            code,
            version,
            ids: botMove(m).map((c) => c.id),
            color: 'red',
          })
    }
    const m = r.match!
    assert.notEqual(m.winner, null)
    assert.equal(new Set([...m.hands.flat(), ...m.deck, ...m.pile].map((c) => c.id)).size, 92)
  }
})
test('in a duel reverse gives another turn', () => {
  const r = round('shuffle', 2)
  const c = { id: 999, kind: 'reverse', file: 'red-reverse', suit: r.color }
  r.hands[0].push(c)
  move(r, [c])
  assert.equal(r.turn, 0)
})
test('hide the cards drawn by a rival', async () => {
  const repo = memory(),
    { code } = await execute(repo, 'a', create)
  await execute(repo, 'b', { type: 'join', code, profile: guest })
  const r = await execute(repo, 'a', { type: 'start', code })
  const m = (r.match = round('intro', 2))
  r.last = move(m, [m.hands[0][4]])
  assert.deepEqual(view(r, 'a').last?.drawn, [null, null])
  assert.deepEqual(view(r, 'b').last?.drawn, m.hands[1].slice(-2))
})
test('lobby deck voting uses majority, breaks ties to host, recalculates on leave and guards pocket privacy', async () => {
  const repo = memory()
  const { code } = await execute(repo, 'a', { ...create, deckId: 'wave', capacity: 4 })
  await execute(repo, 'b', { type: 'join', code, profile: guest })
  await execute(repo, 'c', { type: 'join', code, profile: { name: 'Макс', face: 2 } })

  // Tie (a: wave, b: vyr) -> host 'a' wins!
  let r = await execute(repo, 'b', { type: 'vote', code, deckId: 'vyr' })
  assert.equal(r.deckId, 'wave')

  // Majority (a: wave, b: vyr, c: vyr) -> vyr wins!
  r = await execute(repo, 'c', { type: 'vote', code, deckId: 'vyr' })
  assert.equal(r.deckId, 'vyr')

  // Host leaves -> b becomes host, majority still vyr; b switches to wave -> tie, b (new host) wins!
  await execute(repo, 'a', { type: 'leave', code })
  r = await execute(repo, 'b', { type: 'vote', code, deckId: 'wave' })
  assert.equal(r.deckId, 'wave')
  await execute(repo, 'b', { type: 'vote', code, deckId: 'vyr' })

  // Start deals the voted Vyr deck (7 cards each) and blocks voting during play.
  r = await execute(repo, 'b', { type: 'start', code })
  assert.equal(r.deckId, 'vyr')
  assert.ok(r.match!.hands.every((h) => h.length === 7))
  await assert.rejects(execute(repo, 'b', { type: 'vote', code, deckId: 'wave' }))

  // Pocket privacy: only owner sees card id; rival only sees boolean flag.
  const secretCard = r.match!.hands[0][0]
  r.match!.vortex!.pockets[0] = secretCard.id
  assert.equal(view(r, 'b').table?.vortex?.pocket, secretCard.id)
  assert.equal(view(r, 'c').table?.vortex?.pocket, null)
  assert.deepEqual(view(r, 'c').table?.vortex?.pocketed, [true, false])
})
