import styles from './Chat.module.css'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { phrases, type Message, type Snapshot } from '../shared/model'
import { set, useGame, say, pos } from './store'
import { Icon } from './Art'
import { $, animate } from './animation'
function Bubble({ s, m }: { s: Snapshot; m: Message }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!,
      badge = $('p' + pos(s, m.seat)).querySelector('.identity')!
    function place() {
      const rect = badge.getBoundingClientRect(),
        bounds = $('board').getBoundingClientRect()
      el.hidden = false
      el.style.left = rect.left + rect.width / 2 - bounds.left + 'px'
      el.style.top = rect.top - bounds.top - 10 + 'px'
      el.style.marginLeft = ''
      el.classList.remove('below')
      const box = el.getBoundingClientRect()
      el.style.marginLeft =
        Math.max(10 + bounds.left - box.left, 0) - Math.max(box.right - bounds.right + 10, 0) + 'px'
      if (box.top < bounds.top + 5) {
        el.classList.add('below')
        el.style.top = rect.bottom - bounds.top + 12 + 'px'
      }
    }
    place()
    void animate(
      el,
      [
        { transform: 'scale(.55) rotate(-8deg)' },
        { transform: 'scale(1.06)', offset: 0.68 },
        { transform: 'none' },
      ],
      220,
    )
    const timer = setTimeout(() => {
      el.hidden = true
      window.removeEventListener('resize', place)
    }, 2600)
    window.addEventListener('resize', place)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('resize', place)
    }
  }, [m])
  return (
    <div
      ref={ref}
      data-seat={pos(s, m.seat)}
      className={'quip' + (m.index >= 6 ? ' face-quip' : '')}
      aria-label={s.players[m.seat].name + ' — ' + phrases[m.index]}
    >
      {phrases[m.index]}
    </div>
  )
}
export function Chat() {
  const history = useRef<HTMLDivElement>(null)
  const { chat, messages, current, remark } = useGame(),
    s = current!
  useEffect(() => {
    if (!remark) return
    const id = setTimeout(() => set({ remark: '' }), 2850)
    return () => clearTimeout(id)
  }, [remark])
  useLayoutEffect(() => {
    if (!chat) return
    const el = history.current!
    el.scrollTop = el.scrollHeight
  }, [chat, messages])
  useEffect(() => {
    if (!chat) return
    const outside = (e: PointerEvent) => {
      if (!(e.target as Element).closest('#react,#reactions')) set({ chat: false })
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [chat])
  return (
    <>
      <div id="cameo" role="status" hidden={!remark}>
        <img
          src={
            s.deckId === 'vyr'
              ? s.table?.vortex?.armed
                ? 'assets/brand/vzhyk-goggles.svg'
                : 'assets/brand/vzhyk-vyr.svg'
              : 'assets/brand/vzhyk.svg'
          }
          alt="Вжик"
        />
        <span>{remark}</span>
      </div>
      <div id="messages" aria-live="polite">
        {Array.from(new Map(messages.map((m) => [m.seat, m])), ([seat, m]) => (
          <Bubble key={seat} m={m} s={s} />
        ))}
      </div>
      <section id="reactions" className={styles.panel} hidden={!chat} aria-label="Швидкий чат">
        <div className={styles.head}>
          <Icon name="smile" />
          <strong>Швидкий чат</strong>
          <button aria-label="Закрити чат" onClick={() => set({ chat: false })}>
            <Icon name="close" />
          </button>
        </div>
        <div ref={history} className={styles.history}>
          {messages.map((m, i) => (
            <div key={i}>
              <b>{s.players[m.seat].name}</b>
              {phrases[m.index]}
            </div>
          ))}
        </div>
        {[styles.options, styles.emoji].map((cls, i) => (
          <div key={cls} className={cls}>
            {phrases.slice(i * 6, i * 6 + 6).map((text, j) => (
              <button key={text} data-line={i * 6 + j} onClick={() => say(i * 6 + j)}>
                {text}
              </button>
            ))}
          </div>
        ))}
      </section>
    </>
  )
}
