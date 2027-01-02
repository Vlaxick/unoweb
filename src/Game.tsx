import { useEffect, useLayoutEffect, useState } from 'react'
import { busy, close, get, modal, set, useGame } from './store'
import { Avatar, Icon } from './Art'
import { Decor, Rail } from './Decor'
import { Table } from './Table'
import { Dealer } from './Dealer'
import { Chat } from './Chat'
import { Room, Welcome } from './Lobby'
import { Panel, sound } from './Panels'
import { Viewer } from './Viewer'
import '../table/style.css'
import '../lobby/style.css'
import '../design/gallery.css'
import '../table/social.css'
import styles from './Game.module.css'

function keys(e: KeyboardEvent) {
  if (e.metaKey || e.ctrlKey || e.altKey || document.querySelector('dialog[open]')) return
  const g = get()
  if (e.key === 'Escape') {
    if (g.intro) set({ intro: false })
    else if (g.modal) close()
    else if (g.chat) set({ chat: false })
    else if (!busy()) set({ selected: [] })
    return
  }
  if (!g.current?.table || g.modal || busy()) return
  if (/^[1-9]$/.test(e.key)) document.querySelectorAll<HTMLButtonElement>('#hand button')[+e.key - 1]?.click()
  if (e.key === 'Enter' && g.selected.length && document.activeElement === document.body)
    document.getElementById('play')?.click()
}
export function Game() {
  const g = useGame(),
    s = g.current,
    p = g.profile,
    deckId = s?.deckId ?? g.deckId
  const [gallery, show] = useState(false)
  useEffect(() => {
    document.addEventListener('keydown', keys)
    return () => document.removeEventListener('keydown', keys)
  }, [])
  useLayoutEffect(() => {
    document.body.classList.toggle('still', !g.motion)
  }, [g.motion])
  useEffect(() => {
    document.title =
      'ВЖУХ! · ' + (s?.table ? 'Ігровий стіл' : s ? 'Кімната ' + s.code : 'Скинь усі карти першим!')
  }, [s?.code, !!s?.table])
  return (
    <>
      <div className={styles.viewport}>
        <main id="board" data-view={s?.table ? 'play' : s ? 'room' : 'home'} data-deck={deckId}>
          <Decor deckId={deckId} />
          {!s ? <Welcome gallery={() => show(true)} /> : !s.table ? <Room /> : null}
          <Rail deckId={deckId} />
          <header>
            <button id="profile" aria-label="Змінити профіль" onClick={() => modal('profile')}>
              <Avatar face={p.face} />
              <span className="nick">{p.name}</span>
              <Icon name="pen" />
            </button>
            <button id="homeLink" aria-label="На головну" onClick={() => modal('leave')}>
              <img className="logo" src="assets/brand/vzhukh.svg" width="1250" height="475" alt="ВЖУХ!" />
            </button>
            <nav>
              <button
                id="exitRound"
                className="circle"
                aria-label="Вийти з гри"
                onClick={() => modal('leave')}
              >
                <Icon name="exit" />
              </button>
              <button
                id="sound"
                className="circle"
                aria-label={g.sound ? 'Вимкнути звук' : 'Увімкнути звук'}
                onClick={sound}
              >
                <Icon name={g.sound ? 'volume' : 'mute'} />
              </button>
              <button id="help" className="circle" aria-label="Правила гри" onClick={() => modal('rules')}>
                <Icon name="help" />
              </button>
              <button
                id="settings"
                className="circle"
                aria-label="Налаштування"
                onClick={() => modal('prefs')}
              >
                <Icon name="gear" />
              </button>
            </nav>
          </header>
          {s?.table && (
            <>
              <Table key={s.deal} />
              {g.intro && <Dealer snapshot={s} />}
              <Chat />
            </>
          )}
          <div id="notice" role="status" hidden={!g.notice}>
            {g.notice}
          </div>
          {g.disconnected && s?.code && (
            <div role="status" className={styles.connection}>
              Відновлюємо зв’язок…
            </div>
          )}
          {g.modal && <Panel key={g.modal} />}
        </main>
      </div>
      {gallery && <Viewer onClose={() => show(false)} />}
    </>
  )
}
