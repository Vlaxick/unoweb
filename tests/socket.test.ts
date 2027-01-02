import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { io, type Socket } from 'socket.io-client'
import { database } from '../server/db'
import { attach } from '../server/socket'
import { defaultDeck, legal } from '../shared/game'
import type { Request, Snapshot, Reply } from '../shared/model'

test(
  'Socket.IO clients share a table, retain private hands and resume their own seat',
  { timeout: 30000 },
  async (t) => {
    const db = await database('', 'memory://'),
      http = createServer(),
      stop = attach(http, db.repo)
    const clients: Socket[] = []
    t.after(async () => {
      for (const c of clients) c.disconnect()
      await stop()
      await db.close()
    })
    http.listen(0, '127.0.0.1')
    await once(http, 'listening')
    const addr = http.address()
    assert.ok(addr && typeof addr !== 'string')
    const url = 'http://127.0.0.1:' + addr.port
    function connect(id: string) {
      const s = io(url, { auth: { key: id.repeat(48) }, forceNew: true, reconnection: false })
      clients.push(s)
      return s
    }
    async function send(s: Socket, q: Request) {
      const r: Reply<Snapshot> = await s.timeout(3500).emitWithAck('action', q)
      if ('error' in r) throw Error(r.error)
      return r.value
    }
    const a = connect('a'),
      b = connect('b')
    const { code } = await send(a, {
      type: 'create',
      deckId: defaultDeck.id,
      capacity: 2,
      profile: { name: 'Оля', face: 0 },
    })
    await send(b, { type: 'join', code, profile: { name: 'Тарас', face: 1 } })
    await assert.rejects(send(b, { type: 'start', code }))
    const first = new Promise<Snapshot>((resolve) => b.once('snapshot', resolve))
    const start = await send(a, { type: 'start', code }),
      other: Snapshot = await first
    assert.equal(other.me, 1)
    assert.deepEqual(other.table?.pile, start.table?.pile)
    assert.ok(!('hands' in other.table!) && !('deck' in other.table!) && !('key' in other.players[0]))
    const hand = start.table!.hand
    assert.ok(hand.every((c) => other.table!.hand.every((x) => x.id !== c.id)))
    const card = hand.find((c) => legal(start.table!, c))
    const q = {
      type: 'move' as const,
      code,
      version: start.version,
      ids: card ? [card.id] : [],
      color: 'red',
    }
    await assert.rejects(send(b, q))
    await assert.rejects(send(a, { ...q, ids: [other.table!.hand[0].id] }))
    const both = await Promise.allSettled([send(a, q), send(a, q)])
    assert.equal(both.filter((r) => r.status === 'fulfilled').length, 1)
    await assert.rejects(send(a, q))
    const received = new Promise((resolve) => b.once('message', resolve))
    await a.timeout(2500).emitWithAck('chat', 6)
    assert.deepEqual(await received, { code, seat: 0, deal: start.deal, index: 6 })
    b.disconnect()
    await assert.rejects(send(connect('c'), { type: 'resume', code }))
    const resume = await send(connect('b'), { type: 'resume', code })
    assert.equal(resume.me, 1)
    assert.equal(resume.version, start.version + 1)
    assert.deepEqual(resume.table?.hand.slice(0, 6), other.table?.hand)

    // Vote for Vyr deck and start a second deal across both live Socket.IO clients.
    const c = connect('a'),
      d = connect('b')
    const room2 = await send(c, {
      type: 'create',
      deckId: 'wave',
      capacity: 2,
      profile: { name: 'Іра', face: 2 },
    })
    await send(d, { type: 'join', code: room2.code, profile: { name: 'Лев', face: 3 } })
    const voted = await send(c, { type: 'vote', code: room2.code, deckId: 'vyr' })
    assert.equal(voted.deckId, 'vyr')
    const vyrStart = await send(c, { type: 'start', code: room2.code })
    assert.equal(vyrStart.deckId, 'vyr')
    assert.equal(vyrStart.table?.hand.length, 7)
    assert.equal(vyrStart.table?.vortex?.threshold, 4)
  },
)
