import { useLayoutEffect, useState, useRef, type PointerEvent } from 'react'
import { decks, defaultDeck } from '../shared/game'
const colors: Record<string, string[]> = {
  red: ['Червона', 'коло'],
  blue: ['Синя', 'ромб'],
  green: ['Зелена', 'квадрат'],
  yellow: ['Жовта', 'трикутник'],
}
const numbers = ['одиниця', 'двійка', 'трійка', 'четвірка', 'п’ятірка', 'шістка', 'сімка', 'вісімка']
const paths = {
  close: 'M5 5l14 14M5 19 19 5',
  flip: 'M3 10a9 9 0 0 1 15-5l3 3m0-6v6h-6M21 14a9 9 0 0 1-15 5l-3-3m6 0H3v6',
  zoom: 'M10 3a7 7 0 1 0 0 14 7 7 0 1 0 0-14Zm5 12 6 6M7 10h6m-3-3v6',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
}

const icon = (key: keyof typeof paths) => (
  <svg
    aria-hidden
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.6"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={paths[key]} />
  </svg>
)
function motion() {
  return !matchMedia('(prefers-reduced-motion:reduce)').matches && !document.body.classList.contains('still')
}
export function Viewer({
  deck: initialDeck = defaultDeck,
  initial,
  onClose,
}: {
  deck?: typeof defaultDeck
  initial?: string
  onClose?: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    zoom = useRef<HTMLDialogElement>(null),
    card = useRef<HTMLButtonElement>(null)
  const [deck, setViewerDeck] = useState(initialDeck)
  const startFile = initial || (deck.id === 'wave' ? 'red-7' : deck.preview || deck.cards[0].file)
  const first = deck.cards.find((c) => c.file === startFile) || deck.cards[0]
  const [suit, color] = useState(first.suit || 'red'),
    [kind, choose] = useState(first.kind),
    [back, flip] = useState(false)
  const { kinds, actions } = deck
  const isWild = (k: string) => !deck.cards.find((c) => c.kind === k)?.suit
  const file = (k: string) =>
    deck.art + deck.cards.find((c) => c.kind === k && (!c.suit || c.suit === suit))!.file + '.webp'
  const label = (k: string) => (isWild(k) ? actions[k]?.[0] || k : colors[suit][0] + ' · ' + (actions[k]?.[0] || k))
  const title = actions[kind]?.[0] || colors[suit][0] + ' ' + numbers[Number(kind) - 1]
  function switchDeck(nextDeck: typeof defaultDeck) {
    setViewerDeck(nextDeck)
    const target = nextDeck.cards.find((c) => c.file === (nextDeck.preview || 'red-7')) || nextDeck.cards[0]
    color(target.suit || 'red')
    choose(target.kind)
    flip(false)
  }
  const hint = back
    ? 'Усі карти мають однаковий малюнок на звороті.'
    : actions[kind]?.[1] ||
      'Мітка — ' + colors[suit][1] + '. У пару підійде ' + numbers[Number(kind) - 1] + ' іншого кольору.'
  function select(k: string, s = suit) {
    choose(k)
    color(s)
    flip(false)
    if (motion())
      card.current!.animate(
        [
          { translate: '0 8px', rotate: '-5deg', opacity: 0.65 },
          { translate: '0 0', rotate: '0deg', opacity: 1 },
        ],
        210,
      )
  }
  function tilt(e: PointerEvent<HTMLButtonElement>) {
    if (e.pointerType !== 'mouse' || !motion()) return
    const card = e.currentTarget,
      r = card.getBoundingClientRect(),
      u = (e.clientX - r.left) / r.width,
      v = (e.clientY - r.top) / r.height
    card.style.cssText =
      '--u:' + u * 100 + '%;--v:' + v * 100 + '%;--x:' + (0.5 - v) * 14 + 'deg;--y:' + (u - 0.5) * 18 + 'deg'
  }
  const step = (offset: number) => select(kinds[(kinds.indexOf(kind) + offset + kinds.length) % kinds.length])
  useLayoutEffect(() => {
    const el = dialog.current
    if (!el) return
    const top = window.scrollY
    document.documentElement.classList.add('deck-open')
    el.showModal()
    return () => {
      document.documentElement.classList.remove('deck-open')
      window.scrollTo({ top, behavior: 'instant' })
    }
  }, [])
  useLayoutEffect(() => {
    function keys(e: KeyboardEvent) {
      if (zoom.current?.open || e.metaKey || e.ctrlKey || e.altKey) return
      const scroll = dialog.current?.querySelector('.dv-scroll')
      if (scroll && ['PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) {
        e.preventDefault()
        if (e.key === 'Home' || e.key === 'End') scroll.scrollTop = e.key === 'Home' ? 0 : scroll.scrollHeight
        else scroll.scrollTop += (e.key === 'PageDown' ? 1 : -1) * scroll.clientHeight * 0.85
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        step(e.key === 'ArrowLeft' ? -1 : 1)
      }
    }
    document.addEventListener('keydown', keys)
    return () => document.removeEventListener('keydown', keys)
  })
  const body = (
    <>
      <div className="dv-head">
        <img src="/assets/brand/card.svg" alt="" />
        <h1 id="deck-name">Колода «{deck.name}»</h1>
        <div className="dv-decks" role="group" aria-label="Колоди">
          {Array.from(decks.values(), (d) => (
            <button key={d.id} type="button" aria-pressed={deck.id === d.id} onClick={() => switchDeck(d)}>
              {d.name}
            </button>
          ))}
        </div>
        <span className="dv-total">
          {deck.cards.length} карти <b>✦</b> {deck.suits.length} кольори
        </span>
        {onClose && (
          <button
            className="dv-close"
            aria-label="Закрити колоду"
            onClick={() => dialog.current!.close()}
            autoFocus
          >
            {icon('close')}
          </button>
        )}
      </div>
      <div className="dv-scroll">
        <div className="dv-layout">
          <div className="dv-felt" role="group" aria-label="Перегляд карти">
            <div className="dv-stage">
              <button className="dv-prev" onClick={() => step(-1)} aria-label="Попередня карта">
                {icon('prev')}
              </button>
              <button
                className="dv-card"
                ref={card}
                onPointerMove={tilt}
                onPointerLeave={(e) => (e.currentTarget.style.cssText = '')}
                aria-pressed={back}
                onClick={() => flip(!back)}
                aria-label="Перевернути карту"
              >
                <span className="dv-flipper">
                  <img
                    className="dv-face"
                    aria-hidden={back}
                    src={file(kind)}
                    width="600"
                    height="900"
                    alt={label(kind)}
                  />
                  <img
                    className="dv-back"
                    src={deck.art + 'back.webp'}
                    aria-hidden={!back}
                    width="600"
                    height="900"
                    alt="Сорочка"
                  />
                </span>
              </button>
              <button className="dv-next" onClick={() => step(1)} aria-label="Наступна карта">
                {icon('next')}
              </button>
            </div>
            <div className="dv-tools">
              <button
                className="dv-flip"
                aria-pressed={back}
                onClick={() => flip(!back)}
                aria-label="Перевернути"
                title="Перевернути"
              >
                {icon('flip')}
                <span>Перевернути</span>
              </button>
              <button
                className="dv-zoom"
                onClick={() => zoom.current!.showModal()}
                aria-label="Збільшити карту"
                title="Збільшити карту"
              >
                {icon('zoom')}
              </button>
            </div>
          </div>
          <div className="dv-paper">
            <div className="dv-info" aria-live="polite" aria-atomic="true">
              <h2 className="dv-name">{back ? 'Сорочка' : title}</h2>
              <p className="dv-hint">{hint}</p>
            </div>
            <div className="dv-colors" role="group" aria-label="Колір карти">
              {deck.suits.map((k) => (
                <button
                  key={k}
                  value={k}
                  aria-label={colors[k][0]}
                  aria-pressed={suit === k}
                  onClick={() => select(isWild(kind) ? '7' : kind, k)}
                >
                  <i />
                  <span>{colors[k][0]}</span>
                </button>
              ))}
            </div>
            <div className="dv-row">
              <strong>Карти</strong>
              <span className="dv-count">
                {kinds.indexOf(kind) + 1} / {kinds.length}
              </span>
            </div>
            <div className="dv-choices" role="group" aria-label="Карти">
              {kinds.map((k) => (
                <button
                  key={k}
                  value={k}
                  aria-label={label(k)}
                  aria-pressed={kind === k}
                  onClick={() => select(k)}
                >
                  <img src={file(k)} alt={label(k)} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
      <dialog
        className="dv-detail"
        ref={zoom}
        onClick={() => zoom.current!.close()}
        aria-label="Карта зблизька"
      >
        <button aria-label="Закрити збільшення">
          <img src={back ? deck.art + 'back.webp' : file(kind)} alt={back ? 'Сорочка' : label(kind)} />
          <span>{icon('close')}</span>
        </button>
      </dialog>
    </>
  )
  return onClose ? (
    <dialog
      ref={dialog}
      className="deck-view"
      aria-labelledby="deck-name"
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close()
      }}
      onClose={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      {body}
    </dialog>
  ) : (
    <main className="deck-view" aria-labelledby="deck-name">
      {body}
    </main>
  )
}
