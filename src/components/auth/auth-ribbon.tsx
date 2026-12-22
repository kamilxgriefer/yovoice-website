/**
 * The auth surface's one decoration: a ribbon of eleven strands in the
 * "kinetic" gradient (magenta, orange, cyan) flowing behind the column.
 * Desktop draws it from the form's right edge to the top right corner; below
 * `lg` a shorter band runs across the top, beside the brand lockup. It fades
 * out before it reaches a word. Purely decorative: hidden from assistive technology, never
 * catches the pointer. The strands draw in once on load (globals.css,
 * `.auth-strand`); with reduced motion they are simply there.
 */
const OFFSETS = Array.from({ length: 11 }, (_, i) => i - 5);

function strandProps(o: number, thick: number, thin: number) {
  return {
    strokeWidth: Math.abs(o) % 3 === 0 ? thick : thin,
    opacity: 1 - Math.abs(o) * 0.13,
  };
}

export function AuthRibbon() {
  return (
    <>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 1120 600"
        preserveAspectRatio="xMaxYMid slice"
        className="auth-ribbon auth-ribbon--wide"
      >
        <defs>
          <linearGradient id="auth-kinetic-wide" gradientUnits="userSpaceOnUse" x1="520" y1="0" x2="1140" y2="0">
            <stop offset="0" stopColor="#FF3D9A" />
            <stop offset=".5" stopColor="#FF9A3D" />
            <stop offset="1" stopColor="#3DE0FF" />
          </linearGradient>
        </defs>
        {OFFSETS.map((o, i) => (
          <path
            key={o}
            pathLength={1}
            className="auth-strand"
            style={{ "--i": i } as React.CSSProperties}
            d={`M 380,${640 + 3 * o} C ${620 + 10 * o},${560 + 16 * o} ${640 - 14 * o},${170 + 20 * o} 1140,${110 + 26 * o}`}
            fill="none"
            stroke="url(#auth-kinetic-wide)"
            strokeLinecap="round"
            {...strandProps(o, 5, 2)}
          />
        ))}
      </svg>
      <svg
        aria-hidden="true"
        focusable="false"
        viewBox="0 0 290 220"
        preserveAspectRatio="none"
        className="auth-ribbon auth-ribbon--band"
      >
        <defs>
          <linearGradient id="auth-kinetic-band" gradientUnits="userSpaceOnUse" x1="-20" y1="0" x2="310" y2="0">
            <stop offset="0" stopColor="#FF3D9A" />
            <stop offset=".5" stopColor="#FF9A3D" />
            <stop offset="1" stopColor="#3DE0FF" />
          </linearGradient>
        </defs>
        {OFFSETS.map((o, i) => (
          <path
            key={o}
            pathLength={1}
            className="auth-strand"
            style={{ "--i": i } as React.CSSProperties}
            d={`M -20,${118 + 2 * o} C ${70 + 3 * o},${40 + 7 * o} ${170 - 4 * o},${150 + 7 * o} 310,${60 + 9 * o}`}
            fill="none"
            stroke="url(#auth-kinetic-band)"
            strokeLinecap="round"
            {...strandProps(o, 3, 1.5)}
          />
        ))}
      </svg>
    </>
  );
}
