import { writeFile, mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { group, ink, ivory, gold, logo, suits, svg, twice, type } from './art.mjs'
import { printCard, random } from './material.mjs'

const folder = fileURLToPath(new URL('../../assets/decks/vyr/', import.meta.url))
await mkdir(folder, { recursive: true })

const suitList = ['red', 'blue', 'green', 'yellow']
const numbers = ['1', '2', '3', '4', '5', '6', '7', '8']
const suitActions = ['magnet', 'pocket', 'carousel', 'swap']
const wildActions = ['storm', 'calm']

const labels = {
  magnet: 'МАГНІТ',
  pocket: 'КИШЕНЯ',
  carousel: 'КАРУСЕЛЬ',
  swap: 'ПІДМІНА',
  storm: 'СМЕРЧ',
  calm: 'ШТИЛЬ',
}

const charges = {
  magnet: 2,
  pocket: 1,
  carousel: 1,
  swap: 1,
}

const path = (d, fill, attr = '') => `<path d="${d}" fill="${fill}" ${attr}/>`
const spark = (fill = ivory) => path('M0 -42 Q4 -4 30 0 Q4 4 0 42 Q-4 4 -30 0 Q-4 -4 0 -42Z', fill)

// 10-arm logarithmic-feeling spiral backdrop matching the comic vortex aesthetic.
function spiral(palette, mode = 'suit') {
  const rays = 12
  let colors
  if (mode === 'storm') colors = ['#2c0e5e', '#6f22b8', '#e63fa5', '#27b8e8', '#45158c', '#ffcf39']
  else if (mode === 'calm') colors = ['#12204f', '#1c427a', '#0c8e99', '#25d0cf', '#251a63', '#49a8d8']
  else if (mode === 'back') colors = ['#210b45', '#4c1b9e', '#8628d9', '#ec3fa8', '#25bce8', '#331168']
  else {
    const [base, mid, light, deep] = palette
    colors = [base, mid, light, deep]
  }
  const wedges = Array.from({ length: rays }, (_, i) => {
    const a0 = (i / rays) * Math.PI * 2
    const a1 = ((i + 1) / rays) * Math.PI * 2
    const pts = []
    const steps = 36
    const maxR = 640
    for (let s = 0; s <= steps; s++) {
      const t = s / steps
      const r = 10 + t * maxR
      const twist = t * 1.65
      const a = a0 + twist
      pts.push(`${(300 + Math.cos(a) * r).toFixed(1)} ${(450 + Math.sin(a) * r).toFixed(1)}`)
    }
    for (let s = steps; s >= 0; s--) {
      const t = s / steps
      const r = 10 + t * maxR
      const twist = t * 1.65
      const a = a1 + twist
      pts.push(`${(300 + Math.cos(a) * r).toFixed(1)} ${(450 + Math.sin(a) * r).toFixed(1)}`)
    }
    const c = colors[i % colors.length]
    const sw = mode === 'storm' || mode === 'back' ? 3 : 2
    const stroke = mode === 'suit' ? palette[3] : ink
    return `<polygon points="${pts.join(' ')}" fill="${c}" stroke="${stroke}" stroke-width="${sw}" opacity="${mode === 'suit' ? 0.92 : 1}"/>`
  }).join('')
  const glow = `<circle cx="300" cy="450" r="190" fill="${mode === 'storm' ? '#ff4fd8' : mode === 'calm' ? '#36f0e6' : mode === 'back' ? '#8c35ff' : ivory}" opacity="${mode === 'suit' ? 0.08 : 0.14}"/>`
  const dots = Array.from({ length: 18 }, (_, i) => {
    const angle = i * 2.39996
    const r = 120 + (i % 6) * 58
    const cx = (300 + Math.cos(angle) * r).toFixed(1)
    const cy = (450 + Math.sin(angle) * r * 1.25).toFixed(1)
    const rad = i % 3 === 0 ? 5.5 : 3.2
    return `<circle cx="${cx}" cy="${cy}" r="${rad}" fill="${i % 4 === 0 ? gold : ivory}" opacity=".85"/>`
  }).join('')
  return wedges + glow + dots
}

function bolts(count, fill = gold) {
  const one = (dx) =>
    group(
      `translate(${dx} 0)`,
      path('M-3 -22H14L4 -5H16L-10 22L-5 4H-16Z', fill, `stroke="${ink}" stroke-width="5" stroke-linejoin="round"`),
    )
  return count === 2 ? one(-14) + one(18) : one(0)
}

function pieMark(r = 22) {
  const q = [
    [suits.red[0], `M0 0L0 ${-r}A${r} ${r} 0 0 1 ${r} 0Z`],
    [suits.blue[0], `M0 0L${r} 0A${r} ${r} 0 0 1 0 ${r}Z`],
    [suits.green[0], `M0 0L0 ${r}A${r} ${r} 0 0 1 ${-r} 0Z`],
    [suits.yellow[0], `M0 0L${-r} 0A${r} ${r} 0 0 1 0 ${-r}Z`],
  ]
  return (
    `<circle r="${r + 4}" fill="${ink}"/>` +
    q.map(([c, d]) => path(d, c, `stroke="${ivory}" stroke-width="2.5"`)).join('') +
    `<circle r="${r}" fill="none" stroke="${ink}" stroke-width="4"/>`
  )
}

function iconSymbol(kind, small = false) {
  const s = small ? 0.31 : 1
  if (kind === 'magnet') {
    const body =
      path(
        'M-112 -130H-42V15Q-42 62 0 62Q42 62 42 15V-130H112V20Q112 135 0 135Q-112 135-112 20Z',
        ivory,
        `stroke="${ink}" stroke-width="${small ? 26 : 16}" stroke-linejoin="round"`,
      ) +
      path('M-112 -130H-42V-66H-112Z', '#ff4742', `stroke="${ink}" stroke-width="${small ? 24 : 15}" stroke-linejoin="round"`) +
      path('M42 -130H112V-66H42Z', '#2bdcff', `stroke="${ink}" stroke-width="${small ? 24 : 15}" stroke-linejoin="round"`) +
      (small
        ? ''
        : path('M-90 -98H-64', ink, `stroke="${ink}" stroke-width="9" stroke-linecap="round"`) +
          path('M64 -98H90M77 -111V-85', ink, `stroke="${ink}" stroke-width="9" stroke-linecap="round"`) +
          path('M-76 -18V22Q-76 92 -8 98', 'none', `stroke="#d8cdb0" stroke-width="14" stroke-linecap="round"`))
    return group(`rotate(-14) scale(${s})`, (small ? '' : group('translate(12 20)', path('M-112 -130H-42V15Q-42 62 0 62Q42 62 42 15V-130H112V20Q112 135 0 135Q-112 135-112 20Z', ink))) + body)
  }
  if (kind === 'pocket') {
    const sw = small ? 24 : 15
    const inner =
      group(
        'rotate(-9) translate(-8 -62)',
        `<rect x="-66" y="-88" width="132" height="155" rx="18" fill="#f33a5c" stroke="${ink}" stroke-width="${sw}"/>` +
          `<rect x="-50" y="-72" width="100" height="120" rx="10" fill="#ff738f" stroke="none"/>` +
          group('translate(0 -12) scale(1.1)', spark(ivory)),
      ) +
      path(
        'M-118 -40H118V46L0 144L-118 46Z',
        ivory,
        `stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"`,
      ) +
      (small
        ? ''
        : path(
            'M-94 -12H94V34L0 112L-94 34Z',
            'none',
            `stroke="#b8ab8c" stroke-width="8" stroke-dasharray="16 12" stroke-linejoin="round"`,
          )) +
      `<circle cx="0" cy="36" r="${small ? 30 : 32}" fill="${gold}" stroke="${ink}" stroke-width="${small ? 18 : 12}"/>` +
      path('M0 50C-18 38-20 22-8 22C-2 22 0 28 0 28C0 28 2 22 8 22C20 22 18 38 0 50Z', ink)
    return group(`scale(${s})`, (small ? '' : group('translate(12 20)', path('M-118 -40H118V46L0 144L-118 46Z', ink))) + inner)
  }
  if (kind === 'carousel') {
    const sw = small ? 22 : 14
    const arcArrow = path(
      'M-34 -126A128 128 0 0 1 114 -48L142 -66L122 12L46 -4L73 -22A76 76 0 0 0 -22 -74Z',
      ivory,
      `stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"`,
    )
    const star = path(
      'M0 -56L16 -18L56 -14L26 14L34 54L0 34L-34 54L-26 14L-56 -14L-16 -18Z',
      gold,
      `stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"`,
    )
    return group(
      `scale(${s})`,
      [0, 120, 240].map((a) => group(`rotate(${a})`, (small ? '' : group('translate(10 14)', arcArrow.replace(ivory, ink))) + arcArrow)).join('') + star,
    )
  }
  if (kind === 'swap') {
    const sw = small ? 22 : 14
    const card = (x, y, rot, fill) =>
      group(
        `translate(${x} ${y}) rotate(${rot})`,
        `<rect x="-56" y="-82" width="112" height="164" rx="16" fill="${ivory}" stroke="${ink}" stroke-width="${sw}"/>` +
          `<rect x="-42" y="-68" width="84" height="136" rx="9" fill="${fill}" stroke="${ink}" stroke-width="${small ? 8 : 6}"/>` +
          group('scale(.92)', spark(ivory)),
      )
    const arrow = (flip) =>
      group(
        flip ? 'scale(-1 -1)' : '',
        path(
          'M-98 -96Q-10 -164 82 -106L104 -128L124 -64L56 -64L74 -84Q-6 -120-76 -70Z',
          gold,
          `stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"`,
        ),
      )
    return group(`scale(${s})`, arrow(false) + arrow(true) + card(-52, 8, -12, '#7d3cf0') + card(54, -4, 12, '#5a2be2'))
  }
  if (kind === 'storm') {
    const sw = small ? 22 : 14
    const layers = [
      path('M-136 -66L-32 142L32 132L136 -66Z', '#3b1578', `stroke="${ink}" stroke-width="${small ? 14 : 10}" stroke-linejoin="round"`),
      path('M-150 -86Q-150 -146 0 -146Q150 -146 150 -86Q150 -24 0 -24Q-150 -24-150 -86Z', ivory, `stroke="${ink}" stroke-width="${sw}"`),
      path('M-104 -92Q-104 -116 0 -116Q104 -116 104 -92Q104 -68 0 -68Q-104 -68-104 -92Z', '#4d1b96', `stroke="${ink}" stroke-width="${small ? 14 : 10}"`),
      path('M-112 -18Q0 34 112 -20Q96 48 0 58Q-96 52-112 -18Z', '#fff1cc', `stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"`),
      path('M-70 46Q0 84 74 44Q60 98 0 112Q-52 104-70 46Z', '#ffcf39', `stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"`),
      path('M-34 106Q6 130 34 104Q20 158 -8 174Q-24 146-34 106Z', '#ff52b8', `stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"`),
    ].join('')
    const wind = small
      ? ''
      : path('M-164 -26Q-146 18-100 18M158 -40Q150 -4 114 8', 'none', `stroke="${gold}" stroke-width="11" stroke-linecap="round"`)
    return group(`scale(${s})`, layers + wind)
  }
  if (kind === 'calm') {
    const sw = small ? 22 : 14
    const moon = path(
      'M40 -142A138 138 0 1 0 124 88A104 104 0 1 1 40 -142Z',
      ivory,
      `stroke="${ink}" stroke-width="${sw}" stroke-linejoin="round"`,
    )
    const eye = small
      ? ''
      : path('M-64 12Q-44 30-22 10', 'none', `stroke="${ink}" stroke-width="12" stroke-linecap="round"`) +
        group('translate(92 -66) scale(1.25)', spark(gold).replace(`fill="${gold}"`, `fill="${gold}" stroke="${ink}" stroke-width="8"`))
    const waves = path(
      'M-136 122Q-76 90-18 122T102 122T152 110',
      'none',
      `stroke="${ink}" stroke-width="${sw * 1.4}" stroke-linecap="round"`,
    ) + path(
      'M-136 122Q-76 90-18 122T102 122T152 110',
      'none',
      `stroke="#37f2ea" stroke-width="${small ? 18 : 14}" stroke-linecap="round"`,
    ) + (small ? '' : path('M-104 162Q-52 138 0 162T112 162', 'none', `stroke="#37f2ea" stroke-width="11" stroke-linecap="round"`))
    return group(`scale(${s})`, (small ? '' : group('translate(10 14)', path('M40 -142A138 138 0 1 0 124 88A104 104 0 1 1 40 -142Z', ink))) + moon + eye + waves)
  }
  return ''
}

function digitInk(kind, small, dark) {
  const d = type(kind, kind === '1' ? 192 : 272, kind === '6' ? 314 : 356)
  const s =
    kind === '6'
      ? group('translate(0 -19)', d) + '<rect transform="scale(.42)" x="-245" y="360" width="490" height="60" rx="20"/>'
      : d
  const outline = 48
  const layer = (x, y, fill, sw = 0) =>
    group(`translate(${x} ${y})`, s, `fill="${fill}" stroke="${ink}" stroke-linejoin="round" stroke-width="${sw}"`)
  return group(
    'skewX(-10)',
    (small ? '' : layer(13, 25, dark, outline) + layer(9, 17, ink, outline)) +
      layer(0, 0, ink, small ? outline * 1.25 : outline) +
      layer(0, 0, ivory),
  )
}

const frame = `<rect x="1" y="1" width="598" height="898" rx="43" fill="${ivory}"/>`
const field = '<rect x="24" y="24" width="552" height="852" rx="26"/>'
const defs = `<defs><clipPath id="field">${field}</clipPath></defs>`
const edge = `<rect x="34" y="34" width="532" height="832" rx="18" fill="none" stroke="${ivory}" opacity=".68" stroke-width="2.5"/>`
const signature = group('translate(300 78) rotate(-4)', logo(106))

function back() {
  const mascot = group(
    'translate(300 450) rotate(-7)',
    `<rect x="-126" y="-154" width="252" height="308" rx="34" fill="${ink}"/>` +
      `<rect x="-134" y="-164" width="252" height="308" rx="34" fill="${ivory}" stroke="${ink}" stroke-width="10"/>` +
      `<rect x="-116" y="-146" width="216" height="272" rx="22" fill="#f0322b" stroke="${ink}" stroke-width="5"/>` +
      `<circle cx="-48" cy="-42" r="34" fill="${ivory}" stroke="${ink}" stroke-width="9"/>` +
      `<circle cx="32" cy="-42" r="34" fill="${ivory}" stroke="${ink}" stroke-width="9"/>` +
      path('M-48 -42c0-7 8-7 8 0 0 11-16 11-16-2 0-16 24-16 24 2 0 20-32 20-32-2', 'none', `stroke="${ink}" stroke-width="7" stroke-linecap="round"`) +
      path('M32 -42c0-7-8-7-8 0 0 11 16 11 16-2 0-16-24-16-24 2 0 20 32 20 32-2', 'none', `stroke="${ink}" stroke-width="7" stroke-linecap="round"`) +
      path('M-64 16Q-8 56 48 14Q38 96-14 96Q-62 96-64 16Z', ink) +
      path('M-34 58Q-10 42 18 54Q-4 78-34 58Z', '#ff7b9e') +
      group('translate(-92 64) scale(.42)', spark(gold)) +
      group('translate(78 -108) scale(.38)', spark(gold)),
  )
  const word = (y, rot) =>
    group(
      `translate(300 ${y}) rotate(${rot})`,
      group('translate(0 12)', type('ВИР', 260, 108, -10), `fill="${ink}" stroke="${ink}" stroke-width="26" stroke-linejoin="round"`) +
        type('ВИР', 260, 108, -10).replace('<g ', `<g fill="${ivory}" stroke="${ink}" stroke-width="18" stroke-linejoin="round" `),
    )
  return (
    `<rect x="24" y="24" width="552" height="852" rx="26" fill="#210b45"/>` +
    '<g clip-path="url(#field)">' +
    spiral(null, 'back') +
    mascot +
    word(164, -4) +
    word(748, -4) +
    group('translate(300 612) rotate(-5)', group('translate(0 9)', logo(238, ink, ink)) + logo(238)) +
    '</g>'
  )
}

function artwork(suit, kind) {
  if (kind === 'back') return svg(600, 900, defs + frame + back() + edge)
  const isWild = suit === 'black'
  const palette = suits[suit]
  const [base, , , deep, mark] = palette
  const isNum = +kind > 0
  const label = labels[kind]
  const charge = charges[kind] || 0

  const cornerIcon = isNum
    ? group('translate(96 108) scale(.3)', digitInk(kind, true, deep))
    : group('translate(96 112)', iconSymbol(kind, true))
  const marker = isWild
    ? group('translate(96 208)', pieMark(23))
    : group(
        'translate(96 206)',
        mark,
        `fill="${ivory}" stroke="${ink}" stroke-width="5" stroke-linejoin="round"`,
      )
  // Small charge bolt right below the left suit mark so charge stays visible inside a tight hand fan!
  const cornerCharge = charge
    ? group(`translate(96 264) scale(${charge === 2 ? 0.62 : 0.7})`, bolts(charge, gold))
    : ''
  const pillLabel = label
    ? group(
        'translate(300 78)',
        `<rect x="${-label.length * 14 - 24}" y="-26" width="${label.length * 28 + 48}" height="52" rx="26" fill="${ink}"/>` +
          type(label, label.length * 22, 26, 60, 900).replace('<g ', `<g fill="${ivory}" `),
      )
    : group('translate(300 78) rotate(-4)', logo(106))
  const rightBolts = charge ? group('translate(492 84) scale(.92)', bolts(charge, gold)) : ''
  const glints =
    group('translate(492 224) scale(.62)', spark(ivory)) +
    group('translate(124 640) scale(.42)', spark(gold))
  const center = isNum
    ? group('translate(298 446)', digitInk(kind, false, deep))
    : group('translate(300 456)', iconSymbol(kind, false))
  const bg = isWild ? spiral(null, kind) : spiral(palette, 'suit')
  const print =
    '<g clip-path="url(#field)">' +
    bg +
    twice(glints + cornerIcon + marker + cornerCharge + pillLabel + rightBolts) +
    center +
    '</g>'
  return svg(600, 900, defs + frame + `<rect x="24" y="24" width="552" height="852" rx="26" fill="${base}"/>` + print + edge)
}

const cards = suitList.flatMap((s) => [...numbers, ...suitActions].map((k) => [s, k]))
for (const k of wildActions) cards.push(['black', k])
cards.push(['black', 'back'])

const entries = []
for (const [suit, kind] of cards) {
  const name = (suit === 'black' ? '' : suit + '-') + kind + '.webp'
  const image = await printCard(artwork(suit, kind), entries.length + 4201)
  await writeFile(folder + name, image)
  const copies =
    kind === 'back' ? 0 : kind === 'swap' || suit === 'black' ? 4 : 2
  entries.push({
    suit: suit === 'black' ? null : suit,
    kind,
    file: name,
    copies: kind === 'swap' ? 1 : copies,
  })
}
const backFile = entries.pop().file
const deck = { name: 'Вир', width: 600, height: 900, back: backFile, faces: entries }
const total = deck.faces.reduce((sum, c) => sum + c.copies, 0)
if (deck.faces.length !== 50 || total !== 100) {
  throw Error(`Deck size mismatch: faces=${deck.faces.length}, total=${total}`)
}
await writeFile(folder + 'deck.json', JSON.stringify(deck, null, 2) + '\n')

// Generate matching purple velvet felt for the Vyr table.
function purpleFelt(width, height) {
  const rand = random(2817)
  const pixels = Buffer.alloc(width * height * 3)
  const pile = new Float32Array(width * height)
  for (let j = 0; j < 0.28 * width * height; j++) {
    const x = rand() * width
    const y = rand() * height
    const angle = rand() * Math.PI
    const dx = Math.cos(angle)
    const dy = Math.sin(angle)
    const size = 2 + rand() * 6
    const lum = (rand() - 0.46) * 24
    for (let k = 0; k < size; k++) {
      const xx = Math.floor(x + k * dx)
      const yy = Math.floor(y + k * dy)
      if (xx >= 0 && xx < width && yy < height) pile[yy * width + xx] += lum * Math.sin((Math.PI * k) / size)
    }
  }
  const sq = (x) => x * x
  const wave = (x) => Math.cos(2 * Math.PI * x)
  const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)))
  for (let i = 0; i < width * height; i++) {
    const x = (i % width) / width
    const y = Math.floor(i / width) / height
    const light = 0.56 + 0.62 * Math.exp(-sq((x - 0.52) / 0.5) - sq((y - 0.36) / 0.72))
    const nap = (pile[i] + (rand() + rand() - 1) * 22) * 0.75
    const mottle = 3 * wave(x * 7 + y * 3) * wave(y * 6 - x * 4) + 2 * wave(y * 30 + x * 8) * wave(x * 18 - y * 33)
    const tone = nap + mottle
    pixels[3 * i] = clamp(62 * light + tone * 0.85)
    pixels[3 * i + 1] = clamp(24 * light + tone * 0.42)
    pixels[3 * i + 2] = clamp(104 * light + tone * 1.05)
  }
  return sharp(pixels, { raw: { width, height, channels: 3 } })
}
const clothPath = fileURLToPath(new URL('../../table/cloth-vyr.webp', import.meta.url))
await purpleFelt(1728, 1104).modulate({ brightness: 1.08, saturation: 1.06 }).webp({ quality: 84 }).toFile(clothPath)
console.log(`Built ${deck.faces.length} faces (${total} copies), back and cloth-vyr.webp`)
