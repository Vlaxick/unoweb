import { Fragment, useLayoutEffect, useRef, type CSSProperties } from 'react'
import { Avatar, Icon } from './Art'
import {
  activeDeck,
  busy,
  colorName,
  effect,
  finish,
  get,
  img,
  label,
  localEvent,
  notify,
  pick,
  play,
  pos,
  set,
  useGame,
} from './store'
import { legal, topCard } from '../shared/game'
import type { Snapshot } from '../shared/model'
import { $, animate, layout, playEvent, revealDraw } from './animation'

export function Dot({ suit }: { suit: string }) {
  const color = ['#d62926', '#1359c7', '#00734d', '#df9800'][activeDeck().suits.indexOf(suit)]
  return <i aria-hidden className={'dot ' + suit} style={{ '--suit': color } as CSSProperties} />
}
function Seat({ s, index }: { s: Snapshot; index: number }) {
  const p = s.players[index],
    n = s.players.length,
    i = pos(s, index),
    t = s.table!
  const count = t.counts[index],
    visible = Math.min(count, 7),
    active = t.turn === index
  const side = [
    '',
    '',
    'top',
    'left right',
    'left top right',
    'left northWest northEast right',
    'left northWest top northEast right',
  ][n].split(' ')[i - 1]
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    if (active && !get().intro)
      void animate(
        ref.current!,
        [
          { scale: '.92', rotate: '-3deg' },
          { scale: '1.08', rotate: '2deg', offset: 0.55 },
          { scale: '1', rotate: '0deg' },
        ],
        330,
      )
  }, [active])
  useLayoutEffect(() => {
    if (!get().intro)
      void animate(
        ref.current!.lastElementChild!,
        [{ scale: '.78' }, { scale: '1.22', offset: 0.6 }, { scale: '1' }],
        290,
      )
  }, [count])
  return (
    <div
      id={'p' + i}
      className={(i ? 'seat ' + side : '') + (active ? ' active' : '')}
      role="group"
      aria-label={p.name + ', карт: ' + count + (active ? ', зараз ходить' : '')}
    >
      {!!i && (
        <div className="fan">
          {Array.from({ length: visible }, (_, j) => {
            const f = (j - (visible - 1) / 2) * Math.min(1, 4 / Math.max(1, visible - 1))
            return (
              <img
                key={j}
                className="card"
                src={img('back')}
                alt=""
                style={
                  {
                    '--shift': f * 42 + '%',
                    '--tilt': f * 10 + 'deg',
                    '--rise': f * f * 3.3 + '%',
                  } as CSSProperties
                }
              />
            )
          })}
        </div>
      )}
      <div className="identity" ref={ref}>
        <Avatar face={p.face} />
        <span className="player-name">{p.name}</span>
        <span className={'count' + (count === 1 ? ' last' : '')} aria-label={'Карт: ' + count}>
          <Icon name="stack" />
          {count}
        </span>
      </div>
    </div>
  )
}

