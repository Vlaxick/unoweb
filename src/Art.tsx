// Local vector artwork. All portraits share the same circular crop.
const portraits = [
  [
    '#fcbb36',
    `<path d="M13 98Q8 76 16 51L13 18Q14 11 43 30Q53 27 66 30Q93 9 93 20L91 55Q106 93 84 104Z" fill="#ff9340"/>
  <path d="M21 28l11 8-9 8m59-16L71 37l11 8" fill="#e65536" stroke="none"/>
  <path d="M35 32l5 11m12-15 1 12m13-9-3 10" stroke="#b44c2b"/>
  <path d="M31 96q-4-26 22-26t23 26" fill="#fff5d4" stroke="none"/>
  <path d="M20 54h66M22 54q0 26 16 21 10-1 12-21m7 0q0 25 17 21 12-2 12-21" fill="#19192d" stroke-width="6"/>
  <path d="M30 61l4-3m32 4 4-4" stroke="#fff6d7" stroke-width="4"/>
  <path d="M19 82l-14-2m16 7L8 90m79-9 15-4m-15 9 14 3" stroke-width="3"/>
  <path d="M48 78h10l-5 4Z" fill="#201628"/><path d="M42 85q4 4 11-1 6 5 11 0" fill="none"/>`,
  ],
  [
    '#f49bbc',
    `<path d="M10 90Q0 64 19 47 9 18 36 18q12 0 19 13 12-21 32-8 12 8 5 27 19 23-4 50H19Z" fill="#6bc34f"/>
  <path d="M20 95q11-36 61-13l9 20" stroke="none" fill="#cbe757"/>
  <g fill="#fffbe1"><circle cx="33" cy="40" r="15"/><circle cx="76" cy="40" r="15"/></g>
  <g fill="#17172c"><circle cx="38" cy="42" r="6"/><circle cx="80" cy="42" r="6"/></g>
  <path d="M29 61q24 12 50 0-23 40-50 0" fill="#723135"/>
  <path d="M41 73q12-6 26 0-13 10-26 0" stroke="none" fill="#ff8296"/>
  <path d="M19 30q5-11 16-10m28 1q10-4 19 5" fill="none" stroke="#ddf898" stroke-width="5"/>
  <path d="M17 59h7m59 0h7" stroke="#ff9b77" stroke-width="6"/>`,
  ],
  [
    '#81ccfc',
    `<path d="M15 98q2-80 41-80 39 0 38 80Z" fill="#363550"/>
  <path d="M24 98Q17 38 39 40q11 0 15 12 7-19 22-10 13 10 10 56" fill="#fff9de"/>
  <path d="M18 32q4-29 36-28 35 1 35 29Z" fill="#fb4d36"/>
  <rect x="13" y="22" width="80" height="15" rx="6" fill="#ff6744"/>
  <path d="M37 60v5m35-5v5" stroke-width="7"/>
  <path d="M23 73h7m47 0h7" stroke="#fc958a" stroke-width="6"/>
  <path d="M25 23l4-6 4 6 4-6 4 6" fill="none" stroke="#fff2ca" stroke-width="2.5"/>
  <path d="M41 70Q54 55 67 70L53 80Z" fill="#ffab2b"/>
  <path d="M26 78h10m35 0h10" stroke="#ff8d79" stroke-width="5"/>`,
  ],
  [
    '#c2a1f8',
    `<path d="M20 52Q0 20 19 20q9-2 18 12 38-6 53 16l9 34-17 16-58 2q-15-17-4-48Z" fill="#b07648"/>
  <path d="M22 29q6-7 11-1l-8 8" stroke="none" fill="#edaf83"/>
  <path d="M51 97q-23-37 20-40 31-17 32 12 4 28-52 28" fill="#efc289"/>
  <ellipse cx="80" cy="61" rx="13" ry="9" fill="#281c29"/>
  <path d="M34 55l11 1m20-10h9M61 77q7 8 15 0" fill="none" stroke-width="5"/>
  <path d="M20 60Q1 32 39 18q35-14 54 20" fill="none" stroke-width="9"/>
  <rect x="9" y="48" width="25" height="37" rx="11" fill="#fa6042"/>
  <path d="M16 59h9m-9 7h9m-9 7h9" stroke="#ffc343" stroke-width="3"/>`,
  ],
  [
    '#73dfd5',
    `<path d="M21 47Q1 8 14 6T45 37L62 37Q76 0 90 6T87 51Q110 95 79 104H28Q-4 91 21 47Z" fill="#fff7dc"/>
  <path d="M19 17l14 26m51-26L72 43" stroke="#f78292" stroke-width="8"/>
  <path d="M16 45Q53 28 92 45L95 56Q55 42 13 56Z" fill="#ff4924"/>
  <path d="M36 65v6m35-6v6" stroke-width="7"/>
  <path d="M18 78h8m55 0h8" stroke="#ff98a2" stroke-width="6"/>
  <path d="M49 84h10v10H49Z" fill="white" stroke-width="3"/>
  <path d="M41 82q7 7 13-2 5 8 13 2" fill="none"/>
  <path d="M50 76h8l-4 4Z" fill="#16172b"/>`,
  ],
  [
    '#ff9473',
    `<path d="M13 49Q-3 6 16 12L38 26Q55 19 70 26L92 12Q111 6 95 49L106 75Q58 125 2 75Z" fill="#a6b7cf"/>
  <path d="M15 25l11 9-8 7m75-16-11 9 8 7" fill="#343148"/>
  <path d="M8 70Q31 35 49 63L54 78 59 63Q77 35 100 70L85 80 71 81 54 89 37 81 23 80Z" fill="#312c43"/>
  <path d="M30 70q5-11 11 0m26 0q5-11 11 0" fill="none" stroke="#fff4d2" stroke-width="5"/>
  <path d="M35 92Q42 64 54 75 68 65 73 92Q55 107 35 92" fill="#fff5d5" stroke="none"/>
  <path d="M46 78Q54 75 62 78L54 85Z" fill="#19162b"/>
  <path d="M48 89q6 6 12 0M36 44l6-3m24 0 6 3" fill="none"/>`,
  ],
]

