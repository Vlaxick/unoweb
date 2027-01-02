import { get, img, label } from './store'
import type { EventView, Card } from '../shared/model'
export const $ = (id: string) => document.getElementById(id)!
type Point = { x: number; y: number; w: number; angle?: number; boardHeight: number }
type Flight = {
  from: Point
  to: Point
  angle: number
  reveal: boolean
  origin?: Pick<Point, 'x' | 'y' | 'w'>
  source?: HTMLElement
  art: string
}
let audio: AudioContext | undefined, noise: AudioBuffer | undefined
export function enableAudio() {
  if (window.AudioContext) {
    audio ??= new AudioContext()
    void audio.resume()
  }
}
export function rustle(offset = 0) {
  if (!get().sound || !audio) return
  if (!noise) {
    noise = audio.createBuffer(1, Math.floor(audio.sampleRate * 0.105), audio.sampleRate)
    const samples = noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++)
      samples[i] = (Math.random() - 0.5) * Math.sin((Math.PI * i) / samples.length) * 0.16
  }
  const node = audio.createBufferSource(),
    filter = audio.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.value = 1900
  node.buffer = noise
  node.connect(filter).connect(audio.destination)
  node.start(audio.currentTime + offset / 1000)
  return node
}

export function layout() {
  const board = $('board')
  const cards = Array.from($('hand').children) as HTMLElement[],
    n = cards.length
  if (!n) return
  const w = cards[0].offsetWidth,
    width = board.clientWidth,
    portrait = width / board.clientHeight <= 1.1
  const margin = portrait
    ? 0
    : Math.max($('p0').offsetWidth, document.querySelector<HTMLElement>('.actions')!.offsetWidth) +
      width * 0.04
  const space = portrait ? 0.94 * width : width - 2 * margin
  $('hand').style.setProperty('--margin', margin + 'px')
  const step = Math.min(0.82 * w, (space - w * 1.24) / Math.max(n - 1, 1))
  const long = n > 1 && step < Math.max(w * 0.36, 29)
  $('hand').classList.toggle('long', long)
  cards.forEach((el, i) => {
    const pos = i - (n - 1) / 2
    const t = pos / Math.max(2.5, (n - 1) / 2)
    const x = long ? i * Math.max(0.52 * w, 44) + w * 0.65 : pos * step
    el.style.left = long ? '0' : '50%'
    el.style.setProperty('--dx', x + 'px')
    el.style.setProperty('--dy', long ? '0px' : (t * t * 0.235 - 0.125) * w + 'px')
    el.style.setProperty('--a', long ? '0deg' : t * (portrait ? 10 : 12) + 'deg')
  })
}
export function animate(el: Element, keys: Keyframe[], duration: number) {
  if (!get().motion || !el.animate) return Promise.resolve()
  return el
    .animate(keys, { duration, easing: 'cubic-bezier(.25,.68,.36,1)', fill: 'backwards' })
    .finished.catch(() => {})
}
export function center(el: Element): Point {
  const board = $('board')
  const { left, top, width, height } = el.getBoundingClientRect()
  const boardRect = board.getBoundingClientRect()
  return {
    x: left + width / 2 - boardRect.left,
    y: top + height / 2 - boardRect.top,
    w: (el as HTMLElement).offsetWidth,
    boardHeight: boardRect.height,
  }
}
// Sample a smooth arc up front. The browser interpolates transforms on its own clock.
function trajectory({ from, to, angle, reveal, origin }: Flight): Keyframe[] {
  const dx = from.x - to.x,
    dy = from.y - to.y
  const lift = Math.min(56, to.boardHeight * 0.065)
  const bend = dx > 0 ? 1 : -1
  const base = origin || to
  const start = from.w / base.w,
    end = to.w / base.w
  const roll = from.angle || 0
  return Array.from({ length: 11 }, (_, i) => {
    const t = i / 10,
      arc = 4 * t * (1 - t)
    const x = to.x - base.x + dx * (1 - t) + bend * lift * 0.42 * arc
    const y = to.y - base.y + dy * (1 - t) - lift * arc
    const rotation = roll + (angle - roll) * t + bend * 10 * arc
    const size = start + (end - start) * t + 0.08 * arc
    const turn = reveal ? ' rotateY(' + 180 * (1 - t) + 'deg)' : ''
    return { transform: `translate3d(${x}px,${y}px,0) rotate(${rotation}deg)${turn} scale(${size})` }
  })
}
const flightGap = 105
async function flyBatch(flights: Flight[]) {
  const board = $('board')
  if (!flights.length) return
  if (!get().motion || !board.animate) {
    rustle()
    return
  }
  const layer = document.createElement('div')
  layer.className = 'flights'
  const animations: Animation[] = []
  // Prepare every face, source and path before the first card moves.
  const tracks = flights.map((flight, i) => {
    const { to, reveal, art, origin } = flight
    const track = { keys: trajectory(flight), delay: i * flightGap, duration: reveal ? 330 : 260 }
    // In a scrollable hand the flight would be clipped, so only reuse unobstructed buttons.
    if (origin) return { ...track, el: flight.source!, inPlace: true, source: undefined }
    const el = document.createElement('div')
    el.className = 'card flying'
    el.style.width = to.w + 'px'
    el.style.left = to.x - to.w / 2 + 'px'
    el.style.top = to.y - to.w * 0.75 + 'px'
    el.innerHTML =
      '<img class="card" alt="" src="' +
      img(art) +
      '">' +
      (reveal ? '<img class="card back" alt="" src="' + img('back') + '">' : '')
    layer.append(el)
    return { ...track, el, inPlace: false, source: flight.source }
  })
  if (layer.childElementCount) board.append(layer)
  try {
    for (const [index, { el, keys, source, delay, duration, inPlace }] of tracks.entries()) {
      if (inPlace) {
        el.classList.add('in-flight')
        el.style.zIndex = String(index + 5)
      } else for (const key of keys) key.opacity = 1
      rustle(delay)
      // Hold earlier cards on the pile until the last one arrives.
      animations.push(
        el.animate(keys, {
          delay,
          duration,
          fill: inPlace ? 'both' : 'forwards',
          easing: 'cubic-bezier(.26,.14,.4,1)',
        }),
      )
      if (source)
        animations.push(
          source.animate([{ opacity: 0 }, { opacity: 0 }], { delay, duration, fill: 'forwards' }),
        )
    }
    await Promise.allSettled(animations.map((a) => a.finished))
  } finally {
    for (const a of animations) a.cancel()
    for (const { el, inPlace } of tracks)
      if (inPlace) {
        el.classList.remove('in-flight')
        el.style.zIndex = ''
      }
    layer.remove()
  }
}
export function seatCards(index: number) {
  return [...$('p' + index).querySelectorAll<HTMLElement>('.fan img')]
}
function impact(point: Point) {
  const board = $('board')
  const spark = document.createElement('span')
  spark.className = 'impact'
  spark.style.left = point.x + 'px'
  spark.style.top = point.y + 'px'
  board.append(spark)
  animate(
    spark,
    [
      { scale: '.75', opacity: 0 },
      { scale: '1', opacity: 1, offset: 0.32 },
      { scale: '1.24', opacity: 0 },
    ],
    280,
  ).then(() => spark.remove())
}
// Both local and shared games play the same event in this seat's coordinates.
export async function playEvent(ev: EventView, signal: AbortSignal) {
  const { player, recipient, cards, drawn } = ev
  if (!recipient && drawn.length) prepareFaces(drawn)
  let extra: HTMLElement | undefined
  let hidden: HTMLElement | undefined
  try {
    if (cards.length) {
      const to = center($('discard'))
      const fan = player ? seatCards(player) : []
      const reuse = !player && !drawn.length && !$('hand').classList.contains('long')
      const flights = cards.map((card, i) => {
        const source = player
          ? fan.splice(Math.floor(fan.length / 2), 1)[0]
          : $('hand').querySelector<HTMLElement>('[data-card="' + card.id + '"]')
        if (!source) return null
        const from = center(player ? source : source.firstElementChild!)
        from.angle = parseFloat(source.style.getPropertyValue(player ? '--tilt' : '--a'))
        let origin
        if (reuse) {
          const rect = center(source)
          const matrix = new DOMMatrixReadOnly(getComputedStyle(source).transform)
          origin = { x: rect.x - matrix.e, y: rect.y - matrix.f, w: rect.w }
          from.angle = (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI
        }
        // Match the final rotation of each visible layer in #discard.
        const depth = cards.length - 1 - i
        return { source, from, to, origin, art: card.file, reveal: !!player, angle: [8, -6, 2, 8][depth] }
      })
      await flyBatch(flights.filter((f) => f !== null))
      if (signal.aborted) return
      // A +2 stays visible while the recipient draws. Other plays settle in render().
      if (drawn.length) {
        hidden = flights[0]?.source
        hidden?.classList.add('played')

        const face = new Image()
        face.className = 'card'
        face.src = img(cards[0].file)
        face.alt = label(cards[0])
        extra = face
        $('discard').append(face)
      }
      if (get().motion) {
        impact(to)
        animate($('discard'), [{ scale: '1' }, { scale: '1.035', offset: 0.45 }, { scale: '1' }], 185)
      }
    }
    if (!drawn.length) return
    const fan = recipient ? seatCards(recipient) : []
    const handRect = $('hand').getBoundingClientRect()
    const destination = recipient
      ? fan[Math.floor(fan.length / 2)] || $('p' + recipient)
      : [...$('hand').children].findLast((el) => {
          const rect = el.getBoundingClientRect()
          return rect.left >= handRect.left && rect.right <= handRect.right
        }) || $('hand').firstElementChild
    if (!destination) return
    const from = center($('deck')),
      to = center(destination)
    await flyBatch(
      drawn.map((c) => ({ from, to, art: recipient ? 'back' : c!.file, reveal: !recipient, angle: 0 })),
    )
  } finally {
    extra?.remove()
    hidden?.classList.remove('played')
  }
}
export function revealDraw(ev: EventView) {
  if (!ev || ev.recipient || !ev.drawn.length) return
  const last = document.querySelector<HTMLElement>('[data-card="' + ev.drawn.at(-1)!.id + '"]')
  if (last && $('hand').classList.contains('long'))
    last.scrollIntoView({
      block: 'nearest',
      inline: 'nearest',
      behavior: get().motion ? 'smooth' : 'instant',
    })
  if (last) animate(last, [{ translate: '0 -9%' }, { translate: '0 0' }], 270)
}
// Decode upcoming faces without blocking the start of a flight.
function prepareFaces(cards: (Card | null)[]) {
  if (get().motion)
    for (const card of cards) {
      const face = new Image()
      face.src = img(card!.file)
      face.decode().catch(() => {})
    }
}
