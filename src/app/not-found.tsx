import type { CSSProperties } from "react";
import Link from "next/link";

import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

import s from "./not-found.module.css";

/** Where the empty place is, and how far the innermost strand stays from it. */
const HOME = { x: 330, y: 340, radius: 128 };

/**
 * The ribbon of every page (eleven strands), on the one page where nobody
 * answers: it comes in from the right, goes once around the place where a
 * person should be, and each strand gives up a little later than the last.
 */
const STRANDS = Array.from({ length: 11 }, (_, i) => {
  const o = i - 5;
  const radius = HOME.radius + 26 + i * 11;
  const top = HOME.y - radius;
  // Counter-clockwise from twelve o'clock, 168 to 318 degrees.
  const angle = ((168 + ((i * 7) % 11) * 15) * Math.PI) / 180;
  const endX = HOME.x - radius * Math.sin(angle);
  const endY = HOME.y - radius * Math.cos(angle);
  const large = angle > Math.PI ? 1 : 0;
  return {
    o,
    d: [
      `M 800,${120 - o * 21}`,
      `C ${640},${132 - o * 14} ${HOME.x + 150},${top} ${HOME.x},${top}`,
      `A ${radius} ${radius} 0 ${large} 0 ${endX.toFixed(1)},${endY.toFixed(1)}`,
    ].join(" "),
  };
});

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <SiteHeader />
      <main id="main-content" className={s.page}>
        <div className={`frame ${s.layout}`}>
          <div className={s.text}>
            <h1 className="display-page">Nobody&apos;s home.</h1>
            <p className="lead">
              There is no page at this address. It may have moved, or the link has a typo.
            </p>
            <div className={s.ways}>
              <Link href="/" className="premium-button focus-ring">Go to the homepage</Link>
              <Link href="/help-center" className="premium-button-secondary focus-ring">Get help</Link>
            </div>
          </div>
        </div>
        <svg viewBox="0 0 760 640" aria-hidden="true" focusable="false" className={s.drawing}>
          <defs>
            <linearGradient id="nobody-voice" gradientUnits="userSpaceOnUse" x1="70" y1="0" x2="760" y2="0">
              <stop offset="0" stopColor="#FF3D9A" />
              <stop offset=".5" stopColor="#FF9A3D" />
              <stop offset="1" stopColor="#3DE0FF" />
            </linearGradient>
            <radialGradient id="nobody-glass" cx=".32" cy=".26" r=".9">
              <stop offset="0" stopColor="#21143F" />
              <stop offset="1" stopColor="#0B0420" />
            </radialGradient>
          </defs>
          {STRANDS.map(({ o, d }, i) => (
            <path
              key={o}
              pathLength={1}
              className={s.strand}
              style={{ "--i": i } as CSSProperties}
              d={d}
              fill="none"
              stroke="url(#nobody-voice)"
              strokeLinecap="round"
              strokeWidth={Math.abs(o) % 3 === 0 ? 6 : 2.25}
              opacity={1 - Math.abs(o) * 0.13}
            />
          ))}
          {/* A person's place without the person: the app's glass disc, its
              ring only dashed, and a number where the initial would be. */}
          <g className={s.place}>
            <circle cx={HOME.x} cy={HOME.y} r={HOME.radius} fill="url(#nobody-glass)" />
            <circle cx={HOME.x} cy={HOME.y} r={HOME.radius} fill="none" stroke="#7A6BA8" strokeWidth="2.5" strokeDasharray="10 10.1" strokeLinecap="round" />
            <text x={HOME.x} y={HOME.y} textAnchor="middle" dominantBaseline="central" className={s.number}>404</text>
          </g>
        </svg>
      </main>
      <SiteFooter />
    </div>
  );
}
