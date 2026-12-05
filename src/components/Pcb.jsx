/**
 * Circuit-board artwork, taken from the logo's circuit "P".
 * Pulses travel along the traces in saffron, white and green (the tagline
 * "Taking Nation towards Atmanirbhar Bharat") plus the logo's cyan.
 */

function Traces({ list }) {
  return (
    <>
      <g className="pcb__base">
        {list.map(([d], i) => <path key={i} d={d} pathLength="1000" />)}
      </g>
      <g className="pcb__pulses">
        {list.map(([d, cls, delay], i) => (
          <path key={i} className={`pulse ${cls}`} d={d} pathLength="1000" style={{ animationDelay: `${delay}s` }} />
        ))}
      </g>
    </>
  );
}

const HERO_TRACES = [
  ['M420 140 H600 L660 200 H780 L880 300 V350 H940', 'p-saf', 0],
  ['M300 330 H520 L580 390 H940', 'p-wht', 1.2],
  ['M180 430 H940', 'p-grn', 2.1],
  ['M360 560 H560 L620 500 H760 L790 470 H940', 'p-cya', 0.7],
  ['M480 740 H700 L800 640 H860 L900 600 V510 H940', 'p-saf', 3],
  ['M880 40 V140 L920 180 H990 V320', 'p-wht', 1.8],
  ['M1050 0 V320', 'p-grn', 0.4],
  ['M1240 60 V120 L1200 160 H1110 V320', 'p-cya', 2.6],
  ['M900 860 V780 L940 740 H990 V540', 'p-saf', 1.5],
  ['M1050 860 V540', 'p-wht', 3.4],
  ['M1200 820 V740 L1160 700 H1110 V540', 'p-grn', 0.9],
  ['M1440 305 H1320 L1260 365 H1160', 'p-cya', 2.3],
  ['M1440 430 H1160', 'p-saf', 1.1],
  ['M1440 600 H1330 L1260 530 L1225 495 H1160', 'p-wht', 3.8],
];
const VIAS = [[420, 140], [300, 330], [180, 430], [360, 560], [480, 740], [880, 40], [1240, 60], [900, 860], [1200, 820], [1440, 305], [1440, 430], [1440, 600]];

export function HeroBoard() {
  return (
    <svg className="pcb pcb--hero" viewBox="0 0 1440 860" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="chipfill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#16407f" /><stop offset="1" stopColor="#071b3f" />
        </linearGradient>
        <radialGradient id="chipglow" cx=".5" cy=".5" r=".5">
          <stop offset="0" stopColor="#22d3ee" stopOpacity=".5" /><stop offset="1" stopColor="#22d3ee" stopOpacity="0" />
        </radialGradient>
      </defs>
      <Traces list={HERO_TRACES} />
      <g className="pcb__vias">{VIAS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="6" />)}</g>
      <circle className="chip__halo" cx="1050" cy="430" r="250" fill="url(#chipglow)" />
      <g className="chip">
        {[0, 1, 2, 3, 4].map((i) => <rect key={'l' + i} className="chip__pin" x="926" y={345 + i * 40} width="16" height="10" rx="2" />)}
        {[0, 1, 2, 3, 4].map((i) => <rect key={'r' + i} className="chip__pin" x="1158" y={345 + i * 40} width="16" height="10" rx="2" />)}
        {[990, 1050, 1110].map((x) => (
          <g key={x}>
            <rect className="chip__pin" x={x - 5} y="306" width="10" height="16" rx="2" />
            <rect className="chip__pin" x={x - 5} y="538" width="10" height="16" rx="2" />
          </g>
        ))}
        <rect className="chip__body" x="940" y="320" width="220" height="220" rx="22" fill="url(#chipfill)" />
        <rect className="chip__edge" x="954" y="334" width="192" height="192" rx="14" fill="none" />
        <g className="chip__mark">
          <path d="M1010 380 V484 M1010 380 H1066 A33 33 0 0 1 1066 446 H1010 M1010 413 H1046" fill="none" />
          <circle cx="1010" cy="484" r="7" /><circle cx="1099" cy="413" r="6" />
        </g>
      </g>
    </svg>
  );
}

const MINI = {
  1: [['M0 220 H300 L360 160 H620 L680 100 H1200', 'p-saf', 0], ['M0 90 H200 L260 150 H480', 'p-wht', 1.4], ['M420 300 V230 L480 170 H800', 'p-grn', 0.7]],
  2: [['M1200 80 H900 L840 140 H520 L460 200 H0', 'p-cya', 0.3], ['M1200 230 H980 L920 170 H700', 'p-saf', 1.8], ['M300 0 V70 L360 130 H600', 'p-wht', 1]],
  3: [['M0 160 H260 L320 100 H520 L580 160 H1200', 'p-grn', 0], ['M700 300 V220 L760 160', 'p-saf', 1.2], ['M150 0 V60 L210 120 H420', 'p-cya', 2]],
  4: [['M0 60 H340 L400 120 H760 L820 60 H1200', 'p-wht', 0.5], ['M0 250 H520 L580 190 H900', 'p-saf', 1.6], ['M1000 300 V210 L1060 150 H1200', 'p-grn', 0.2]],
};

export function MiniBoard({ variant = 1 }) {
  return (
    <svg className="pcb pcb--mini" viewBox="0 0 1200 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
      <Traces list={MINI[variant] || MINI[1]} />
    </svg>
  );
}

const FIELD = [
  ['M0 120 H240 L300 180 H560 L620 120 H1200', 'p-saf', 0],
  ['M0 480 H400 L460 420 H760 L820 480 H1200', 'p-grn', 1.5],
  ['M200 0 V80 L260 140', 'p-wht', 0.8],
  ['M900 600 V520 L960 460 H1200', 'p-cya', 2.2],
  ['M600 0 V300', 'p-wht', 3.1],
];

export function FieldBoard() {
  return (
    <svg className="pcb pcb--field" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <Traces list={FIELD} />
    </svg>
  );
}
/** The logo's circuit "P" chip, small enough to sit on a corner of the owner's photo. */
export function ChipBadge() {
  return (
    <svg className="chipbadge" viewBox="920 300 260 260" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="badgefill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#16407f" /><stop offset="1" stopColor="#071b3f" />
        </linearGradient>
      </defs>
      <g className="chip">
        {[0, 1, 2, 3, 4].map((i) => <rect key={'l' + i} className="chip__pin" x="926" y={345 + i * 40} width="16" height="10" rx="2" />)}
        {[0, 1, 2, 3, 4].map((i) => <rect key={'r' + i} className="chip__pin" x="1158" y={345 + i * 40} width="16" height="10" rx="2" />)}
        {[990, 1050, 1110].map((x) => (
          <g key={x}>
            <rect className="chip__pin" x={x - 5} y="306" width="10" height="16" rx="2" />
            <rect className="chip__pin" x={x - 5} y="538" width="10" height="16" rx="2" />
          </g>
        ))}
        <rect className="chip__body" x="940" y="320" width="220" height="220" rx="22" fill="url(#badgefill)" />
        <rect className="chip__edge" x="954" y="334" width="192" height="192" rx="14" fill="none" />
        <g className="chip__mark">
          <path d="M1010 380 V484 M1010 380 H1066 A33 33 0 0 1 1066 446 H1010 M1010 413 H1046" fill="none" />
          <circle cx="1010" cy="484" r="7" /><circle cx="1099" cy="413" r="6" />
        </g>
      </g>
    </svg>
  );
}
