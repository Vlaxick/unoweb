import { useLayoutEffect } from 'react'
import { motion } from 'motion/react'
import { decks, topCard } from '../shared/game'
import { eligibleSwapTargets } from '../shared/vyr'
import {
  activeDeck,
  close,
  colors,
  get,
  home,
  img,
  label,
  manage,
  play,
  set,
  start,
  useGame,
} from './store'
import { Avatar, Icon } from './Art'
import { Entry } from './Lobby'
import { Dot } from './Table'
import { $, enableAudio, rustle } from './animation'

export function sound() {
  const sound = !get().sound
  if (sound) enableAudio()
  set({ sound })
  rustle()
}
function Prism() {
  const { current, selected } = useGame()
  const card = selected.at(-1)!
  const prompt =
    card?.kind === 'storm'
      ? 'Обери колір — Смерч заповнить шкалу Виру!'
      : card?.kind === 'calm'
        ? current!.table!.vortex?.armed
          ? 'Обери колір — Штиль зупинить Вир!'
          : 'Обери колір — Штиль обнулить шкалу.'
        : 'Яким кольором ходитиме наступний гравець?'
  return (
    <>
      <div className="prism-lead">
        <img className="card" alt={label(card)} src={img(card.file)} />
        <p>{prompt}</p>
      </div>
      <div className="colors">
        {activeDeck().suits.map((s, i) => {
          const count = current!.table!.hand.filter((c) => c.suit === s && !selected.includes(c)).length
          const noun = new Intl.PluralRules('uk').select(count)
          const detail = count
            ? count + ' ' + (noun === 'one' ? 'карта' : noun === 'few' ? 'карти' : 'карт') + ' в руці'
            : 'Немає в руці'
          return (
            <button
              key={s}
              data-do={s}
              aria-label={colors[i]}
              aria-description={detail}
              onClick={() => play(selected, { color: s })}
            >
              <svg className="flow" aria-hidden viewBox="0 0 200 120" preserveAspectRatio="none">
                {[88, 39, 18].map((w) => (
                  <path
                    key={w}
                    d="M-30 86C85 -36 133 167 233 8"
                    fill="none"
                    stroke={w === 39 ? 'var(--light)' : 'currentColor'}
                    strokeWidth={w}
                  />
                ))}
              </svg>
              <span className="mark">
                <Dot suit={s} />
              </span>
              <span className="suit-name">
                {colors[i]}
                <small>{detail}</small>
              </span>
            </button>
          )
        })}
      </div>
    </>
  )
}
function PocketPicker() {
  const { current, selected } = useGame()
  const t = current!.table!
  const remaining = t.hand.filter((c) => !selected.includes(c))
  const currentPocket = t.vortex?.pocket
  return (
    <div className="picker-body">
      <p className="picker-lead">
        Обери одну карту, яку Вжик сховає від обмінів і Виру. Її все одно можна зіграти.
      </p>
      <div className="pocket-grid" role="group" aria-label="Карти для Кишені">
        {remaining.map((c) => (
          <button
            key={c.id}
            className={'pocket-option' + (currentPocket === c.id ? ' saved' : '')}
            onClick={() => play(selected, { pocket: c.id })}
            aria-label={label(c) + (currentPocket === c.id ? ' (вже захищена)' : '')}
          >
            <img className="card" src={img(c.file)} alt="" />
            {currentPocket === c.id && (
              <span className="pocket-badge">
                <Icon name="shield" />
              </span>
            )}
          </button>
        ))}
      </div>
      <button className="secondary" onClick={() => play(selected, {})}>
        Зіграти без захисту
      </button>
    </div>
  )
}
function SwapPicker() {
  const { current, selected } = useGame()
  const s = current!,
    t = s.table!
  const eligible = eligibleSwapTargets(t, s.me, selected)
  const myFree = t.hand.filter((c) => !selected.includes(c) && c.id !== t.vortex?.pocket).length
  return (
    <div className="picker-body">
      <p className="picker-lead">
        У тебе вільних карт: <b>{myFree}</b>. Можна обмінятися з тим, у кого різниця не більша за 2.
      </p>
      <div className="swap-list" role="group" aria-label="Вибір суперника для обміну">
        {s.players.map((p, i) => {
          if (i === s.me) return null
          const hasPocket = !!t.vortex?.pocketed[i]
          const theirFree = t.counts[i] - (hasPocket ? 1 : 0)
          const ok = eligible.includes(i)
          return (
            <button
              key={i}
              className="swap-row"
              disabled={!ok}
              onClick={() => play(selected, { target: i })}
            >
              <Avatar face={p.face} />
              <div className="swap-info">
                <b>{p.name}</b>
                <small>
                  Вільних: {theirFree}
                  {hasPocket ? ' · +1 у Кишені' : ''}
                  {!ok ? (theirFree < 1 ? ' · нема вільних' : ' · різниця > 2') : ''}
                </small>
              </div>
              <span className="swap-action">{ok ? <Icon name="swap" /> : '—'}</span>
            </button>
          )
        })}
      </div>
      <button className="secondary" onClick={() => play(selected, {})}>
        Зіграти без обміну
      </button>
    </div>
  )
}
function Controls() {
  const s = useGame((g) => g.current)!
  return (
    <>
      {s.me === s.host ? (
        <button className="primary" onClick={() => manage({ type: 'back', code: s.code })}>
          Повернути всіх у кімнату
        </button>
      ) : (
        <p>Ведучий може повернути всіх у кімнату.</p>
      )}
      <button className="secondary" onClick={() => manage({ type: 'leave', code: s.code })}>
        Вийти з кімнати
      </button>
    </>
  )
}
function Result() {
  const s = useGame((g) => g.current)!,
    w = s.table!.winner!,
    last = topCard(s.table!)
  return (
    <>
      <div className="finish-art" aria-hidden>
        <svg className="finish-stripe" viewBox="0 0 480 124" preserveAspectRatio="none">
          {(s.deckId === 'vyr'
            ? ['#18162e', '#ffefd2', '#7a2ee0', '#e63ca8', '#25bce8', '#ffcc26', '#18162e']
            : ['#18162e', '#ffefd2', '#f2392b', '#ffcc26', '#07ba78', '#118aff', '#18162e']
          ).map((color, i) => (
            <path
              key={i}
              d="M-10 13 Q110 105 240 53 T490 70"
              transform={'translate(0 ' + i * 7 + ')'}
              fill="none"
              stroke={color}
              strokeWidth="8"
            />
          ))}
        </svg>
        <span className="finish-badge">
          {w < 0 ? (
            <Icon name="stack" />
          ) : (
            <>
              <Avatar face={s.players[w].face} />
              <svg
                className="crown"
                viewBox="0 0 90 60"
                fill="#ffce30"
                stroke="#18162e"
                strokeWidth="4"
                strokeLinejoin="round"
              >
                <path d="M17 51 6 12l23 15L45 4l16 23 23-15-11 39Z" />
                <rect x="15" y="43" width="60" height="12" rx="5" fill="#ff9d24" />
                <path d="m45 19 7 10-7 9-7-9Z" fill="#f34029" strokeWidth="3" />
                <circle cx="7" cy="12" r="5" />
                <circle cx="83" cy="12" r="5" />
              </svg>
            </>
          )}
        </span>
      </div>
      <div className="finish-body">
        <p className="finish-note">
          {w < 0 ? (
            'Ніхто більше не може ходити.'
          ) : w === s.me ? (
            'У тебе не залишилося карт.'
          ) : (
            <>
              Виграє <b>{s.players[w].name}</b>!
            </>
          )}
        </p>
        <div className="finish-card">
          <img className="card" src={img(last.file)} alt="" />
          <div>
            <small>Остання карта</small>
            <strong>{label(last)}</strong>
          </div>
        </div>
        <div className="finish-actions">
          {s.code ? (
            <Controls />
          ) : (
            <>
              <button className="primary" onClick={() => start('shuffle')}>
                <Icon name="replay" />
                Реванш
              </button>
              <button className="secondary" onClick={home}>
                До меню
              </button>
            </>
          )}
        </div>
      </div>
    </>
  )
}
function Settings() {
  const g = useGame(),
    s = g.current,
    vyr = (s?.deckId ?? g.deckId) === 'vyr'
  const sceneLabels = vyr
    ? [
        'Початкова сцена (4/6)',
        'Перетасувати карти',
        'За крок до Виру (5/6)',
        'Довга рука · 16 карт',
        'Відповідь на Вир',
      ]
    : [
        'Початкова сцена',
        'Перетасувати карти',
        'Чотири сімки',
        'Довга рука · 16 карт',
        'Спробувати добір',
      ]
  return (
    <>
      {s?.table && s.code && <Controls />}
      <label className="row">
        Звук карт
        <input type="checkbox" checked={g.sound} onChange={sound} />
      </label>
      <label className="row">
        Анімації
        <input type="checkbox" checked={g.motion} onChange={() => set({ motion: !g.motion })} />
      </label>
      <label className="row">
        Репліки Вжика
        <input
          type="checkbox"
          checked={g.banter}
          onChange={() => {
            set({ banter: !g.banter })
            try {
              localStorage.setItem('vzhukh.banter', g.banter ? 'off' : 'on')
            } catch {}
          }}
        />
      </label>
      {s?.table && !s.code ? (
        <>
          <div className="deck-switch-wrap">
            <b>Колода</b>
            <div className="deck-toggle" role="group" aria-label="Вибір колоди">
              {Array.from(decks.values(), (d) => (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={s.deckId === d.id}
                  onClick={() => start('intro', d.id)}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </div>
          <p>
            <b>Почати нову роздачу</b>
          </p>
          {(['intro', 'shuffle', 'sevens', 'long', 'draw'] as const).map((scene, i) => (
            <button key={scene} className={i ? 'secondary' : 'primary'} onClick={() => start(scene)}>
              {sceneLabels[i]}
            </button>
          ))}
        </>
      ) : (
        <button className="chunk gold" onClick={close}>
          Готово
        </button>
      )}
    </>
  )
}
export function Panel() {
  const { current: s, modal: mode, motion: enabled } = useGame()
  const entry = mode === 'create' || mode === 'join',
    end = mode === 'end',
    w = s?.table?.winner
  const outcome = w === -1 ? 'draw' : w === s?.me ? 'win' : 'loss'
  const title = {
    create: (
      <>
        Нова <em>кімната</em>
      </>
    ),
    join: (
      <>
        Увійти <em>за кодом</em>
      </>
    ),
    rules: 'Як грати',
    leave: s?.code ? 'Вийти з кімнати?' : 'Залишити гру?',
    profile: 'Твій профіль',
    prism: 'Обери колір',
    pocket: 'Сховати в Кишеню',
    swap: 'Підміна карт',
    prefs: 'Налаштування',
    end: outcome === 'draw' ? 'Нічия!' : outcome === 'win' ? 'Твоя перемога!' : 'Поразка!',
  }
  useLayoutEffect(() => {
    const previous = document.activeElement as HTMLElement
    const siblings = Array.from($('board').children).filter((el) => el.id !== 'shade') as HTMLElement[]
    for (const el of siblings) el.inert = true
    $('modal').focus({ preventScroll: true })
    return () => {
      for (const el of siblings) el.inert = false
      previous?.focus({ preventScroll: true })
    }
  }, [])
  return (
    <div
      id="shade"
      className={entry ? 'entry' : ''}
      onClick={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <img className="entry-brand" src="assets/brand/vzhukh.svg" alt="ВЖУХ!" width="1250" height="475" />
      <motion.section
        id="modal"
        initial={enabled ? { scale: 0.94, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.175 }}
        className={end ? 'result-modal' : mode === 'prism' ? 'prism-picker' : ''}
        data-outcome={end ? outcome : undefined}
        role="dialog"
        aria-modal
        aria-labelledby="heading"
        tabIndex={-1}
      >
        <button className="circle" id="close" hidden={end} aria-label="Закрити" onClick={close}>
          <Icon name="close" />
        </button>
        <h1 id="heading">{title[mode!]}</h1>
        <div id="content">
          {(entry || mode === 'profile') && <Entry />}
          {mode === 'prefs' && <Settings />}
          {mode === 'prism' && <Prism />}
          {mode === 'pocket' && <PocketPicker />}
          {mode === 'swap' && <SwapPicker />}
          {end && <Result />}
          {mode === 'leave' && (
            <>
              <p>
                {s?.code
                  ? s.table
                    ? 'Твоє місце за столом займе бот.'
                    : 'Твоє місце стане вільним.'
                  : 'Поточну роздачу буде завершено.'}
              </p>
              <button
                className="chunk gold"
                onClick={() => (s?.code ? manage({ type: 'leave', code: s.code }) : home())}
              >
                Вийти на головну
              </button>
            </>
          )}
          {mode === 'rules' && (
            <div className="rules">
              <p>
                <b>Скинь усі карти першим!</b> Колода «{activeDeck().name}» — на старті кожен отримує{' '}
                {activeDeck().handSize} карт.
              </p>
              <p>{activeDeck().rules.play}</p>
              <p>{activeDeck().rules.draw}</p>
              <div
                className={
                  'rule-icons' + (activeDeck().rules.actions.length > 4 ? ' six' : '')
                }
              >
                {activeDeck().rules.actions.map(([k, n]) => (
                  <div key={k}>
                    <img src={img(k)} alt="" />
                    {n}
                  </div>
                ))}
              </div>
              <p className="smallprint">{activeDeck().rules.note}</p>
              <button className="chunk gold" onClick={close}>
                Зрозуміло
              </button>
            </div>
          )}
        </div>
      </motion.section>
    </div>
  )
}
