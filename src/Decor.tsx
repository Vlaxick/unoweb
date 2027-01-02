export function Decor({ deckId = 'wave' }: { deckId?: string }) {
  const vyr = deckId === 'vyr'
  const ribbonColors = vyr
    ? ['#18162e', '#fff6dd', '#7a2ee0', '#e63ca8', '#25bce8', '#ffcf39', '#4a1b96', '#1c0f3f']
    : ['#18162e', '#fff6dd', '#f23b27', '#ff9026', '#ffcf39', '#00a770', '#1878eb', '#302479']
  const widths = [143, 134, 119, 101, 82, 63, 42, 19]
  const offsets = [0, 0, 0, 9, 18, 28, 38, 49]
  return (
    <div className="decor" aria-hidden="true">
      <div className="sunburst"></div>
      <svg className="shore" viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path
          d="M-8 -5H1448V42C1020 152 515-55-8 52Z"
          fill={vyr ? '#c8b3ff' : '#ffcf39'}
          stroke="#18162e"
          strokeWidth="6"
        />
      </svg>
      <svg className="ribbon" viewBox="0 0 1440 500" preserveAspectRatio="none">
        <defs>
          <path id="sweep" d="M-80 325C277 22 607 540 990 319S1371 171 1550 40" />
        </defs>
        <g fill="none">
          {ribbonColors.map((stroke, i) => (
            <use key={i} href="#sweep" stroke={stroke} strokeWidth={widths[i]} y={offsets[i]} />
          ))}
        </g>
      </svg>
      <div className="scatter west">
        <img
          className="cut lower"
          src={vyr ? 'assets/decks/vyr/yellow-carousel.webp' : 'assets/decks/pererva/yellow-boost.webp'}
          alt=""
        />
        <img
          className="cut upper"
          src={vyr ? 'assets/decks/vyr/storm.webp' : 'assets/decks/pererva/red-7.webp'}
          alt=""
        />
      </div>
      <div className="scatter east">
        <img
          className="cut lower"
          src={vyr ? 'assets/decks/vyr/green-pocket.webp' : 'assets/decks/pererva/green-reverse.webp'}
          alt=""
        />
        <img
          className="cut upper"
          src={vyr ? 'assets/decks/vyr/blue-magnet.webp' : 'assets/decks/pererva/blue-plus2.webp'}
          alt=""
        />
      </div>
      <svg className="glints" viewBox="0 0 1400 800" preserveAspectRatio="none">
        <defs>
          <path id="spark" d="M0-22Q3-3 18 0Q3 3 0 22Q-3 3-18 0Q-3-3 0-22" />
          <path id="dash" d="M0 0l-10-29 9-2 6 30zm-17 9L-40-8l6-7 21 20z" />
        </defs>
        <g fill="#18162e">
          <use href="#spark" x="297" y="120" />
          <use href="#spark" x="1108" y="678" />
          <use href="#spark" transform="translate(1340 413) scale(.68)" />
          <use href="#dash" transform="translate(343 306) rotate(76)" />
          <use href="#dash" transform="translate(1064 295) scale(-1 1) rotate(80)" />
        </g>
        <g fill="#fff2ca">
          <use href="#spark" transform="translate(321 136) scale(.46)" />
          <use href="#spark" transform="translate(372 637) scale(.78)" />
          <use href="#spark" transform="translate(1184 133) scale(.74)" />
          <use href="#spark" transform="translate(1083 654) scale(.5)" />
          <use href="#spark" transform="translate(52 225) scale(.62)" />
        </g>
      </svg>
    </div>
  )
}
export function Rail({ deckId = 'wave' }: { deckId?: string }) {
  return (
    <div className="rail" aria-hidden="true">
      {deckId === 'vyr' && (
        <svg className="vortex-swirl" viewBox="0 0 600 600" fill="none" stroke="currentColor">
          <circle cx="300" cy="300" r="248" strokeWidth="3" strokeDasharray="24 18" />
          <circle cx="300" cy="300" r="192" strokeWidth="2.5" strokeDasharray="16 20" />
          <path
            d="M300 300c0-26 32-26 32 0 0 44-64 44-64-4 0-66 96-66 96 6 0 88-128 88-128-8 0-112 162-112 162 10"
            strokeWidth="7"
            strokeLinecap="round"
            opacity=".55"
          />
          <path
            d="M300 300c0 26-32 26-32 0 0-44 64-44 64 4 0 66-96 66-96-6 0-88 128-88 128 8"
            strokeWidth="4"
            strokeLinecap="round"
            opacity=".38"
          />
        </svg>
      )}
      <svg className="table-marks" viewBox="0 0 1000 500" preserveAspectRatio="none">
        <g fill="currentColor">
          <use href="#spark" transform="translate(275 140) scale(.56)" />
          <use href="#spark" transform="translate(290 147) scale(.25)" />
          <use href="#spark" transform="translate(712 285) scale(.6)" />
          <use href="#spark" transform="translate(726 273) scale(.28)" />
          <use href="#spark" transform="translate(677 102) scale(.4)" />
          <use href="#spark" transform="translate(305 294) scale(.4)" />
        </g>
      </svg>
    </div>
  )
}
