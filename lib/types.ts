export type FamilyNote = {
  people: {
    name: string;
    spoke: boolean; // true only if the user actually talked to or met them
    facts: string[];
    events: { what: string; date: string }[]; // date is YYYY-MM-DD, or "" if unknown
    followUp: string;
  }[];
  reply: string;
  replyLanguage: "hi-IN" | "en-IN";
};

export type NoteResult = { transcript: string; note: FamilyNote; audio: string | null };
