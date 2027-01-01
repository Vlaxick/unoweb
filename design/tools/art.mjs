import { readFileSync } from 'node:fs'
import { create } from 'fontkit'
import woff2 from 'wawoff2'

const fonts = []
for (const name of ['latin', 'cyrillic']) {
  const bytes = readFileSync(new URL('../../assets/fonts/' + name + '.woff2', import.meta.url))
  fonts.push(create(Buffer.from(await woff2.decompress(bytes))))
}
export const ink = '#151632', ivory = '#fff6dd', gold = '#ffca29'
export const suits = {
  red:    ['#f33332','#ba1426','#ff7245','#831227','<circle r="21"/>'],
  blue:   ['#0874ec','#2037bd','#2bcfff','#0d2675','<path d="M0 -26 23 0 0 26 -23 0Z"/>'],
  green:  ['#00ad75','#007052','#6be55e','#004530','<rect x="-20" y="-20" width="40" height="40" rx="4"/>'],
  yellow: ['#ffc31b','#f68611','#ffe644','#a04113','<path d="M0 -24 25 19 -25 19Z"/>'],
  black:  ['#28234a','#0c112b','#675daf','#07091e','']
}
export const kinds = ['1','2','3','4','5','6','7','8','boost','reverse','plus2']
const labels = {boost:'РИВОК', reverse:'РОЗВОРОТ', plus2:'ВАНТАЖ', prism:'ПРИЗМА'}
export const group = (transform, body, attrs='') => '<g transform="'+transform+'" '+attrs+'>'+body+'</g>'
export const svg = (w,h,body) => Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'" viewBox="0 0 '+w+' '+h+'">'+body+'</svg>')
const path = (d,fill,attr='') => '<path d="'+d+'" fill="'+fill+'" '+attr+'/>'
const line = (d,color,width,opacity=1) => path(d,'none','stroke="'+color+'" stroke-width="'+width+'" opacity="'+opacity+'"')
export const twice = item => item + group('rotate(180 300 450)',item)
const faceCache = new Map()

