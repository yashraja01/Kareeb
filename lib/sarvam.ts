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

const text = { type: "string" };
const object = (properties: Record<string, object>) => ({
  type: "object",
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
});
const noteSchema = object({
  people: {
    type: "array",
    items: object({
      name: text,
      spoke: { type: "boolean" },
      facts: { type: "array", items: text },
      events: { type: "array", items: object({ what: text, date: text }) },
      followUp: text,
    }),
  },
  reply: text,
  replyLanguage: { type: "string", enum: ["hi-IN", "en-IN"] },
});

/** Sarvam 105B: turn a loose family note into structured details. */
export async function understand(transcript: string): Promise<FamilyNote> {
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const weekday = new Date().toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "long" });
  const data = await call("/v2/chat/completions", {
    model: "sarvam-105b",
    temperature: 0.2,
    reasoning_effort: null,
    messages: [
      {
        role: "system",
        content: `You are Kareeb, a warm helper who remembers things about the user's family and friends.
Today is ${weekday}, ${today}. Extract only what the note says. Never invent details.
- people: everyone the note gives information about, except the user. Keep names as spoken, such as "Mausi".
- spoke: true only if the user says they already talked to or met that person. Plans and reminders are false.
- facts: short English sentences worth remembering.
- events: dated plans. Work out relative dates from today. date is YYYY-MM-DD, or "" if unclear.
- followUp: one short English question to ask that person next time, or "".
- reply: one short, warm sentence confirming what you will remember, in the note's language. Write Hindi words in Devanagari. If the news is sad or worrying, be gentle.
- replyLanguage: en-IN if the reply is English, otherwise hi-IN.`,
      },
      { role: "user", content: transcript },
    ],
    response_format: { type: "json_schema", json_schema: { name: "family_note", strict: true, schema: noteSchema } },
  });
  return JSON.parse(data.choices[0].message.content);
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
