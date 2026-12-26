// Saved memory as short labelled lines, so answers can point back to the detail they came from.
import { daysBetween, isGentle } from "./radar";
import type { Person } from "./types";

const readable = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

/** Dates are spelled out with day counts, because models are unreliable at date maths. */
function timing(date: string, today: string) {
  const days = daysBetween(today, date);
  const count = (n: number) => `${n} ${n === 1 ? "day" : "days"}`;
  const distance = days === 0 ? "today" : days > 0 ? `still to come, in ${count(days)}` : `already past, ${count(-days)} ago`;
  return `${readable(date)} (${distance})`;
}

export function detailsOf(p: Person, today: string): string[] {
  const lines = p.facts.map((f) => f.text);
  for (const e of p.events) lines.push(e.date ? `${e.what}: ${timing(e.date, today)}` : `${e.what}: date not known`);
  if (p.passedAway) lines.push("Has passed away");
  else lines.push(p.lastSpoke ? `Last talked: ${timing(p.lastSpoke, today)}` : "No call recorded yet");
  return lines.map((line) => `${p.name}: ${line}`);
}

/** Everything saved, plus comparisons worked out here instead of by the model. */
export function allDetails(people: Person[], today: string): string[] {
  const details = people.flatMap((p) => detailsOf(p, today));
  const talked = people.filter((p) => !p.passedAway && p.lastSpoke).sort((a, b) => a.lastSpoke.localeCompare(b.lastSpoke));
  if (talked.length > 1) details.push(`Longest since you talked: ${talked[0].name}, ${timing(talked[0].lastSpoke, today)}`);
  return details;
}

/** The factual part of a briefing comes straight from memory, so it cannot be made up. */
export function knownBefore(p: Person, today: string) {
  const upcoming = p.events.filter((e) => e.date >= today).map((e) => `${e.what}: ${timing(e.date, today)}`);
  const recent = p.events
    .filter((e) => e.date && e.date < today && daysBetween(e.date, today) <= 14)
    .map((e) => `${e.what}: ${timing(e.date, today)}`);
  const latest = p.facts.slice(-3).reverse().map((f) => f.text);
  return {
    recap: [...upcoming, ...recent, ...latest].slice(0, 5),
    careful: isGentle(p, today) ? "They are going through a hard time, so go gently." : "",
  };
}
