// Saaras listens, Sarvam 105B understands, Bulbul speaks.
import type { FamilyNote } from "./types";

const API = "https://api.sarvam.ai";
const PUBLIC_TTS = { model: "bulbul:v4-flash", speaker: "roopa_hi_companion" };

async function call(path: string, body: FormData | object, timeoutMs = 60_000) {
  const key = process.env.SARVAM_API_KEY;
  if (!key) throw new Error("SARVAM_API_KEY is missing. Add it to .env.local and restart.");
  const isForm = body instanceof FormData;
  const res = await fetch(API + path, {
    method: "POST",
    headers: { "api-subscription-key": key, ...(isForm ? {} : { "Content-Type": "application/json" }) },
    body: isForm ? body : JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`Sarvam ${path} failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
  return res.json();
}

/** Saaras: speech to text. Clips can be up to 30 seconds. */
export async function listen(audio: File): Promise<string> {
  const form = new FormData();
  form.append("file", audio, audio.name);
  form.append("model", "saaras:v4");
  form.append("mode", "codemix");
  form.append("language_code", "unknown");
  return (await call("/speech-to-text", form)).transcript;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** The date in India, a number of days from now, as YYYY-MM-DD. */
function indiaDate(daysAhead = 0): string {
  return new Date(Date.now() + daysAhead * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}
const weekdayOf = (date: string) => new Date(date).getUTCDay();

/** Models are unreliable at weekday maths, so the model names the weekday and we work out the date. */
function eventDate(date: string, weekday: string): string {
  const target = WEEKDAYS.indexOf(weekday);
  if (target >= 0) return indiaDate((target - weekdayOf(indiaDate()) + 7) % 7 || 7);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : "";
}

/** "Joins next Monday" is wrong a week later, so facts lose relative days. Events keep the real date. */
const RELATIVE_DAY = /,?\s*\b(?:on )?(?:today|tomorrow|yesterday|(?:next|this|last) (?:week|month|\w+day))\b/gi;

/** A death must never become an upcoming event or a cheerful nudge. */
const DEATH = /\b(?:deceased|died|demise|dehant|passed away|passing)\b|^death$/i;

const text = { type: "string" };
const object = (properties: Record<string, object>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const noteSchema = object({
  replyLanguage: { type: "string", enum: ["hi-IN", "en-IN"] },
  reply: text,
  people: {
    type: "array",
    items: object({
      name: text,
      spoke: { type: "boolean" },
      events: {
        type: "array",
        items: object({ what: text, weekday: { type: "string", enum: ["", ...WEEKDAYS] }, date: text }),
      },
      facts: { type: "array", items: text },
      followUp: text,
    }),
  },
});

const instructions = (knownNames: string[]) => `You are Kareeb, a warm helper who remembers things about the user's family and friends.
Turn the user's note into JSON. Extract only what the note says. Never invent details.
Today is ${WEEKDAYS[weekdayOf(indiaDate())]}, ${indiaDate()}. Tomorrow is ${indiaDate(1)}.
People already saved: ${JSON.stringify(knownNames)}. If the note means one of them, use exactly that name.

- replyLanguage: "en-IN" if the note is written in English, even if it uses words like "bhaiya" or "Nani". "hi-IN" if it is Hindi or Hinglish.
- reply: one short, warm sentence in replyLanguage confirming what you will remember. Write Hindi in Devanagari. For death or illness, be gentle and offer sympathy.
- people: one entry for each person the note gives information about, except the user. Write names in English letters as spoken, such as "Mausi" or "Dadi".
- spoke: true only if the user says they already talked to or met that person. Plans to call are false.
- events: every plan or occasion with a day or date must go here, including anything the user wants to do for that person, such as "Call Nana". If the note names a weekday, such as "next Monday" or "shukravar", set weekday and leave date "". Otherwise weekday is "" and date is YYYY-MM-DD, or "" if the exact day is unclear. For a day and month without a year, use the next time it occurs. "Kal" and "parso" can be past or future: use the verb to decide. A death is a fact, never an event.
- facts: short English sentences worth remembering for months. Leave out that the user spoke to them. Never use relative days such as "yesterday" or "next Monday": and never put dates here: they belong in events.
- followUp: one short, kind English question to ask that person next time, or "" if they have died.

Example note: Bua se baat hui, unka beta Aman agle Tuesday ko Delhi shift ho raha hai
Example JSON: {"replyLanguage":"hi-IN","reply":"ठीक है, याद रखूँगी कि बुआ का बेटा अमन अगले मंगलवार को दिल्ली शिफ्ट हो रहा है।","people":[{"name":"Bua","spoke":true,"events":[],"facts":["Her son is Aman."],"followUp":"How do you feel about Aman moving?"},{"name":"Aman","spoke":false,"events":[{"what":"Moves to Delhi","weekday":"Tuesday","date":""}],"facts":["He is Bua's son."],"followUp":"How is Delhi?"}]}

Example note: I need to call Tauji tomorrow, he loves old Kishore Kumar songs
Example JSON: {"replyLanguage":"en-IN","reply":"Got it, I'll remember to have you call Tauji tomorrow, and that he loves Kishore Kumar.","people":[{"name":"Tauji","spoke":false,"events":[{"what":"Call Tauji","weekday":"","date":"${indiaDate(1)}"}],"facts":["He loves old Kishore Kumar songs."],"followUp":"Which Kishore Kumar song is your favourite?"}]}

Example note: Chachu se baat hui, unka interview ${indiaDate(20).slice(8)} tareekh ko hai
Example JSON: {"replyLanguage":"hi-IN","reply":"ठीक है, याद रखूँगी कि चाचू का इंटरव्यू आने वाला है।","people":[{"name":"Chachu","spoke":true,"events":[{"what":"Interview","weekday":"","date":"${indiaDate(20)}"}],"facts":[],"followUp":"How is your interview preparation going?"}]}`;

/** Sarvam 105B: turn a loose family note into structured details. */
export async function understand(transcript: string, knownNames: string[]): Promise<FamilyNote> {
  const data = await call("/v2/chat/completions", {
    model: "sarvam-105b-conversations", // replies in under a second, without a reasoning step
    temperature: 0,
    messages: [
      { role: "system", content: instructions(knownNames) },
      { role: "user", content: transcript },
    ],
    response_format: { type: "json_schema", json_schema: { name: "family_note", strict: true, schema: noteSchema } },
  });
  const note = JSON.parse(data.choices[0].message.content);
  if (!note.reply) throw new Error("Sarvam 105B returned an empty note.");
  note.people = note.people.filter((p: { name: string }) => p.name.trim());
  if (note.people.length === 0) {
    // Nothing will be saved, so don't let the reply promise otherwise.
    note.reply =
      note.replyLanguage === "en-IN"
        ? "I only keep track of family and friends. Who is this about?"
        : "मैं बस परिवार और दोस्तों की बातें याद रखती हूँ। यह किसके बारे में है?";
  }
  for (const person of note.people) {
    person.facts = person.facts.map((fact: string) => fact.replace(RELATIVE_DAY, "").trim());
    person.events = person.events
      .filter((e: { what: string }) => !DEATH.test(e.what))
      .map((e: { what: string; date: string; weekday: string }) => ({
        what: e.what,
        date: eventDate(e.date, e.weekday),
      }));
  }
  return note;
}

/** Text to speech: use the configured model, falling back to public Bulbul. Returns base64 WAV. */
export async function speak(line: string, language: string): Promise<string> {
  const say = async (voice: typeof PUBLIC_TTS) =>
    (await call("/text-to-speech", { text: line.slice(0, 500), language_code: language, ...voice }, 90_000)).audios[0];

  const { TTS_MODEL, TTS_SPEAKER } = process.env;
  if (TTS_MODEL) {
    try {
      return await say({ model: TTS_MODEL, speaker: TTS_SPEAKER || PUBLIC_TTS.speaker });
    } catch (error) {
      console.warn("Configured voice failed, using public Bulbul.", error);
    }
  }
  return say(PUBLIC_TTS);
}
