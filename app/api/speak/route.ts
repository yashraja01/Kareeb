import { friendlyError } from "@/lib/errors";
import { isLanguage, MESSAGE_VOICES } from "@/lib/languages";
import { BadRequest, line, readJson } from "@/lib/request";
import { speak } from "@/lib/sarvam";

export const maxDuration = 180;

/** Speak a message exactly as the user approved it. */
export async function POST(request: Request) {
  try {
    const { message, language, voice } = await readJson(request);
    const text = line(message, 451);
    if (!text || text.length > 450 || !isLanguage(language)) throw new BadRequest("Messages can be up to 450 characters.");
    return Response.json({ audio: await speak(text, language, undefined, MESSAGE_VOICES[voice === "man" ? "man" : "woman"]) });
  } catch (error) {
    return friendlyError(error);
  }
}
