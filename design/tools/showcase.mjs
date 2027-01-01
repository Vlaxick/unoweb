import sharp from 'sharp'
import { fileURLToPath } from 'node:url'
import { group, logo, type, svg, gold, ivory, ink } from './art.mjs'
import { felt } from './material.mjs'

const base=fileURLToPath(new URL('../../assets/decks/pererva/',import.meta.url))
const out=fileURLToPath(new URL('../',import.meta.url))
const transparent='#00000000'
async function place(file,x,y,width,angle) {
  const { data,info }=await sharp(base+file+'.webp').resize(width)
    .rotate(angle,{background:transparent}).png().toBuffer({resolveWithObject:true})
  const left=Math.round(x-info.width/2), top=Math.round(y-info.height/2)
  const layers=[]
  for(const [blur,dy,opacity,tint] of [[21,20,.53,'#000d14'],[5,9,.72,'#020b10'],[0,4,1,'#c6b99f']]){
    const pad=blur*3
    const mask=sharp(data).ensureAlpha().extractChannel('alpha')
    const alpha=await mask.raw().toBuffer()
    const source=sharp({create:{width:info.width,height:info.height,channels:3,background:tint}})
      .joinChannel(alpha,{raw:{width:info.width,height:info.height,channels:1}})
      .extend({top:pad,left:pad,bottom:pad,right:pad,background:transparent})
    if(blur)source.blur(blur).linear([1,1,1,opacity],[0,0,0,0])
    layers.push({input:await source.png().toBuffer(),left:left-pad,top:top+dy-pad})
  }
  return [...layers,{input:data,left,top}]
}
function poster(){
  const print=Array.from({length:24},(_,i)=>group('translate(0 '+(24-i)+')',
    logo(699,i<6?ink:'#e63b2b',i<6?ink:'#e63b2b'))).join('')
  const swash='<path fill="'+gold+'" d="M-338 157 Q-126 118 300 149L224 154Q85 142-310 172Z"/>'
  const accents='<path d="M-342-128l-53-40 9-10 49 45ZM-367-105l-57-7 3-14 56 16ZM337-139l37-56 13 9-45 51ZM361-116l57-28 4 13-59 21Z" fill="'+gold+'"/>'
  return svg(2048,956, group('translate(494 410) rotate(-7)',print+logo(699)+swash+accents)+
    group('translate(493 701)',type('Ще одну. І точно на пару.',662,59,-9,700),'fill="'+ivory+'"'))
}
await felt(2048,956).composite([{input:poster()},
  ...await place('yellow-boost',1236,513,398,-26),
  ...await place('green-reverse',1365,440,398,-10),
  ...await place('blue-plus2',1522,425,398,6),
  ...await place('red-7',1676,482,398,21)
]).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile(out+'cover.jpg')
const lineup=['red-7','yellow-boost','green-reverse','blue-plus2','prism','back']
const layers=await Promise.all(lineup.map((name,i)=>place(name,294+i%3*514,416+Math.floor(i/3)*758,464,0)))
await felt(1616,1600).composite(layers.flat()).jpeg({quality:95,chromaSubsampling:'4:4:4'}).toFile(out+'print.jpg')
console.log('Created cover and print samples')
