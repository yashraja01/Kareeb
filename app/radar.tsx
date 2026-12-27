import { daysBetween, drift } from "@/lib/radar";
import type { Person } from "@/lib/types";

const CLOSE = 64;
const DUE = 112; // reaching this ring means it is time to call
const EDGE = 146;

/** Dotted rings, like a rangoli. [radius, dot size, how many dots, colour] */
const RINGS: [number, number, number, string][] = [
  [CLOSE, 4.5, 32, "madder"],
  [88, 4.5, 44, "white"],
  [DUE, 7, 40, "madder"],
  [EDGE, 11, 40, "white"],
];
const PETALS = [0, 45, 90, 135, 180, 225, 270, 315];

type Props = { people: Person[]; today: string; onPick: (name: string) => void };

/** You are in the middle. People drift outward until you talk to them. */
export function Radar({ people, today, onPick }: Props) {
  const shown = people.filter((p) => !p.passedAway);
  const size = shown.length > 8 ? 15 : 22;
  return (
    <svg className="radar" viewBox="-174 -172 348 364" role="group" aria-label="Family radar">
      {RINGS.map(([r, dot, count, colour]) => (
        // A zero-length dash with a round end draws a dot.
        <circle key={r} r={r} className={`ring ${colour}`} strokeWidth={dot} strokeDasharray={`0 ${(2 * Math.PI * r) / count}`} />
      ))}
      {PETALS.map((turn) => <ellipse key={turn} className="petal" cy="-28" rx="7" ry="12" transform={`rotate(${turn})`} />)}
      <circle r="21" className="you" />
      <text y="5" className="you-label">You</text>
      {shown.map((p, i) => {
        const d = drift(p, today);
        const r = d <= 1 ? CLOSE + d * (DUE - CLOSE) : Math.min(EDGE, DUE + (d - 1) * (EDGE - DUE));
        const angle = ((i + 0.5) / shown.length) * 2 * Math.PI - Math.PI / 2; // spread evenly, so nobody overlaps
        const state = d < 0.6 ? "close" : d < 1 ? "drifting" : "far";
        const soon = p.events.some((e) => e.date && daysBetween(today, e.date) >= 0 && daysBetween(today, e.date) <= 7);
        const label = { close: "close", drifting: "drifting", far: "time to call" }[state];
        return (
          <g
            key={p.name}
            role="button"
            tabIndex={0}
            aria-label={`${p.name}: ${label}${soon ? ", something coming up" : ""}`}
            className={`dot ${state}`}
            style={{ transform: `translate(${(Math.cos(angle) * r).toFixed(1)}px, ${(Math.sin(angle) * r).toFixed(1)}px)` }}
            onClick={() => onPick(p.name)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onPick(p.name); } }}
          >
            {soon && <circle r={size} className="pulse" />}
            {state === "far" && <circle r={size + 5} className="halo" />}
            <circle r={size} className="face" />
            <text y={size / 3} className="initial" fontSize={size * 0.9}>{[...p.name][0]?.toUpperCase()}</text>
            <text y={size + 19} className="who">{p.name.length > 12 ? `${p.name.slice(0, 11)}…` : p.name}</text>
          </g>
        );
      })}
    </svg>
  );
}
