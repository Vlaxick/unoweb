import { useState, useEffect, useLayoutEffect, useRef, type MouseEvent } from 'react'
import { Viewer } from './Viewer'
import { defaultDeck as deck } from '../shared/game'
import { Icon } from './Art'
import '../site/poster.css'
import '../design/gallery.css'
const reduced = matchMedia('(prefers-reduced-motion:reduce)')
const folds = new WeakMap<HTMLDetailsElement, Animation>()
function fold(e: MouseEvent) {
  const item = e.currentTarget.parentElement as HTMLDetailsElement,
    answer = item.querySelector('.answer')!
  const old = folds.get(item)
  if (!old && reduced.matches) return
  e.preventDefault()
  const closing = item.open && !item.classList.contains('closing')
  item.classList.toggle('closing', closing)
  if (old) return old.reverse()
  item.open = true
  const frames = [
    { height: '0px', opacity: 0 },
    { height: answer.getBoundingClientRect().height + 'px', opacity: 1 },
  ]
  const a = answer.animate(closing ? frames.reverse() : frames, {
    duration: 310,
    fill: 'both',
    easing: 'cubic-bezier(.3,0,.18,1)',
  })
  folds.set(item, a)
  a.onfinish = () => {
    item.open = !item.classList.contains('closing')
    item.classList.remove('closing')
    a.cancel()
    folds.delete(item)
  }
}
const fan = [
  ['yellow-boost', 'Ривок'],
  ['green-reverse', 'Розворот'],
  ['blue-plus2', 'Вантаж +2'],
  ['red-7', 'Червона сімка'],
]
const labels = ['Синя сімка', 'Жовта четвірка', 'Червона сімка']
const hand = ['blue-7', 'yellow-4', 'red-7'].map((file) => deck.cards.find((c) => c.file === file)!)
const demo = { deckId: deck.id, color: 'red', pile: [deck.cards.find((c) => c.file === 'red-3')!] }
const opening = 'На столі червона трійка. Яку сімку зіграєш першою?'
export function Poster() {
  const [menu, toggle] = useState(false),
    [viewer, show] = useState(''),
    [index, turn] = useState(0)
  const [chosen, choose] = useState<number[]>([]),
    [hint, say] = useState(opening)
  const done = chosen.length === 2,
    from = useRef<DOMRect | null>(null)
  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView()
  }, [])
  useEffect(() => {
    if (!menu) return
    const outside = (e: Event) => {
      if (!(e.target as Element).closest('#menu')) toggle(false)
    }
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        toggle(false)
        document.getElementById('menu')?.focus()
      }
    }
    document.addEventListener('click', outside)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('click', outside)
      document.removeEventListener('keydown', esc)
    }
  }, [menu])
  useLayoutEffect(() => {
    if (index && !reduced.matches)
      document.querySelector('.fan img')!.animate(
        [
          { opacity: 0, translate: '-22% 10%' },
          { opacity: 1, translate: '0 0' },
        ],
        330,
      )
  }, [index])
  function pick(i: number, button: HTMLButtonElement) {
    const c = hand[i]
    if (chosen.length ? !deck.pair(hand[chosen[0]], c) : !deck.legal(demo, c)) {
      say(
        chosen.length
          ? 'Для пари потрібна ще одна сімка іншого кольору.'
          : i === 0
            ? 'Синя сімка не збігається з червоною трійкою. Почни з червоної.'
            : 'Четвірка не підходить. Знайди сімку кольору верхньої карти.',
      )
      if (!reduced.matches)
        button.animate([{ translate: '-5px' }, { translate: '5px' }, { translate: '0' }], 180)
      return
    }
    from.current = button.getBoundingClientRect()
    choose([...chosen, i])
    say(
      chosen.length
        ? 'Вжух! Дві карти за один хід. Тепер на столі синя сімка, а в тебе залишилася одна карта.'
        : 'Так! Тепер додай сімку іншого кольору, щоб зіграти пару.',
    )
  }
  function reset() {
    choose([])
    say(opening)
  }
  useLayoutEffect(() => {
    if (!from.current) return
    if (!chosen.length) {
      document.querySelector<HTMLButtonElement>('#picks button')!.focus({ preventScroll: true })
      return
    }
    const el = document.querySelector('#pile img:last-child')!,
      to = el.getBoundingClientRect()
    if (!reduced.matches)
      el.animate(
        [
          { translate: from.current.x - to.x + 'px ' + (from.current.y - to.y) + 'px', scale: 1.2 },
          { translate: '0 0', scale: 1 },
        ],
        { duration: 330, easing: 'ease-out' },
      )
    if (done) document.getElementById('practice')?.focus({ preventScroll: true })
  }, [chosen])
  return (
    <>
      <main id="site">
        <div className="sun" id="top">
          <header className="wrap">
            <a className="logo" href="#top">
              <img src="assets/brand/vzhukh.svg" width="1250" height="475" alt="ВЖУХ!" />
            </a>
            <nav id="links" className={menu ? 'open' : ''} aria-label="Розділи">
              <a href="#try">Як грати</a>
              <a href="#deck">Колода</a>
              <a href="#faq">Запитання</a>
            </nav>
            <a className="push small" href="play.html#join">
              <span data-icon="">
                <Icon name="hash" />
              </span>
              Увійти за кодом
            </a>
            <button
              id="menu"
              aria-label="Меню"
              aria-expanded={menu}
              aria-controls="links"
              onClick={() => toggle(!menu)}
            >
              <Icon name={menu ? 'close' : 'menu'} />
            </button>
          </header>
          <div className="intro wrap">
            <div className="pitch">
              <div className="facts">
                <span data-icon="">
                  <Icon name="players" />
                </span>
                2–6 гравців<i></i>
                <span data-icon="">
                  <Icon name="clock" />
                </span>
                5–10 хв
              </div>
              <h1>
                Скинь усі
                <br />
                карти <em>першим!</em>
              </h1>
              <p>
                Карткова гра для компанії. Скидай до чотирьох карт за хід, змінюй колір і даруй друзям +2 за
                крок до перемоги.
              </p>
              <div className="buttons">
                <a className="push red" href="play.html">
                  <span data-icon="">
                    <Icon name="start" />
                  </span>
                  Почати гру
                </a>
                <a className="push" href="#try">
                  <span data-icon="">
                    <Icon name="stack" />
                  </span>
                  Спробувати хід
                </a>
              </div>
            </div>
            <div className="art">
              <svg className="trail" viewBox="0 0 880 500" aria-hidden="true">
                <defs>
                  <path id="swoop" d="M25 367C320 282 392 502 633 258S828 137 990 94" />
                </defs>
                <g fill="none">
                  <use href="#swoop" stroke="#17152d" strokeWidth="217" />
                  <use href="#swoop" stroke="#fff5da" strokeWidth="205" />
                  <use href="#swoop" stroke="#f63526" strokeWidth="188" />
                  <use href="#swoop" stroke="#ff8e25" strokeWidth="151" y="19" />
                  <use href="#swoop" stroke="#ffcf39" strokeWidth="125" y="32" />
                  <use href="#swoop" stroke="#00a770" strokeWidth="93" y="48" />
                  <use href="#swoop" stroke="#1a74e8" strokeWidth="58" y="66" />
                  <use href="#swoop" stroke="#302479" strokeWidth="25" y="82" />
                </g>
              </svg>
              <svg className="ink" viewBox="0 0 600 530" aria-hidden="true">
                <defs>
                  <path id="twinkle" d="M0-27Q3-4 22 0Q3 4 0 27Q-4 4-22 0Q-4-4 0-27Z" />
                  <path
                    id="burst"
                    d="M-11-14l-20-39 12-5 13 41zm-7 6-40-21 6-10 36 26zm21-10 3-30 10 2-8 29Z"
                  />
                </defs>
                <g fill="currentColor">
                  <use href="#burst" transform="translate(108 147) rotate(-5)" />
                  <use href="#burst" transform="translate(539 100) rotate(90) scale(.95)" />
                  <use href="#twinkle" x="175" y="55" />
                  <use href="#twinkle" x="64" y="393" />
                  <use href="#twinkle" transform="translate(545 462) scale(.72)" />
                </g>
                <g fill="#fff8df">
                  <use href="#twinkle" transform="translate(141 70) scale(.55)" />
                  <use href="#twinkle" transform="translate(448 44) scale(.8)" />
                  <use href="#twinkle" transform="translate(35 362) scale(.52)" />
                  <use href="#twinkle" x="578" y="427" />
                </g>
              </svg>
              <button
                className={index ? 'fan flipped' : 'fan'}
                aria-label="Перегорнути карти"
                onClick={() => turn(index + 1)}
              >
                {fan.map((_, i) => {
                  const [file, alt] = fan[(i + 4 - (index % 4)) % 4]
                  return <img className="card" key={file} src={deck.art + file + '.webp'} alt={alt} />
                })}
                <span className="flip">
                  Гортай карти
                  <svg viewBox="0 0 116 61" aria-hidden="true">
                    <path
                      d="M4 43c32 21 76 14 67-4s-37 10-3 13Q99 53 111 7m-19 14L111 6l1 23"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </button>
            </div>
          </div>
          <svg className="wave" preserveAspectRatio="none" viewBox="0 0 1440 80" aria-hidden="true">
            <path d="M-5 0H1445V42C1020 152 515-55-5 52Z" fill="#ffcf39" stroke="#18162e" strokeWidth="6" />
          </svg>
        </div>
        <section className="felt" id="try" aria-labelledby="try-title">
          <div className="wrap two">
            <div className="lesson">
              <h2 id="try-title">
                Твій <em>хід!</em>
              </h2>
              <p>
                Зіграй карту того ж кольору, числа або дії, що й на столі. Карти з однаковим числом можна
                скинути разом. Кожен колір — лише раз.
              </p>
              <p className="task" role="status" id="hint">
                {hint}
              </p>
              <button id="repeat" className="light" hidden={!done} onClick={reset}>
                <span data-icon="">
                  <Icon name="replay" />
                </span>
                Ще раз
              </button>
            </div>
            <div className="sample" role="group" aria-label="Спробуй зіграти пару">
              <div className="discard">
                <img src="assets/decks/pererva/back.webp" className="card" alt="Колода" />
                <div id="pile">
                  <img src="assets/decks/pererva/red-3.webp" className="card" alt="Червона трійка" />
                  {chosen.map((i) => (
                    <img key={i} className="card" src={deck.art + hand[i].file + '.webp'} alt={labels[i]} />
                  ))}
                </div>
              </div>
              <div id="picks" style={{ visibility: done ? 'hidden' : 'visible' }}>
                {hand.map((c, i) => (
                  <button
                    key={i}
                    disabled={done || chosen.includes(i)}
                    style={{ visibility: done || chosen.includes(i) ? 'hidden' : 'visible' }}
                    onClick={(e) => pick(i, e.currentTarget)}
                  >
                    <img className="card" src={deck.art + c.file + '.webp'} alt={labels[i]} />
                  </button>
                ))}
              </div>
              <a className="push gold" id="practice" href="play.html#table" hidden={!done}>
                <span data-icon="">
                  <Icon name="bot" />
                </span>
                Грати з ботами
              </a>
            </div>
          </div>
        </section>
        <section className="paper" id="deck" aria-labelledby="deck-title">
          <div className="wrap">
            <h2 id="deck-title">
              Що в <em>колоді?</em>
            </h2>
            <p>У колоді «Хвиля» 92 карти. Ось чотири дії, які змінюють хід гри.</p>
            <div className="effects">
              <article>
                <button
                  className="feature-card"
                  onClick={() => show('yellow-boost')}
                  aria-label="Роздивитися карту «Ривок»"
                  aria-haspopup="dialog"
                >
                  <img loading="lazy" className="card" src="assets/decks/pererva/yellow-boost.webp" alt="" />
                  <span data-icon="">
                    <Icon name="inspect" />
                  </span>
                </button>
                <h3>Ривок</h3>
                <p>Одразу ходиш ще раз. Зручно, коли в руці дві карти одного кольору.</p>
              </article>
              <article>
                <button
                  className="feature-card"
                  onClick={() => show('green-reverse')}
                  aria-label="Роздивитися карту «Розворот»"
                  aria-haspopup="dialog"
                >
                  <img loading="lazy" className="card" src="assets/decks/pererva/green-reverse.webp" alt="" />
                  <span data-icon="">
                    <Icon name="inspect" />
                  </span>
                </button>
                <h3>Розворот</h3>
                <p>Гравці ходять у зворотному порядку. Граєте вдвох? Хід знову твій.</p>
              </article>
              <article>
                <button
                  className="feature-card"
                  onClick={() => show('blue-plus2')}
                  aria-label="Роздивитися карту «Вантаж»"
                  aria-haspopup="dialog"
                >
                  <img loading="lazy" className="card" src="assets/decks/pererva/blue-plus2.webp" alt="" />
                  <span data-icon="">
                    <Icon name="inspect" />
                  </span>
                </button>
                <h3>Вантаж</h3>
                <p>Наступний гравець бере дві карти й робить свій хід.</p>
              </article>
              <article>
                <button
                  className="feature-card"
                  onClick={() => show('prism')}
                  aria-label="Роздивитися карту «Призма»"
                  aria-haspopup="dialog"
                >
                  <img loading="lazy" className="card" src="assets/decks/pererva/prism.webp" alt="" />
                  <span data-icon="">
                    <Icon name="inspect" />
                  </span>
                </button>
                <h3>Призма</h3>
                <p>Зіграй на будь-яку карту й вибери новий колір.</p>
              </article>
            </div>
            <button className="push gold" id="showDeck" onClick={() => show('red-7')} aria-haspopup="dialog">
              <span data-icon="">
                <Icon name="stack" />
              </span>
              Переглянути колоду
            </button>
          </div>
        </section>
        <section className="paper" id="faq" aria-labelledby="faq-title">
          <div className="wrap">
            <h2 id="faq-title">
              Запитання<span aria-hidden="true">?</span>
            </h2>
            <div className="answers">
              <details>
                <summary onClick={fold}>
                  Як почати партію?<span aria-hidden="true"></span>
                </summary>
                <div className="answer">
                  <p>
                    Натисни «Почати гру». У меню можна одразу зіграти з трьома ботами або створити кімнату на
                    2–6 місць. Щойно є хоча б один суперник, натисни «Роздати карти».
                  </p>
                </div>
              </details>
              <details>
                <summary onClick={fold}>
                  Як грати разом за кодом?<span aria-hidden="true"></span>
                </summary>
                <div className="answer">
                  <p>
                    {import.meta.env.MODE === 'static'
                      ? 'У цій версії відкрий запрошення в іншій вкладці цього браузера й введи інший нік.'
                      : 'Створи кімнату й надішли друзям запрошення або шість цифр коду. Усі мають відкрити гру на тому самому сервері.'}{' '}
                    Для перевірки з ботами скористайся <a href="play.html#room=247369">демокодом 247369</a>.
                  </p>
                </div>
              </details>
              <details>
                <summary onClick={fold}>
                  Скільки карт отримує кожен?<span aria-hidden="true"></span>
                </summary>
                <div className="answer">
                  <p>
                    На початку роздачі в кожного шість карт. Хто першим скине всі, той виграв. Очки рахувати
                    не потрібно.
                  </p>
                </div>
              </details>
              <details>
                <summary onClick={fold}>
                  Що робити, якщо немає ходу?<span aria-hidden="true"></span>
                </summary>
                <div className="answer">
                  <p>
                    Візьми одну карту із закритої колоди. Черга перейде далі, а зіграти нову карту зможеш уже
                    наступного ходу.
                  </p>
                </div>
              </details>
              <details>
                <summary onClick={fold}>
                  Чи потрібно щось встановлювати?<span aria-hidden="true"></span>
                </summary>
                <div className="answer">
                  <p>
                    Гра працює в браузері на телефоні й ноутбуці. Нічого завантажувати чи встановлювати не
                    потрібно. Звук спочатку вимкнено.
                  </p>
                </div>
              </details>
            </div>
          </div>
        </section>
        <footer>
          <div className="wrap">
            <a className="logo" href="#top">
              <img src="assets/brand/vzhukh.svg" width="1250" height="475" alt="ВЖУХ! — нагору" />
            </a>
            <a className="light" href="play.html#join">
              Увійти за кодом
            </a>
            <a className="push gold" href="play.html">
              <span data-icon="">
                <Icon name="start" />
              </span>
              Почати гру
            </a>
          </div>
        </footer>
      </main>
      {viewer && <Viewer initial={viewer} onClose={() => show('')} />}
    </>
  )
}
