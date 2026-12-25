/** Turn a server error into something kind to show on screen. */
export function friendlyError(error: unknown) {
  console.error(error);
  const busy = error instanceof Error && error.message.includes("(429)");
  return busy
    ? Response.json({ error: "Lots of people are talking to me right now. Try again in a minute." }, { status: 429 })
    : Response.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
