import { daysBetween, drift } from "@/lib/radar";
import type { Person } from "@/lib/types";

const INNER = 42;
const DUE = 100; // the dashed ring: time to call
const OUTER = 138;

/** You are in the middle. People drift outward until you talk to them. */
export function Radar({ people, today }: { people: Person[]; today: string }) {
  return (
    <svg className="radar" viewBox="-170 -160 340 330" role="group" aria-label="Family radar">
      <circle r={OUTER} className="ring" />
      <circle r={DUE} className="ring due" />
      <circle r={INNER} className="ring" />
      <circle r="18" className="you" />
      <text y="5" className="you-label">You</text>
      {people.map((p, i) => {
        if (p.passedAway) return null;
        const d = drift(p, today);
        const r = d <= 1 ? INNER + d * (DUE - INNER) : Math.min(OUTER, DUE + (d - 1) * (OUTER - DUE));
        const angle = i * 2.4 - 1.2; // the golden angle keeps dots spread out
        const state = d < 0.6 ? "close" : d < 1 ? "drifting" : "far";
        const soon = p.events.some((e) => e.date && daysBetween(today, e.date) >= 0 && daysBetween(today, e.date) <= 7);
        const label = { close: "close", drifting: "drifting", far: "time to call" }[state];
        return (
          <a
            key={p.name}
            href={`#person-${i}`}
            aria-label={`${p.name}: ${label}${soon ? ", something coming up" : ""}`}
            className={`dot ${state}`}
            style={{ transform: `translate(${(Math.cos(angle) * r).toFixed(1)}px, ${(Math.sin(angle) * r).toFixed(1)}px)` }}
          >
            {soon && <circle r="11" className="pulse" />}
            <circle r="22" fill="transparent" />
            <circle r="11" />
            <text y="26">{p.name.length > 12 ? `${p.name.slice(0, 11)}…` : p.name}</text>
          </a>
        );
      })}
    </svg>
  );
}