// Centre the actual ink bounds, so signs and digits share an optical centre.
export function type(str,width,height,spacing=0,weight=900) {
  const key = [str,width,height,spacing,weight].join('/')
  if (faceCache.has(key)) return faceCache.get(key)
  let x=0, left=Infinity, right=-Infinity, low=Infinity, high=-Infinity, paths=''
  for (const char of str) {
    const code=char.codePointAt(0)
    const font=fonts.find(f=>f.hasGlyphForCodePoint(code))
    if(!font) throw Error('Missing glyph '+char)
    const glyph=font.getVariation({wght:weight}).glyphForCodePoint(code)
    const box=glyph.bbox
    if(char!==' ') {
      left=Math.min(left,x+box.minX)
      right=Math.max(right,x+box.maxX)
      low=Math.min(low,box.minY)
      high=Math.max(high,box.maxY)
      paths+=group('translate('+x+' 0)','<path d="'+glyph.path.toSVG()+'"/>')
    }
    x+=glyph.advanceWidth+spacing
  }
  const out=group('scale('+width/(right-left)+' '+(-height/(high-low))+') translate('+(-(left+right)/2)+' '+(-(low+high)/2)+')',paths)
  faceCache.set(key,out)
  return out
}
const color=(shape,fill)=>group('',shape,'fill="'+fill+'"')
export function logo(width, main=ivory,accent=gold) {
  return group('scale('+width/500+') skewX(-12)',
    group('translate(-33 0)',color(type('ВЖУХ',428,139,-38),main))+
    group('translate(216 0)',color(type('!',62,140),accent)))
}
const spark=path('M0 -42 Q4 -4 30 0 Q4 4 0 42 Q-4 4 -30 0 Q-4 -4 0 -42Z',ivory)
function symbol(kind,small=false) {
  if(kind==='boost') return '<path d="M-28 -182H122L34 -41H142L-86 193L-36 37H-143Z"/>'
  if(kind==='reverse'){
    const bend='<path d="M-150 4V-68Q-150-146-65-146H20V-195L151-103 20-12V-61H-43Q-72-61-72-32V-6Z"/>'
    return group('rotate(-14)',bend+group('rotate(180)',bend))
  }
  if(kind==='prism'){
    return Object.values(suits).slice(0,4).map(([base],i)=>
      group('rotate('+i*90+')',path('M-8-188 Q-26-52-188-8H-8Z',base,'stroke="'+ivory+'" stroke-width="8" stroke-linejoin="round"'))).join('')
  }
  if(kind==='plus2') return type('+2',small?390:382,small?290:247,-24)
  const digit=type(kind,kind==='1'?192:271,kind==='6'?312:355)
  return kind==='6'?group('translate(0 -19)',digit)+'<rect transform="scale(.42)" x="-245" y="360" width="490" height="60" rx="20"/>':digit
}
function symbolInk(kind,small,dark) {
  const s=symbol(kind,small)
  if(kind==='prism')return path('M0 -216Q30 -33 216 0Q30 33 0 216Q-30 33-216 0Q-30-33 0-216Z',ink,'stroke="'+ink+'" stroke-width="18" stroke-linejoin="round"')+s
  const outline=kind==='boost'||kind==='reverse'?16:48
  // Font contours are expressed in 1000 units per em, icons in artboard units.
  const layer=(x,y,fill,sw=0)=>group('translate('+x+' '+y+')',s,
    'fill="'+fill+'" stroke="'+ink+'" stroke-linejoin="round" stroke-width="'+sw+'"')
  return group('skewX(-10)',(small?'':layer(13,25,dark,outline)+layer(9,17,ink,outline))+
    layer(0,0,ink,small?outline*1.25:outline)+layer(0,0,ivory))
}
const frame='<rect x="1" y="1" width="598" height="898" rx="43" fill="'+ivory+'"/>'
const field='<rect x="24" y="24" width="552" height="852" rx="26"/>'
const defs='<defs><clipPath id="field">'+field+'</clipPath></defs>'
const signature = group('translate(493 74) rotate(-6)',logo(101))
const edge='<rect x="34" y="34" width="532" height="832" rx="18" fill="none" stroke="'+ivory+'" opacity=".62" stroke-width="2"/>'
const stripes='M-95 624 C145 632 105 304 337 257 S544 145 652 -42'
function swoosh(palette,prism) {
  const [,mid,light,deep]=palette
  const tracks=prism ? [[298,ink],[265,'#ff423b'],[214,gold],[161,'#04b77c'],[108,'#1087fe'],[55,deep]]:
    [[328,mid],[264,deep],[231,mid],[216,deep],[155,light],[92,mid],[61,deep]]
  return twice(tracks.map(([w,c])=>line(stripes,c,w)).join('')+
    line(stripes,ivory,12,.95)+line('M-60 399Q79 375 140 260T504 0',ivory,2,.65))
}
function back() {
  const rainbow=['#f23b36',gold,'#00b97c','#188af7']
  const bands=rainbow.map((c,i)=>line('M-60 304 Q189 304 300 130 T670 -50',c,244-i*54)).join('')
  const star=Array.from({length:38},(_,i)=>group('rotate('+i*360/38+')',
    path('M-2 -82L-6 -442H6L2 -82Z',ivory,'opacity=".11"'))).join('')
  const ornament=group('translate(90 98) scale(.33)',color(symbol('boost'),ivory))
  return color(field,ink)+'<g clip-path="url(#field)">'+group('translate(300 450)',star)+
    twice(bands+ornament+group('translate(469 294) scale(.82)',spark))+
    group('translate(300 450) rotate(-12)',group('translate(0 14)',logo(434,'#f33c35','#f33c35'))+logo(434))+'</g>'
}
export function artwork(suit,kind) {
  if(kind==='back')return svg(600,900,defs+frame+back()+edge)
  const palette=suits[suit]
  const [base,,light,deep,mark]=palette
  const prism=kind==='prism'
  const corner=group('translate(97 108) scale('+(kind==='plus2' ? .257 : kind==='reverse' ? .26 : .3)+')',symbolInk(kind,true,deep))+
    group('translate(95 201)',mark,'fill="'+ivory+'" stroke="'+ink+'" stroke-width="5" stroke-linejoin="round"')
  const legend=labels[kind]?group('translate(300 82)',type(labels[kind],labels[kind].length*16,18,100,900),'fill="'+(suit==='yellow'?ink:ivory)+'"'):''
  const detail=group('translate(490 228) scale(.79)',spark)+group('translate(453 204) scale(.32)',spark)
  const print='<g clip-path="url(#field)">'+swoosh(palette,prism)+
    twice(detail+signature+corner+legend)+group('translate(296 441)',symbolInk(kind,false,deep))+'</g>'
  return svg(600,900,defs+frame+color(field,base)+print+edge)
}
