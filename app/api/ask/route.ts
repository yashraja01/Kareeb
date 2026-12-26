import { friendlyError } from "@/lib/errors";
import { isLanguage } from "@/lib/languages";
import { BadRequest, lines, readForm, wordsFrom } from "@/lib/request";
import { answerFrom, trySpeak } from "@/lib/sarvam";

export const maxDuration = 180;

export async function POST(request: Request) {
  try {
    const form = await readForm(request);
    const language = form.get("language");
    if (!isLanguage(language)) throw new BadRequest("Choose a language first.");
    const question = await wordsFrom(form, 500);
    const found = await answerFrom(question, lines(form.getAll("detail"), 500, 300), language);
    return Response.json({ question, ...found, audio: await trySpeak(found.answer, language) });
  } catch (error) {
    return friendlyError(error);
  }
}
