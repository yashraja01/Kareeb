import { listen, speak, understand } from "@/lib/sarvam";

export const maxDuration = 180;

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const audio = form.get("audio");
    const typed = String(form.get("text") ?? "").slice(0, 2000);
    const transcript = (audio instanceof File ? await listen(audio) : typed).trim();
    if (!transcript) return Response.json({ error: "I didn't catch anything. Try again?" }, { status: 400 });

    const knownNames = form.getAll("known").slice(0, 100).map((n) => String(n).slice(0, 60));
    const note = await understand(transcript, knownNames);
    // The note is still useful if only the voice fails.
    const voice = await speak(note.reply, note.replyLanguage).catch((error) => {
      console.error(error);
      return null;
    });
    return Response.json({ transcript, note, audio: voice });
  } catch (error) {
    console.error(error);
    const busy = error instanceof Error && error.message.includes("(429)");
    return busy
      ? Response.json({ error: "Lots of people are talking to me right now. Try again in a minute." }, { status: 429 })
      : Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
