import sharp from 'sharp'
import {group,logo,svg} from './art.mjs'
import {felt} from './material.mjs'
import {fileURLToPath} from 'node:url'

const out=fileURLToPath(new URL('../../table/',import.meta.url))
const stamp=group('translate(308 139) rotate(-7)',
  Array.from({length:24},(_,i)=>group('translate(0 '+(24-i)+')',
    logo(524,i<6?'#161432':'#eb462f',i<6?'#161432':'#eb462f'))).join('')+
  logo(524)+'<path fill="#ffca29" d="M-240 124Q-39 89 244 113Q-41 112-218 137Z"/>')
await sharp(svg(620,302,stamp)).png().toFile(out+'wordmark.png')
await felt(1728,1104).modulate({brightness:1.22,saturation:.95}).webp({quality:84}).toFile(out+'cloth.webp')
