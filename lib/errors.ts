import { BadRequest } from "./request";
import { KeyNeeded } from "./sarvam";

/** Turn a server error into something kind to show on screen. Details stay in the server log. */
export function friendlyError(error: unknown) {
  if (error instanceof BadRequest) return Response.json({ error: error.message }, { status: 400 });
  if (error instanceof KeyNeeded) return Response.json({ error: "Add your Sarvam API key in Settings first." }, { status: 401 });
  console.error(error);
  const message = error instanceof Error ? error.message : "";
  if (message.includes("(403)")) {
    return Response.json({ error: "Sarvam didn't accept your API key. Check it in Settings." }, { status: 401 });
  }
  if (message.includes("(429)")) {
    return Response.json({ error: "Sarvam says this key is busy or out of credits. Try again in a minute, or check your credits." }, { status: 429 });
  }
  if (/speech-to-text failed \(4/.test(message)) {
    return Response.json({ error: "I couldn't hear that recording. Try again?" }, { status: 400 });
  }
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
