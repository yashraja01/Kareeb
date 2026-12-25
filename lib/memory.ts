// The browser remembers: everything is kept in localStorage on this device.
import type { Memory, NotePerson, Person } from "./types";

const KEY = "kareeb";
export const emptyMemory: Memory = { people: [], notes: [] };

export function loadMemory(): Memory {
  try {
    return { ...emptyMemory, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return emptyMemory;
  }
}

export function saveMemory(memory: Memory) {
  localStorage.setItem(KEY, JSON.stringify(memory));
}

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Add a confirmed note to memory. People are matched by name. */
export function addNote(memory: Memory, text: string, found: NotePerson[], today: string): Memory {
  const people = [...memory.people];
  for (const f of found) {
    const name = f.name.trim();
    if (!name) continue;
    const at = people.findIndex((p) => same(p.name, name));
    const old: Person = people[at] ?? { name, lastSpoke: "", facts: [], events: [], followUp: "" };
    const facts = f.facts.map((t) => t.trim()).filter((t) => t && !old.facts.some((o) => same(o.text, t)));
    const events = f.events.filter(
      (e) => e.what.trim() && !old.events.some((o) => same(o.what, e.what) && o.date === e.date),
    );
    const updated: Person = {
      ...old,
      lastSpoke: f.spoke ? today : old.lastSpoke,
      facts: [...old.facts, ...facts.map((t) => ({ text: t, learnedOn: today }))],
      events: [...old.events, ...events].sort((a, b) => (a.date || "9999").localeCompare(b.date || "9999")),
      followUp: f.followUp || old.followUp,
    };
    if (at < 0) people.push(updated);
    else people[at] = updated;
  }
  return { people, notes: [...memory.notes, { text, date: today }] };
}
