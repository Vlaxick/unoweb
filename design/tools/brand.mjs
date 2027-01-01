// Original lettering for ВЖУХ! The full lockup, compact wordmark and app icon
// share contours, but omit details at different viewing distances.
import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const night = '#16142d', paper = '#fff7db', yellow = '#ffce24'
const red = '#f53b29', cherry = '#bd1e32'
export const motto = 'Хто тут казав «на одну»?'

const path = (d,fill=night) => '<path d="'+d+'" fill="'+fill+'"/>'
const line = (d,stroke,width) => '<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'"/>'
const group = (transform,inside) => '<g transform="'+transform+'">'+inside+'</g>'
const sparkle = (x,y,scale,fill) => group('translate('+x+' '+y+') scale('+scale+')',
  path('M0 -40Q4 -5 31 0Q5 4 0 40Q-5 4 -31 0Q-4 -5 0 -40Z',fill))

// Each letter has its own cap height, angle, baseline and terminal cuts.
// The lower arm of У dips between Ж and Х.
const letters = [
  'M6 19Q45 5 96 5C168 5 187 67 136 105C193 122 174 207 102 220Q55 229 5 227Q-2 227 -1 218L0 29Q0 21 6 19Z '+
  'M63 53L62 92C116 89 118 42 63 53Z M61 132L60 176C130 174 124 125 61 132Z',
  'M161 32L219 21Q224 20 226 27L252 98 251 14Q251 8 258 8L307 4Q314 4 314 11L311 94 348 19Q350 15 355 15L409 17Q416 17 412 25L358 111 413 196Q418 204 409 206L354 217Q348 218 345 212L310 136 311 206Q311 211 305 211L253 212Q248 212 248 205L251 137 217 218Q215 223 209 222L151 213Q145 212 149 205L201 119 157 41Q152 33 161 32Z',
  'M405 15L467 8Q474 7 475 15L494 99Q519 49 531 12Q533 6 541 7L594 15Q601 16 597 24L522 177C500 222 464 247 401 251Q393 252 392 244L385 199Q384 192 392 192Q432 191 448 170L400 24Q397 16 405 15Z',
  'M588 28L649 20Q655 19 657 25L679 81 710 16Q713 10 720 11L778 15Q786 16 781 24L712 123 759 211Q763 219 756 220L698 229Q691 230 689 223L662 161 627 220Q624 225 618 224L556 214Q549 213 554 206L623 115 583 36Q580 29 588 28Z'
]
const bang = 'M793 -4Q795 -10 802 -11L886 -24Q895 -26 890 -17L843 64 876 58Q884 56 879 65L803 162Q800 167 795 166L765 162Q759 161 762 154L791 99 758 104Q751 105 754 97Z M812 208C809 234 790 245 762 239C739 234 740 210 752 193C768 171 817 174 812 208Z'
const contours = [...letters,bang]
const spacing = [0, 10, 16, 24, 40]
const face = (d,fill,stroke,width) =>
  '<path d="'+d+'" fill-rule="evenodd" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+width+'"/>'

function lettering(detail){
  const out = []
  for(const [i,d] of contours.entries()){
    const bolt=i===4
    const layer = []
    if(!detail){
      out.push(group('translate('+spacing[i]+' 0)',face(d,bolt?yellow:paper,night,12)))
      continue
    }
    // Keep the navy keyline uninterrupted on the side facing the next letter.
    layer.push(group('translate(-4 18)',face(d,night,night,25)))
    layer.push(group('translate(-3 15)',face(d,cherry,cherry,10)))
    layer.push(group('translate(-2 11)',face(d,red,red,11)))
    layer.push(face(d,bolt?'url(#lightning)':'url(#vanilla)',night,11))
    out.push(group('translate('+spacing[i]+' 0)',layer.join('')))
  }
  if(detail)out.push(
    line('M14 62L14 34Q47 22 71 22M278 54V23L302 19M437 29L475 23M633 41L665 36', '#fff', 8),
    group('translate('+spacing[4]+' 0)',path('M801 4L871 -10 810 16 779 73Z','#fffce4')))
  return group('translate(280 135) rotate(-6) skewX(-11)',out.join(''))
}
const gradients = `<defs>
  <linearGradient id="vanilla" x2=".16" y2="1">
    <stop stop-color="#fff6e1"/><stop offset=".72" stop-color="#fff7df"/>
    <stop offset=".725" stop-color="#ffe3aa"/><stop offset="1" stop-color="#ffd286"/>
  </linearGradient>
  <linearGradient id="lightning" x2=".1" y2="1">
    <stop stop-color="#fff589"/><stop offset=".34" stop-color="#ffda29"/>
    <stop offset=".78" stop-color="#ffbe12"/><stop offset=".785" stop-color="#ff9218"/>
  </linearGradient>
</defs>`

