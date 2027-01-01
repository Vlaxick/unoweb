const test=require('node:test')
const assert=require('node:assert/strict')
const {round,move,botMove,legal,topCard}=require('../../table/round.js')
const manifest=require('../../assets/decks/pererva/deck.json')

test('demo allows a pair, but not in reverse order',()=>{
  const r=round(),[red,,blue]=r.hands[0]
  const before=JSON.stringify(r)
  assert.throws(()=>move(r,[blue,red]))
  assert.throws(()=>move(r,[]))
  assert.equal(JSON.stringify(r),before)
  move(r,[red,blue])
  assert.equal(r.color,'blue')
  assert.equal(r.turn,1)
  assert.equal(r.hands[0].length,4)
})
test('force draw and draw two',()=>{
  const r=round('draw')
  assert.ok(!r.hands[0].some(c=>legal(r,c)))
  move(r,[])
  assert.equal(r.hands[0].length,5)
  const demo=round()
  move(demo,[demo.hands[0][4]])
  assert.equal(demo.hands[1].length,7)
  assert.equal(demo.turn,1)
})
test('a prism changes color and a final action has no side effect',()=>{
  const r=round()
  const prism=r.hands[0].at(-1)
  assert.throws(()=>move(r,[prism]))
  move(r,[prism],'yellow')
  assert.equal(r.color,'yellow')
  const d=round()
  d.hands[0]=[d.hands[0][4]]
  move(d,d.hands[0])
  assert.equal(d.winner,0)
  assert.equal(d.hands[1].length,5)
})
test('reverse and boost change turn correctly',()=>{
  for(const [kind,who] of [['reverse',3],['boost',0]]){
    const r=round()
    const card={id:999,suit:'red',kind}
    r.hands[0].push(card)
    move(r,[card])
    assert.equal(r.turn,who)
  }
})
test('every scene matches the manifest and conserves all 92 cards',()=>{
  const files=manifest.faces.flatMap(c=>Array(c.copies).fill(c.file)).sort()
  for(const mode of ['shuffle','draw','intro','long']){
    for(let n=0;n<25;n++){
      const r=round(mode)
      const all=()=>[...r.hands.flat(),...r.pile,...r.deck]
      assert.deepEqual(all().map(c=>c.file+'.webp').sort(),files)
      for(let turn=0;r.winner===null&&turn<1000;turn++){
        move(r,botMove(r),'red')
        assert.equal(new Set(all().map(c=>c.id)).size,92)
        assert.ok(topCard(r))
      }
      assert.notEqual(r.winner,null)
    }
  }
})
