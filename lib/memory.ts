// The browser remembers: everything is kept in localStorage on this device.
import { isLanguage } from "./languages";
import { isPersona } from "./personas";
import type { Memory, NotePerson, Person } from "./types";

const KEY = "kareeb";
export const emptyMemory: Memory = { people: [], notes: [], persona: "aunty", language: "" };

export const newPerson = (name: string, today: string): Person => ({
  name, lastSpoke: "", facts: [], events: [], followUp: "",
  addedOn: today, everyDays: 14, hardNewsOn: "", passedAway: false,
});

export function loadMemory(today: string): Memory {
  try {
    const saved: Memory = { ...emptyMemory, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
    // Fill in fields that older versions did not save.
    return {
      ...saved,
      persona: isPersona(saved.persona) ? saved.persona : "aunty",
      language: isLanguage(saved.language) ? saved.language : "",
      people: saved.people.filter((p) => typeof p.name === "string" && p.name).map((p) => ({
        ...newPerson(p.name, today),
        ...p,
        facts: Array.isArray(p.facts) ? p.facts : [],
        events: Array.isArray(p.events) ? p.events : [],
      })),
    };
  } catch {
    return emptyMemory;
  }
}

export function saveMemory(memory: Memory) {
  localStorage.setItem(KEY, JSON.stringify(memory));
}

export const eraseMemory = () => localStorage.removeItem(KEY);

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** Add a confirmed note to memory. People are matched by name. */
export function addNote(memory: Memory, text: string, found: NotePerson[], today: string): Memory {
  const people = [...memory.people];
  for (const f of found) {
    const name = f.name.trim();
    if (!name) continue;
    const at = people.findIndex((p) => same(p.name, name));
    const old: Person = people[at] ?? newPerson(name, today);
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
      hardNewsOn: f.hardNews ? today : old.hardNewsOn,
      passedAway: old.passedAway || f.passedAway,
    };
    if (at < 0) people.push(updated);
    else people[at] = updated;
  }
  return { ...memory, people, notes: [...memory.notes, { text, date: today }] };
}
