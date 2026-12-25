export type FamilyEvent = { what: string; date: string }; // date is YYYY-MM-DD, or "" if unknown

/** What Sarvam 105B finds in one note, before the user confirms it. */
export type NotePerson = {
  name: string;
  spoke: boolean; // true only if the user actually talked to or met them
  facts: string[];
  events: FamilyEvent[];
  followUp: string;
};
export type FamilyNote = { reply: string; replyLanguage: "hi-IN" | "en-IN"; people: NotePerson[] };
export type NoteResult = { transcript: string; note: FamilyNote; audio: string | null };

/** What the browser remembers. */
export type Person = {
  name: string;
  lastSpoke: string; // YYYY-MM-DD, or "" if never recorded
  facts: { text: string; learnedOn: string }[];
  events: FamilyEvent[];
  followUp: string;
};
export type Memory = { people: Person[]; notes: { text: string; date: string }[] };
