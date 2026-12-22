import s from "./home.module.css";

/**
 * The ribbon of eleven strands, drawn once for the still page on the same
 * curve the moving one swings around (scene/acts). Points are in the wide
 * drawing's pixels, x from the middle.
 */
type Point = readonly [x: number, y: number];
const STRANDS = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];

export function StillRibbon({ id, curve, spread, from, to, faint }: { id: string; curve: readonly Point[]; spread: readonly Point[]; from: number; to: number; faint?: boolean }) {
  const strand = (o: number) => {
    const [a, b, c, d] = curve.map(([x, y], i) => `${x + spread[i][0] * o},${y + spread[i][1] * o}`);
    return `M${a} C${b} ${c} ${d}`;
  };
  return (
    <svg className={s.stillRibbon} viewBox="-720 0 1440 900" focusable="false">
      <defs>
        <linearGradient id={`home-ribbon-${id}`} gradientUnits="userSpaceOnUse" x1={from} x2={to} y1="0" y2="0">
          <stop stopColor="#ff3d9a" />
          <stop offset=".5" stopColor="#ff9a3d" />
          <stop offset="1" stopColor="#3de0ff" />
        </linearGradient>
      </defs>
      <g fill="none" stroke={`url(#home-ribbon-${id})`} strokeLinecap="round" opacity={faint ? 0.8 : 1}>
        {STRANDS.map((o) => (
          <path key={o} d={strand(o)} strokeWidth={Math.abs(o) % 3 === 0 ? 8 : 3.2} opacity={1 - Math.abs(o) * 0.105} />
        ))}
      </g>
    </svg>
  );
}
