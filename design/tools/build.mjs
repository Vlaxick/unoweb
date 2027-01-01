import { writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { artwork, kinds, suits } from './art.mjs'
import { printCard } from './material.mjs'

const folder=fileURLToPath(new URL('../../assets/decks/pererva/',import.meta.url))
await mkdir(folder,{recursive:true})
const cards=Object.keys(suits).filter(s=>s!=='black').flatMap(s=>kinds.map(k=>[s,k]))
cards.push(['black','prism'],['black','back'])
const entries=[]
for(const [suit,kind] of cards) {
  const name=(suit==='black'?'':suit+'-')+kind+'.webp'
  const image=await printCard(artwork(suit,kind),entries.length+975)
  await writeFile(folder+name,image)
  entries.push({suit: suit==='black'?null:suit,kind,file:name,copies:kind==='prism'?4:kind==='back'?0:2})
}
const deck={name:'Перерва',width:600,height:900,back:entries.pop().file,faces:entries}
if(deck.faces.length!==45||deck.faces.reduce((sum,c)=>sum+c.copies,0)!==92)throw Error('Deck size mismatch')
await writeFile(folder+'deck.json',JSON.stringify(deck,null,2)+'\n')
console.log('Built 45 faces and one back')
