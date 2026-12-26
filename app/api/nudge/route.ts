import { friendlyError } from "@/lib/errors";
import { isLanguage } from "@/lib/languages";
import { isPersona } from "@/lib/personas";
import { BadRequest, line, readJson } from "@/lib/request";
import { trySpeak, wordNudge } from "@/lib/sarvam";

export const maxDuration = 180;

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const nudge = {
      name: line(body.name, 60),
      reason: line(body.reason, 200),
      askAbout: line(body.askAbout, 200),
      gentle: body.gentle === true,
    };
    if (!nudge.name || !nudge.reason || !isPersona(body.persona) || !isLanguage(body.language)) {
      throw new BadRequest("That nudge is missing something.");
    }
    const persona = nudge.gentle ? "gentle" : body.persona; // hard times always get the gentle voice
    const spoken = await wordNudge(nudge, persona, body.language);
    return Response.json({ line: spoken, audio: await trySpeak(spoken, body.language, persona) });
  } catch (error) {
    return friendlyError(error);
  }
}
