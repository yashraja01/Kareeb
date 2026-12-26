import { friendlyError } from "@/lib/errors";
import { isLanguage } from "@/lib/languages";
import { BadRequest, line, readJson } from "@/lib/request";
import { draftMessage } from "@/lib/sarvam";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await readJson(request);
    const name = line(body.name, 60);
    const gist = line(body.gist, 400);
    if (!name || !gist || !isLanguage(body.language)) throw new BadRequest("Tell me what you want to say first.");
    const message = await draftMessage(name, gist, body.language, body.voice === "man" ? "man" : "woman");
    if (!message) throw new BadRequest("I can only write kind, personal messages. Try saying it another way.");
    return Response.json({ message });
  } catch (error) {
    return friendlyError(error);
  }
}
