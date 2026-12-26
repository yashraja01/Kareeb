// Everything that arrives from outside is checked here before it is used.
import { listen } from "./sarvam";

const MAX_AUDIO_BYTES = 4_000_000; // far more than 30 seconds of speech

/** The request was wrong, not the server. The message is safe to show. */
export class BadRequest extends Error {}

/** One clean line of text. Anything that is not text becomes "". */
export const line = (value: unknown, max: number): string =>
  typeof value === "string" ? value.replace(/[\s\p{Cc}]+/gu, " ").trim().slice(0, max) : "";

export const lines = (values: unknown, count: number, max: number): string[] =>
  Array.isArray(values) ? values.slice(0, count).map((v) => line(v, max)).filter(Boolean) : [];

export async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") throw new BadRequest("I couldn't read that. Please try again.");
  return body;
}

export const readForm = (request: Request): Promise<FormData> =>
  request.formData().catch(() => {
    throw new BadRequest("I couldn't read that. Please try again.");
  });

/** What the user said or typed. */
export async function wordsFrom(form: FormData, max: number): Promise<string> {
  const audio = form.get("audio");
  if (audio instanceof File && audio.size > MAX_AUDIO_BYTES) throw new BadRequest("That recording is too long. Try a shorter one.");
  const words = line(audio instanceof File ? audio.size > 0 && (await listen(audio)) : form.get("text"), max);
  if (!/[\p{L}\p{N}]/u.test(words)) throw new BadRequest("I didn't catch anything. Try again?");
  return words;
}
