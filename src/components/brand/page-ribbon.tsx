import type { CSSProperties } from "react";

/**
 * The voice at the top of a page: the ribbon of eleven strands from the
 * sign-in pages (app: "Wstęga"), entering from the right beside the
 * headline. Every page may bend it its own way, so the pages are related and
 * never identical. Decoration only: hidden from assistive technology, never
 * under the text (globals.css, `.page-ribbon`), drawn in once on load and
 * fanned out by the page's own scroll where the browser can do that without
 * a script.
 */
const OFFSETS = Array.from({ length: 11 }, (_, i) => i - 5);

type Bend = (o: number) => string;

const BENDS = {
  /** A long rise, as on the sign-in pages. */
  sweep: (o) => `M -40,${470 + 5 * o} C ${190 + 9 * o},${500 + 12 * o} ${250 - 12 * o},${70 + 17 * o} 760,${120 + 24 * o}`,
  /** One loop, like a voice that comes back. */
  loop: (o) => `M -40,${430 + 4 * o} C ${200 + 4 * o},${440 + 8 * o} ${510 + 10 * o},${440 + 2 * o} ${510 + 10 * o},${262 + 2 * o} C ${510 + 10 * o},${112 + 11 * o} ${286 + 7 * o},${112 + 11 * o} ${286 + 7 * o},${262 + 4 * o} C ${286 + 7 * o},${400 + 9 * o} ${540 + 4 * o},${420 + 12 * o} 760,${190 + 22 * o}`,
  /** Three swells, like a sentence. */
  phrase: (o) => `M -40,${330 + 3 * o} C 70,${330 + 3 * o} 90,${180 + 15 * o} 190,${250 + 5 * o} S 320,${470 - 15 * o} 420,${300 + 6 * o} S 570,${90 + 22 * o} 760,${250 + 18 * o}`,
} satisfies Record<string, Bend>;

export type RibbonBend = keyof typeof BENDS;

export function PageRibbon({ bend = "sweep" }: { bend?: RibbonBend }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 720 560"
      preserveAspectRatio="xMidYMid slice"
      className="page-ribbon"
    >
      <defs>
        <linearGradient id="page-ribbon-kinetic" gradientUnits="userSpaceOnUse" x1="-20" y1="0" x2="720" y2="0">
          <stop offset="0" stopColor="#FF3D9A" />
          <stop offset=".5" stopColor="#FF9A3D" />
          <stop offset="1" stopColor="#3DE0FF" />
        </linearGradient>
      </defs>
      {OFFSETS.map((o, i) => (
        <g key={o} className="page-ribbon__lane" style={{ "--o": o } as CSSProperties}>
          <path
            pathLength={1}
            className="page-ribbon__strand"
            style={{ "--i": i } as CSSProperties}
            d={BENDS[bend](o)}
            fill="none"
            stroke="url(#page-ribbon-kinetic)"
            strokeLinecap="round"
            strokeWidth={Math.abs(o) % 3 === 0 ? 6 : 2.25}
            opacity={1 - Math.abs(o) * 0.13}
          />
        </g>
      ))}
    </svg>
  );
}
