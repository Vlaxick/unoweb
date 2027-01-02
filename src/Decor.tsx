export function Decor() {
  return (
    <div className="decor" aria-hidden="true">
      <div className="sunburst"></div>
      <svg className="shore" viewBox="0 0 1440 80" preserveAspectRatio="none">
        <path d="M-8 -5H1448V42C1020 152 515-55-8 52Z" fill="#ffcf39" stroke="#18162e" strokeWidth="6" />
      </svg>
      <svg className="ribbon" viewBox="0 0 1440 500" preserveAspectRatio="none">
        <defs>
          <path id="sweep" d="M-80 325C277 22 607 540 990 319S1371 171 1550 40" />
        </defs>
        <g fill="none">
          <use href="#sweep" stroke="#18162e" strokeWidth="143" />
          <use href="#sweep" stroke="#fff6dd" strokeWidth="134" />
          <use href="#sweep" stroke="#f23b27" strokeWidth="119" />
          <use href="#sweep" stroke="#ff9026" strokeWidth="101" y="9" />
          <use href="#sweep" stroke="#ffcf39" strokeWidth="82" y="18" />
          <use href="#sweep" stroke="#00a770" strokeWidth="63" y="28" />
          <use href="#sweep" stroke="#1878eb" strokeWidth="42" y="38" />
          <use href="#sweep" stroke="#302479" strokeWidth="19" y="49" />
        </g>
      </svg>
      <div className="scatter west">
        <img className="cut lower" src="assets/decks/pererva/yellow-boost.webp" alt="" />
        <img className="cut upper" src="assets/decks/pererva/red-7.webp" alt="" />
      </div>
      <div className="scatter east">
        <img className="cut lower" src="assets/decks/pererva/green-reverse.webp" alt="" />
        <img className="cut upper" src="assets/decks/pererva/blue-plus2.webp" alt="" />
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
export function Rail() {
  return (
    <div className="rail" aria-hidden="true">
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
