// Plain code decides who needs a call. The AI only chooses the words.
import type { FamilyEvent, Person } from "./types";

export type Nudge = { person: Person; kind: "soon" | "passed" | "overdue"; reason: string; gentle: boolean };

const DAY = 86_400_000;
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

export const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);

const daysApart = (p: Person, today: string) => Math.max(0, daysBetween(p.lastSpoke || p.addedOn, today));

/** 0 means you just talked, 1 means a call is due, above 1 is overdue. */
export const drift = (p: Person, today: string) => daysApart(p, today) / p.everyDays;

/** Use a soft tone for 30 days after sad or worrying news. */
export const isGentle = (p: Person, today: string) => !!p.hardNewsOn && daysBetween(p.hardNewsOn, today) <= 30;

export const upcoming = (p: Person, today: string) => p.events.filter((e) => !e.date || e.date >= today);

const when = (days: number) => (days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`);
const ago = (days: number) => (days === 1 ? "yesterday" : `${days} days ago`);

/** Who to call, most pressing first: plans coming up, then plans just finished, then people drifting away. */
export function findNudges(people: Person[], today: string): Nudge[] {
  const found: (Nudge & { rank: number })[] = [];
  for (const person of people) {
    if (person.passedAway || person.lastSpoke === today) continue;
    const gentle = isGentle(person, today);
    const near = (test: (days: number, e: FamilyEvent) => boolean) =>
      person.events.find((e) => e.date && test(daysBetween(today, e.date), e));

    const soon = near((d) => d >= 0 && d <= 3);
    const passed = near((d, e) => d < 0 && d >= -3 && person.lastSpoke < e.date);
    const due = drift(person, today);
    if (soon) {
      const days = daysBetween(today, soon.date);
      found.push({ person, kind: "soon", reason: `${soon.what} is ${when(days)}`, gentle, rank: 300 - days });
    } else if (passed) {
      const days = daysBetween(passed.date, today);
      found.push({ person, kind: "passed", reason: `${passed.what} was ${ago(days)}`, gentle, rank: 200 - days });
    } else if (due >= 1) {
      const days = daysApart(person, today);
      const reason = person.lastSpoke ? `You last talked ${ago(days)}` : `No call recorded in ${days} days`;
      found.push({ person, kind: "overdue", reason, gentle, rank: Math.min(due, 99) });
    }
  }
  return found.sort((a, b) => b.rank - a.rank);
}

export type BriefLine = { person: Person; reason: string; gentle: boolean; urgent: boolean };

/** One line about everyone: people who need a call first, then the rest, starting with whoever is drifting most. */
export function roundUp(people: Person[], today: string): BriefLine[] {
  const nudges = findNudges(people, today);
  const rest = people
    .filter((p) => !p.passedAway && !nudges.some((n) => n.person === p))
    .sort((a, b) => drift(b, today) - drift(a, today))
    .map((person) => {
      const next = person.events.find((e) => e.date && daysBetween(today, e.date) >= 0 && daysBetween(today, e.date) <= 14);
      const days = daysApart(person, today);
      const talked = !person.lastSpoke ? "No call recorded yet" : days === 0 ? "You talked today" : `You last talked ${ago(days)}`;
      return { person, reason: next ? `${next.what} is ${when(daysBetween(today, next.date))}` : talked, gentle: isGentle(person, today), urgent: false };
    });
  return [...nudges.map((n) => ({ person: n.person, reason: n.reason, gentle: n.gentle, urgent: true })), ...rest];
}
