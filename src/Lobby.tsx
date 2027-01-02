import { useEffect, useState } from 'react'
import { demo } from '../shared/model'
import { defaultDeck, decks } from '../shared/game'
import { Avatar, Icon } from './Art'
import {
  activeDeck,
  close,
  img,
  invitation,
  manage,
  modal,
  notify,
  peek,
  request,
  save,
  start,
  useGame,
} from './store'
import { offline } from './transport'
const hint = offline
  ? 'Код діє в іншій вкладці цього браузера.'
  : 'Запроси друзів за посиланням або кодом кімнати.'
export function Welcome({ gallery }: { gallery: () => void }) {
  return (
    <section id="welcome" aria-label="Головна">
      <div className="hero">
        <h1>
          <img src="assets/brand/vzhukh.svg" width="1250" height="475" alt="ВЖУХ!" />
        </h1>
        <p>Скинь усі карти першим!</p>
        <div className="menu">
          <button className="chunk red" onClick={() => modal('create')}>
            <span>
              <Icon name="add" />
            </span>
            Створити кімнату
          </button>
          <button className="chunk cream" onClick={() => modal('join')}>
            <span>
              <Icon name="hash" />
            </span>
            Увійти за кодом
          </button>
          <button className="plain solo" onClick={() => start('intro')}>
            <span>
              <Icon name="bot" />
            </span>
            Грати з ботами
          </button>
        </div>
      </div>
      <div className="lowernav">
        <a id="about" className="plain" href="index.html">
          Про гру
        </a>
        <button className="plain" onClick={() => modal('rules')}>
          <Icon name="book" />
          Як грати
        </button>
        <button className="plain" onClick={gallery} aria-haspopup="dialog">
          <Icon name="stack" />
          Колода
        </button>
      </div>
    </section>
  )
}
export function Entry() {
  const { profile, modal: mode } = useGame()
  const [name, nick] = useState(profile.name),
    [face, choose] = useState(profile.face),
    [code, change] = useState(mode === 'join' ? invitation : '')
  const [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [note, show] = useState('')
  const join = mode === 'join',
    create = mode === 'create'
  useEffect(() => {
    show('')
    if (code.length !== 6) return
    if (code === demo) return show('За столом уже два боти. Ти вирішуєш, коли роздати карти.')
    let live = true
    peek(code)
      .then((info) => {
        if (!live) return
        show(
          info.reason ||
            'Місць зайнято ' + info.names.length + ' з ' + info.capacity + ' · ' + info.names.join(', '),
        )
        if (info.names.includes(profile.name)) {
          nick((n) => (n === profile.name ? '' : n))
          const free = [0, 1, 2, 3, 4, 5].find((f) => !info.faces.includes(f))
          if (free !== undefined) choose(free)
        }
      })
      .catch((e) => {
        if (live) show(e.message)
      })
    return () => {
      live = false
    }
  }, [code, profile.name])
  return (
    <form
      id="menuForm"
      onInput={() => fail('')}
      onSubmit={async (e) => {
        e.preventDefault()
        const p = { name: name.trim(), face }
        if (!p.name) return fail('Введи нік')
        const form = new FormData(e.currentTarget)
        wait(true)
        try {
          if (create || join) {
            if (join && code !== demo) await request({ type: 'join', profile: p, code })
            else
              await request({
                type: 'create',
                deckId: String(form.get('deck') || defaultDeck.id),
                capacity: Number(form.get('capacity') || 4),
                practice: join,
                profile: p,
              })
          } else close()
          save(p)
        } catch (e) {
          fail((e as Error).message)
          wait(false)
        }
      }}
    >
      <div className="fields">
        <label htmlFor="nickname">Твій нік</label>
        <div className="field">
          <button
            type="button"
            id="faceButton"
            className="facepick"
            aria-label="Змінити аватар"
            onClick={() => choose((face + 1) % 6)}
          >
            <Avatar face={face} />
            <Icon name="replay" />
          </button>
          <input
            id="nickname"
            type="text"
            value={name}
            onChange={(e) => nick(e.target.value)}
            onFocus={(e) => e.target.select()}
            autoComplete="nickname"
            maxLength={14}
            placeholder="Введи нік"
            required
          />
        </div>
      </div>
      {create ? (
        <>
          <fieldset>
            <legend>Кількість місць</legend>
            <div className="sizes">
              {['blue', 'green', 'red', 'yellow', 'blue'].map((color, i) => (
                <label key={i}>
                  <input
                    type="radio"
                    name="capacity"
                    value={i + 2}
                    aria-label={String(i + 2)}
                    defaultChecked={i === 2}
                  />
                  <span>
                    <img alt="" src={img(color + '-' + (i + 2))} />
                    <Icon name="tick" />
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          {decks.size > 1 && (
            <label>
              Колода{' '}
              <select name="deck">
                {Array.from(decks, ([id, d]) => (
                  <option value={id} key={id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p className="smallprint">{hint}</p>
        </>
      ) : join ? (
        <>
          <div className="fields">
            <label htmlFor="codeInput">Код кімнати</label>
            <div className="code-strip">
              <div aria-hidden>
                {Array.from({ length: 6 }, (_, i) => (
                  <span key={i} />
                ))}
              </div>
              <input
                id="codeInput"
                type="text"
                value={code}
                onChange={(e) => change(e.target.value.replace(/\D/g, '').slice(0, 6))}
                onPaste={(e) => {
                  const digits = e.clipboardData.getData('text').match(/(?:room=)?(\d{6})/)
                  if (digits) {
                    e.preventDefault()
                    change(digits[1])
                    fail('')
                  }
                }}
                inputMode="numeric"
                autoComplete="off"
                aria-describedby="codeHint"
                required
              />
            </div>
          </div>
          <div className="demo">
            <span>Немає коду?</span>
            <button
              type="button"
              className="link"
              id="demo"
              onClick={() => {
                change(demo)
                fail('')
              }}
            >
              <Icon name="bot" />
              Демокод {demo}
            </button>
          </div>
          <p className="smallprint" id="codeHint" role="status">
            {note || hint}
          </p>
        </>
      ) : (
        <div className="faces">
          {['Кіт', 'Жабка', 'Пінгвін', 'Ведмідь', 'Зайчик', 'Єнот'].map((title, i) => (
            <button
              className="facepick"
              key={title}
              type="button"
              aria-label={title}
              aria-pressed={face === i}
              onClick={() => choose(i)}
            >
              <Avatar face={i} />
            </button>
          ))}
        </div>
      )}
      <div className="alert" role="alert">
        {error}
      </div>
      <button className={'chunk ' + (create || join ? 'red' : 'gold')} disabled={busy}>
        {create ? (
          <>
            <Icon name="add" />
            Створити кімнату
          </>
        ) : join ? (
          <>
            <Icon name="enter" />
            Увійти в кімнату
          </>
        ) : (
          'Зберегти'
        )}
      </button>
    </form>
  )
}
export function Room() {
  const s = useGame((g) => g.current)!,
    owner = s.me === s.host,
    { code, players, capacity } = s
  async function copy(link: boolean) {
    const value = link ? location.origin + location.pathname + '#room=' + code : code
    try {
      if (link && navigator.share && !offline) return await navigator.share({ url: value, title: 'ВЖУХ!' })
      await navigator.clipboard.writeText(value)
      notify(link ? 'Посилання скопійовано' : 'Код скопійовано')
    } catch (e) {
      if ((e as Error).name !== 'AbortError') window.prompt('Скопіюй запрошення', value)
    }
  }
  return (
    <section id="waiting" aria-label="Кімната">
      <div className="ticket">
        <div className="row">
          <h1>Кімната</h1>
          <button className="leave" onClick={() => modal('leave')}>
            <Icon name="exit" />
            Вийти
          </button>
        </div>
        <div className="roomcode">
          <button className="copy-code" onClick={() => copy(false)} aria-label={'Скопіювати код ' + code}>
            <span className="digits">{code}</span>
            <Icon name="copy" />
          </button>
          <button className="copy" onClick={() => copy(true)}>
            <Icon name="share" />
            Запросити
          </button>
        </div>
        <p className="smallprint">
          «{activeDeck().name}» · {s.practice ? 'Демокімната. Ти керуєш роздачею.' : hint}
        </p>
        <div className="players">
          <h2>
            Гравці{' '}
            <span>
              {players.length} / {capacity}
            </span>
          </h2>
          <div className="people">
            {players.map((p, i) => (
              <div className="who" key={i}>
                <Avatar face={p.face} />
                <div>
                  <b>{p.name}</b>
                  <small>
                    {i === s.me ? 'Ти · ' : ''}
                    {p.bot ? 'Бот' : s.host === i ? 'Ведучий' : 'Гравець'}
                  </small>
                </div>
                {p.bot && owner && (
                  <button
                    className="remove"
                    aria-label={'Прибрати бота ' + p.name}
                    onClick={() => manage({ type: 'remove', seat: i, code })}
                  >
                    <Icon name="close" />
                  </button>
                )}
              </div>
            ))}
            {Array.from({ length: capacity - players.length }, (_, i) =>
              owner ? (
                <button key={i} className="who vacant" onClick={() => manage({ type: 'bot', code })}>
                  <Icon name="add" />
                  Додати бота
                </button>
              ) : (
                <div className="who vacant" key={i}>
                  Вільно
                </div>
              ),
            )}
          </div>
        </div>
        {owner ? (
          <button
            className="chunk red"
            disabled={players.length < 2}
            onClick={() => manage({ type: 'start', code })}
          >
            <Icon name="stack" />
            Роздати карти
          </button>
        ) : (
          <div className="wait-copy">Ведучий готує роздачу…</div>
        )}
      </div>
    </section>
  )
}
