import {felt} from './material.mjs'
import {fileURLToPath} from 'node:url'

const cloth=fileURLToPath(new URL('../../table/cloth.webp',import.meta.url))
await felt(1728,1104).modulate({brightness:1.22,saturation:.95}).webp({quality:84}).toFile(cloth)
