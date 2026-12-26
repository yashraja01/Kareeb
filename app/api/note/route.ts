import { friendlyError } from "@/lib/errors";
import { isLanguage } from "@/lib/languages";
import { BadRequest, lines, readForm, wordsFrom } from "@/lib/request";
import { trySpeak, understand } from "@/lib/sarvam";

export const maxDuration = 180;

export async function POST(request: Request) {
  try {
    const form = await readForm(request);
    const language = form.get("language");
    if (!isLanguage(language)) throw new BadRequest("Choose a language first.");
    const transcript = await wordsFrom(form, 2000);
    const note = await understand(transcript, lines(form.getAll("known"), 100, 60), language);
    return Response.json({ transcript, note, audio: await trySpeak(note.reply, language) });
  } catch (error) {
    return friendlyError(error);
  }
}