export function Avatar({ face }: { face: number }) {
  const [background, art] = portraits[face]
  return (
    <svg className="portrait" viewBox="0 0 108 108" aria-hidden="true" style={{ background }}>
      <g
        stroke="#19162b"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        dangerouslySetInnerHTML={{ __html: art }}
      />
    </svg>
  )
}
const icons: Record<string, string> = {
  stack:
    '<rect x="9" y="4" width="11" height="16" rx="2" transform="rotate(10 14 12)"/><path d="M6 6l-2 .5q-2 .5-1.5 3l2.2 10q.4 2 3 1.5"/>',
  volume: '<path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
  mute: '<path d="M3 9h4l5-5v16l-5-5H3zM16 10l5 5m-5 0 5-5"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2.2Q12 12 12 14m0 3v.1"/>',
  gear: '<path d="m9.5 4 .6-2h3.8l.6 2 2.3 1.3 2.2-.4 2 3.4-1.6 1.8v3.8l1.6 1.8-2 3.4-2.2-.4-2.3 1.3-.6 2h-3.8l-.6-2-2.3-1.3-2.2.4-2-3.4 1.6-1.8v-3.8L3 8.3l2-3.4 2.2.4z"/><circle cx="12" cy="12" r="3.5"/>',
  sort: '<path d="M4 6h10M4 11h7M4 16h4M17 9v11m-4-4 4 4 4-4"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14q4 5 8 0M9 9v.5m6-.5v.5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  bolt: '<path fill="currentColor" d="M13 2 4 14h7l-1 8 10-13h-8z"/>',
  replay: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  inspect: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  start: '<path fill="currentColor" d="M5 4q0-2 2-1l13 8q1.5 1 0 2L7 21q-2 1-2-1z"/>',
  players:
    '<circle cx="9" cy="7" r="4"/><path d="M2 21v-1a7 7 0 0 1 14 0v1M16 3a4 4 0 0 1 0 8m2 3q4 1 4 7"/>',
  clock: '<circle cx="12" cy="12" r="9.6"/><path d="M12 6v6l4 2"/>',
  hash: '<path d="m10 3-4 18M18 3l-4 18M4 9h17M3 15h17"/>',
  bot: '<path d="M12 3v4m-2-4h4M2 12v4m20-4v4M9 13v2m6-2v2"/><rect x="4" y="7" width="16" height="13" rx="4"/>',
  menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
  pen: '<path d="m4 16 12-12a3 3 0 0 1 4 4L8 20l-5 1zM14 6l4 4"/>',
  tick: '<path d="m5 12 5 5 9-10" stroke-width="3.8"/>',
  enter: '<path d="M3 12h15m-6-6 6 6-6 6M16 3h5v18h-5"/>',
  add: '<path d="M12 4v16M4 12h16"/>',
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  copy: '<rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 5V3H4v12h1"/>',
  share: '<path d="M9 14l6-6M6 10l-2 2a6 6 0 0 0 8 8l3-3m3-3 2-2a6 6 0 0 0-8-8l-3 3"/>',
  exit: '<path d="M11 3H4v18h7m4-14 5 5-5 5M8 12h12"/>',
  shield: '<path d="M12 3 4 6v5c0 5 3.4 8.5 8 10 4.6-1.5 8-5 8-10V6l-8-3Z"/>',
  vortex:
    '<path d="M12 12c0-2 2.5-2 2.5 0 0 3.5-5 3.5-5-.5 0-5.2 7.5-5.2 7.5.5 0 7-10 7-10-.5"/>',
  swap: '<path d="M7 7h11m-3-3 3 3-3 3M17 17H6m3-3-3 3 3 3"/>',
  crown: '<path d="M4 18 2.5 8l5 4L12 5l4.5 7 5-4L20 18Z"/>',
}
export function Icon({ name }: { name: string }) {
  return (
    <svg
      className="icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: icons[name] }}
    />
  )
}