function portrait(simple=false){
  const card='<rect width="206" height="272" rx="28" fill="'+paper+'" stroke="'+night+'" stroke-width="14"/>'+
    '<rect x="15" y="15" width="176" height="242" rx="17" fill="'+red+'"/>'
  const eyes='<ellipse cx="82" cy="103" rx="16" ry="32" fill="'+night+'" transform="rotate(8 82 103)"/>'+
    '<ellipse cx="87" cy="90" rx="5" ry="10" fill="'+paper+'"/>'+
    line('M123 114Q134 89 158 92',night,14)
  const brow=line('M61 63Q68 54 82 55',night,6)
  const smile=path('M53 133Q102 162 161 135C151 210 68 217 53 133Z')+
    path('M84 178Q107 160 133 173Q107 194 84 178Z','#ff8690')+
    line('M47 142L59 126',night,9)
  const cheeks=line('M39 112l-4 8m16-6-4 8M162 119l-4 8m15-7-4 8','#ff9a77',6)
  const pip=path('M34 30h25L44 49h12L25 78l10-23H24Z',paper)
  return card+(simple?'':pip+group('rotate(180 103 136)',pip)+cheeks+brow)+eyes+smile
}

function mascot(){
  const cards=['#147af7','#13ba7d'].map((fill,i)=>
    group(i?'translate(47 114) rotate(-22)':'translate(5 180) rotate(-38)',
      '<rect width="158" height="212" rx="23" stroke="'+night+'" stroke-width="13" fill="'+paper+'"/>'+
      '<rect x="13" y="13" width="132" height="186" rx="12" fill="'+fill+'"/>')).join('')
  return cards+group('translate(73 50) rotate(-12)',portrait())
}
function badge(){
  const trail=path('M120 406Q555 317 1041 304Q794 341 683 403L739 359Q458 383 195 448Z',night)+
    path('M152 409Q555 328 969 314Q830 334 722 376L761 351Q458 375 196 439Z',yellow)
  const accents=sparkle(377,66,1,yellow)+sparkle(436,41,.46,paper)+sparkle(1049,371,.85,paper)+
    sparkle(1092,336,.39,yellow)
  return trail+mascot()+lettering(true)+accents
}
const style='stroke-linecap="round" stroke-linejoin="round"'
const wrap=(view,body,title)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view+'" '+style+' role="img"><title>'+title+'</title>'+body+'</svg>\n'

export const mainMark=wrap('-10 -10 1250 475',gradients+badge(),'ВЖУХ!')
const appIcon=wrap('-3 -3 271 318',group('translate(9 47) rotate(-11) scale(.98)',portrait(true)),'ВЖУХ!')
export const emblem=(width)=>group('scale('+width/1250+') translate(-615 -227.5)','<g '+style+'>'+gradients+badge()+'</g>')

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const dir=new URL('../../assets/brand/',import.meta.url)
  await mkdir(dir,{recursive:true})
  await writeFile(new URL('vzhukh.svg',dir),mainMark)
  await writeFile(new URL('stamp.svg',dir),wrap('238 -12 994 397',lettering(false),'ВЖУХ!'))
  await writeFile(new URL('card.svg',dir),appIcon)
  await sharp(Buffer.from(mainMark),{density:144}).resize(2000).png().toFile(fileURLToPath(new URL('vzhukh.png',dir)))
  await sharp(Buffer.from(appIcon)).resize(128,128,{fit:'contain',background:'#00000000'}).png().toFile(fileURLToPath(new URL('icon.png',dir)))
}
