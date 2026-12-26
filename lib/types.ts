import type { LanguageCode } from "./languages";
import type { PersonaId } from "./personas";

export type FamilyEvent = { what: string; date: string }; // date is YYYY-MM-DD, or "" if unknown

/** What Sarvam 105B finds in one note, before the user confirms it. */
export type NotePerson = {
  name: string;
  spoke: boolean; // true only if the user actually talked to or met them
  facts: string[];
  events: FamilyEvent[];
  followUp: string;
  hardNews: boolean; // illness, grief or another worry
  passedAway: boolean;
};
export type FamilyNote = { reply: string; inDanger: boolean; people: NotePerson[] };
export type Briefing = { ask: string[]; spoken: string };
export type Answer = { answer: string; sources: string[] };
export type NoteResult = { transcript: string; note: FamilyNote; audio: string | null };

/** What the browser remembers. */
export type Person = {
  name: string;
  lastSpoke: string; // YYYY-MM-DD, or "" if never recorded
  facts: { text: string; learnedOn: string }[];
  events: FamilyEvent[];
  followUp: string;
  addedOn: string;
  everyDays: number; // how often the user wants to talk
  hardNewsOn: string; // date of the latest hard news, or ""
  passedAway: boolean;
};
export type Memory = {
  people: Person[];
  notes: { text: string; date: string }[];
  persona: PersonaId;
  language: LanguageCode | ""; // "" until the user chooses
};
