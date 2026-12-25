import { listen, speak, understand } from "@/lib/sarvam";

export const maxDuration = 180;

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const audio = form.get("audio");
    const typed = String(form.get("text") ?? "").slice(0, 2000);
    const transcript = (audio instanceof File ? await listen(audio) : typed).trim();
    if (!transcript) return Response.json({ error: "I didn't catch anything. Try again?" }, { status: 400 });

    const note = await understand(transcript);
    // The note is still useful if only the voice fails.
    const voice = await speak(note.reply, note.replyLanguage).catch((error) => {
      console.error(error);
      return null;
    });
    return Response.json({ transcript, note, audio: voice });
  } catch (error) {
    console.error(error);
    return Response.json({ error: "Something went wrong. Check the server log." }, { status: 500 });
  }
}
