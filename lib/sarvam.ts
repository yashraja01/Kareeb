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

const text = { type: "string" };
const object = (properties: Record<string, object>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const noteSchema = object({
  reply: text,
  replyLanguage: { type: "string", enum: ["hi-IN", "en-IN"] },
  people: {
    type: "array",
    items: object({
      name: text,
      spoke: { type: "boolean" },
      facts: { type: "array", items: text },
      events: {
        type: "array",
        items: object({ what: text, weekday: { type: "string", enum: ["", ...WEEKDAYS] }, date: text }),
      },
      followUp: text,
    }),
  },
});

const instructions = () => `You are Kareeb, a warm helper who remembers things about the user's family and friends.
Turn the user's note into JSON. Extract only what the note says. Never invent details.
Today is ${WEEKDAYS[weekdayOf(indiaDate())]}, ${indiaDate()}. Tomorrow is ${indiaDate(1)}.

- reply: one short, warm sentence confirming what you will remember, in the note's language. Write Hindi in Devanagari. For death or illness, be gentle and offer sympathy.
- replyLanguage: "en-IN" if the reply is English, otherwise "hi-IN".
- people: one entry for each person the note gives information about, except the user. Keep names as spoken, such as "Mausi".
- spoke: true only if the user says they already talked to or met that person. Plans to call are false.
- facts: short English sentences worth remembering.
- events: dated plans. If the note names a weekday, such as "next Monday" or "shukravar", set weekday and leave date "". Otherwise weekday is "" and date is YYYY-MM-DD, or "" if the exact day is unclear. For a day and month without a year, use the next time it occurs.
- followUp: one short, kind English question to ask that person next time, or "" if they have died.

Example note: Bua se baat hui, unka beta Aman agle Tuesday ko Delhi shift ho raha hai
Example JSON: {"reply":"ठीक है, याद रखूँगी कि बुआ का बेटा अमन अगले मंगलवार को दिल्ली शिफ्ट हो रहा है।","replyLanguage":"hi-IN","people":[{"name":"Bua","spoke":true,"facts":["Her son Aman is moving to Delhi."],"events":[],"followUp":"How do you feel about Aman moving?"},{"name":"Aman","spoke":false,"facts":["He is Bua's son.","He is moving to Delhi."],"events":[{"what":"Moves to Delhi","weekday":"Tuesday","date":""}],"followUp":"How is Delhi?"}]}`;

/** Sarvam 105B: turn a loose family note into structured details. */
export async function understand(transcript: string): Promise<FamilyNote> {
  const data = await call("/v2/chat/completions", {
    model: "sarvam-105b-conversations", // replies in under a second, without a reasoning step
    temperature: 0.2,
    messages: [
      { role: "system", content: instructions() },
      { role: "user", content: transcript },
    ],
    response_format: { type: "json_schema", json_schema: { name: "family_note", strict: true, schema: noteSchema } },
  });
  const note = JSON.parse(data.choices[0].message.content);
  if (!note.reply) throw new Error("Sarvam 105B returned an empty note.");
  for (const person of note.people) {
    person.events = person.events.map((e: { what: string; date: string; weekday: string }) => ({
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
