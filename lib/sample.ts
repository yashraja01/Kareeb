// A made-up family, so anyone can try Kareeb without sharing their own.
import type { LanguageCode } from "./languages";
import { newPerson } from "./memory";
import { addDays } from "./radar";
import type { Memory, Person } from "./types";

export function sampleMemory(today: string, language: LanguageCode): Memory {
  const day = (n: number) => addDays(today, n);
  const person = (name: string, lastSpoke: number, facts: string[], more: Partial<Person> = {}): Person => ({
    ...newPerson(name, day(-90)),
    lastSpoke: day(lastSpoke),
    facts: facts.map((text) => ({ text, learnedOn: day(lastSpoke) })),
    ...more,
  });
  return {
    language,
    persona: "aunty",
    notes: [],
    people: [
      person("Mausi", -9, ["Her daughter Meera is staying with her this week", "Nervous about the hospital", "Loves old Kishore Kumar songs"], {
        events: [{ what: "Knee operation", date: day(2) }], followUp: "How are you feeling about the operation?", hardNewsOn: day(-9),
      }),
      person("Kabir", -17, ["Just moved to Bengaluru for a new job"], { followUp: "How is the new job going?" }),
      person("Neha", -12, ["Learning to drive"], { followUp: "Did you pass your driving test?" }),
      person("Bua", -3, ["Makes the best mango pickle"], { events: [{ what: "Birthday", date: day(12) }] }),
      person("Rohan", -26, ["Preparing for his board exams"], { followUp: "How is the studying going?" }),
      person("Nani", -1, ["Her hip hurts in the cold", "Walks in the park every morning"], { everyDays: 7 }),
    ],
  };
}
