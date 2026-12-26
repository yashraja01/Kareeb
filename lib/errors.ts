import { BadRequest } from "./request";

/** Turn a server error into something kind to show on screen. Details stay in the server log. */
export function friendlyError(error: unknown) {
  if (error instanceof BadRequest) return Response.json({ error: error.message }, { status: 400 });
  console.error(error);
  const message = error instanceof Error ? error.message : "";
  if (message.includes("(429)")) {
    return Response.json({ error: "Lots of people are talking to me right now. Try again in a minute." }, { status: 429 });
  }
  if (/speech-to-text failed \(4/.test(message)) {
    return Response.json({ error: "I couldn't hear that recording. Try again?" }, { status: 400 });
  }
  return Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
