import { friendlyError } from "@/lib/errors";
import { isLanguage } from "@/lib/languages";
import { isPersona } from "@/lib/personas";
import { BadRequest, line, lines, readJson } from "@/lib/request";
import { briefCall, trySpeak } from "@/lib/sarvam";

export const maxDuration = 180;

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const name = line(body.name, 60);
    if (!name || !isPersona(body.persona) || !isLanguage(body.language)) throw new BadRequest("That briefing is missing something.");
    const gentle = body.gentle === true;
    const persona = gentle ? "gentle" : body.persona;
    const briefing = await briefCall(name, lines(body.details, 60, 300), gentle, persona, body.language);
    return Response.json({ briefing, audio: await trySpeak(briefing.spoken, body.language, persona) });
  } catch (error) {
    return friendlyError(error);
  }
}
