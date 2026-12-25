import { friendlyError } from "@/lib/errors";
import { isPersona } from "@/lib/personas";
import { speak, wordNudge } from "@/lib/sarvam";

export const maxDuration = 180;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    if (!isPersona(body.persona) || !body.name || !body.reason) {
      return Response.json({ error: "That nudge is missing something." }, { status: 400 });
    }
    const clip = (value: unknown) => String(value ?? "").slice(0, 200);
    const gentle = body.gentle === true;
    const persona = gentle ? "gentle" : body.persona; // hard times always get the gentle voice

    const line = await wordNudge(
      { name: clip(body.name), reason: clip(body.reason), askAbout: clip(body.askAbout), gentle },
      persona,
    );
    const audio = await speak(line, "hi-IN", persona).catch((error) => {
      console.error(error);
      return null;
    });
    return Response.json({ line, audio });
  } catch (error) {
    return friendlyError(error);
  }
}