export function Table() {
  const { current, selected, pending, sorted, chat, intro } = useGame()
  const s = current!,
    t = s.table!,
    mine = t.turn === s.me,
    draw = !t.hand.some((c) => legal(t, c))
  const d = activeDeck(),
    last = selected.at(-1),
    combo = selected.length > 1
  const cards = sorted
    ? [...t.hand].sort(
        (a, b) =>
          d.suits.indexOf(a.suit!) - d.suits.indexOf(b.suit!) ||
          d.kinds.indexOf(a.kind) - d.kinds.indexOf(b.kind),
      )
    : t.hand
  useLayoutEffect(() => {
    const hand = $('hand'),
      obs = new ResizeObserver(layout)
    obs.observe($('board'))
    function wheel(e: WheelEvent) {
      if (hand.classList.contains('long') && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault()
        hand.scrollLeft += e.deltaY
      }
    }
    hand.addEventListener('wheel', wheel, { passive: false })
    return () => {
      obs.disconnect()
      hand.removeEventListener('wheel', wheel)
    }
  }, [])
  useLayoutEffect(() => {
    layout()
    if (s.last) revealDraw(localEvent(s))
  }, [s])
  useLayoutEffect(layout, [sorted])
  useLayoutEffect(() => {
    if (!pending) return
    const abort = new AbortController()
    void playEvent(localEvent(pending), abort.signal).finally(() => {
      if (!abort.signal.aborted) finish(pending)
    })
    return () => abort.abort()
  }, [pending])
  useLayoutEffect(() => {
    if (combo && !pending)
      void animate(
        $('sequence').lastElementChild!,
        [
          { scale: '.5', rotate: '-16deg' },
          { scale: '1', rotate: '0deg' },
        ],
        200,
      )
  }, [selected, pending])
  const action = pending?.last?.cards,
    show = !!last && !pending
  return (
    <>
      <div className="rivals" data-count={s.players.length}>
        {s.players.map((_, i) => i !== s.me && <Seat key={i} s={s} index={i} />)}
      </div>
      <section className="piles" aria-label="Колоди">
        <svg
          className="direction"
          style={{ scale: t.dir + ' 1' }}
          viewBox="0 0 480 240"
          fill="currentColor"
          role="img"
          aria-label={t.dir === 1 ? 'За годинниковою стрілкою' : 'Проти годинникової стрілки'}
        >
          <path id="arc" d="M62 197C-5 165-8 81 41 48L25 36 70 25 62 73 50 59C8 90 19 159 62 197Z" />
          <use href="#arc" transform="rotate(180 240 120)" />
        </svg>
        <button
          className={'deck card' + (mine && draw ? ' draw-ready' : '')}
          id="deck"
          aria-label={'Взяти карту. Залишилось ' + t.remaining}
          onClick={() => {
            if (mine && !busy()) draw ? play([]) : notify('У тебе є карта для ходу')
          }}
        >
          <img src={img('back')} alt="" />
          <span id="remaining">{t.remaining}</span>
        </button>
        <div id="discard" className="card">
          {t.pile.slice(-3).map((c) => (
            <img key={c.id} className="card" src={img(c.file)} alt={label(c)} />
          ))}
        </div>
        <div id="colorTag" hidden={topCard(t).kind !== 'prism'}>
          <Dot suit={t.color} />
          {colorName(t.color)}
        </div>
      </section>
      <div className="status">
        <div id="turn" role="status" hidden={show} className={action ? 'action' : mine ? 'mine' : ''}>
          {action ? (
            !action.length ? (
              'Добір'
            ) : action.length > 1 ? (
              action.length + ' карти'
            ) : (
              effect(action[0].kind)
            )
          ) : mine ? (
            <>
              <Icon name={draw ? 'stack' : 'bolt'} />
              {draw ? 'Візьми карту' : 'Твій хід'}
            </>
          ) : (
            'Ходить ' + s.players[t.turn].name
          )}
        </div>
        <div id="choices" hidden={!show}>
          <button
            id="cancel"
            className="circle"
            aria-label="Скасувати вибір"
            onClick={() => set({ selected: [] })}
          >
            <Icon name="close" />
          </button>
          <div id="sequence" hidden={!combo} role="status" aria-label={selected.map(label).join(' → ')}>
            {selected.map((c, i) => (
              <Fragment key={c.id}>
                {i > 0 && <span aria-hidden>→</span>}
                <img className="card" alt="" src={img(c.file)} />
              </Fragment>
            ))}
          </div>
          <button
            id="play"
            className="primary"
            onClick={() => play(selected)}
            aria-haspopup={last?.kind === 'prism' ? 'dialog' : false}
          >
            {combo
              ? 'Зіграти ' + selected.length + ' карти'
              : last?.kind === 'prism'
                ? 'Обрати колір'
                : 'Зіграти карту'}
            {combo && (
              <small>
                Далі <Dot suit={last!.suit!} />
                {colorName(last!.suit!).toLowerCase()}
              </small>
            )}
          </button>
        </div>
      </div>
      <div id="hand" aria-label="Твої карти" role="group">
        {cards.map((c) => {
          const chosen = selected.includes(c),
            match = last && selected.every((a) => d.pair(a, c)),
            ready = mine && legal(t, c) && !selected.some((a) => a.file === c.file)
          const hint = chosen
            ? 'Прибрати з ходу'
            : match
              ? 'Додати до ходу'
              : !mine
                ? 'Зачекай свого ходу'
                : !ready
                  ? 'Не підходить'
                  : last
                    ? 'Замінити вибір'
                    : 'Вибрати карту'
          return (
            <button
              key={c.id}
              data-card={c.id}
              className={
                'held card ' +
                (intro ? '' : 'settle ') +
                (chosen ? 'chosen' : match ? 'match' : ready ? 'ready' : mine ? 'dim' : '')
              }
              aria-label={label(c)}
              title={label(c) + ' · ' + hint}
              aria-description={hint}
              aria-pressed={chosen}
              onClick={(e) => {
                pick(c)
                if (get().selected.includes(c))
                  void animate(
                    e.currentTarget,
                    [{ rotate: '-3deg' }, { rotate: '1.7deg', offset: 0.6 }, { rotate: '0deg' }],
                    230,
                  )
              }}
            >
              <img draggable={false} alt="" className="card" src={img(c.file)} />
            </button>
          )
        })}
      </div>
      <footer>
        <Seat s={s} index={s.me} />
        <div className="actions">
          <button
            className="circle"
            id="sort"
            aria-label="Сортувати карти"
            aria-pressed={sorted}
            onClick={() => {
              if (!busy()) set({ sorted: !sorted })
            }}
          >
            <Icon name="sort" />
          </button>
          <button
            className="circle"
            id="react"
            aria-label="Швидкий чат"
            aria-controls="reactions"
            aria-expanded={chat}
            onClick={() => set({ chat: !chat, remark: '' })}
          >
            <Icon name="smile" />
          </button>
        </div>
      </footer>
    </>
  )
}
