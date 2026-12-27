import { friendlyError } from "@/lib/errors";
import { isLanguage } from "@/lib/languages";
import { isPersona } from "@/lib/personas";
import { BadRequest, line, readJson } from "@/lib/request";
import { briefEveryone, trySpeak } from "@/lib/sarvam";

export const maxDuration = 180;

/** One short spoken round-up of several people. */
export async function POST(request: Request) {
  try {
    const { news, gentle, persona, language } = await readJson(request);
    const people = (Array.isArray(news) ? news : [])
      .slice(0, 5) // more than five is tiring to listen to
      .map((n) => ({ name: line(n?.name, 60), reason: line(n?.reason, 200) }))
      .filter((n) => n.name && n.reason);
    if (people.length === 0 || !isPersona(persona) || !isLanguage(language)) throw new BadRequest("That briefing is missing something.");
    const voice = gentle === true ? "gentle" : persona; // hard times always get the gentle voice
    const spoken = await briefEveryone(people, voice, language);
    return Response.json({ spoken, audio: await trySpeak(spoken, language, voice) });
  } catch (error) {
    return friendlyError(error);
  }
}
