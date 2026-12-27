# Kareeb

Tell Kareeb anything about your family, whenever you think of it. It remembers what matters and helps you stay close.

Built for the Sarvam Year-End Hackathon, **Call Family More** track.

![Kareeb's radar, everyone in brief, and the same family a week later](docs/screens.png)

**How it works:** Saaras listens, Sarvam 105B understands, Bulbul speaks.

## What it does

- **Tell it anything, any time.** Speak or type a note in one of 11 languages. Check what it understood, then save it.
- **See who is drifting.** You are at the centre of the radar. People move outward the longer you go without talking.
- **Get a nudge.** A nosy aunty, a gentle helper or a cheeky cousin tells you who to call and why.
- **Get ready for a call.** Hear what to remember and what to ask, for one person or, with **Brief all**, for everyone at once.
- **Ask it.** "When is Mausi's operation?" It answers only from what you told it, or says it doesn't know.
- **Send a voice message** in any of the 11 languages.

**Try it in a minute:** choose a language, tap **Try a sample family**, then **Skip a week** and watch people drift.

## Privacy

What you save stays in your browser. There is no account and no database. The words needed for each request, or your recording, are sent to Sarvam to be understood or spoken. **Settings, Delete everything** erases it all from the device.

## Setup

1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add your Sarvam API key.
4. Run `npm run dev` and open http://localhost:3000.

## Tests

`tests/cases.mjs` holds everything we throw at Kareeb: real notes, vague ones, notes about nobody, prompt injection, SQL and script attacks, danger signs, and broken requests. They run against the real app and the real AI, which uses Sarvam credits.

1. In one terminal, run `MUTE=1 HOURLY_LIMIT=9999 DAILY_LIMIT=9999 npm run dev`. This skips speech, to save credits, and lifts the usage limits. In PowerShell, use `$env:MUTE=1; $env:HOURLY_LIMIT=9999; $env:DAILY_LIMIT=9999; npm run dev`.
2. In another, run `npm test`. For part of it, add words from the group names, such as `npm test vague injection`.

**How Kareeb stays safe:** there is no database, so there is nothing for SQL to reach. The AI must quote the words that name each person, and code checks the quote against the note. Nothing is saved until you confirm it. Answers must point to a saved detail, or Kareeb says it does not know.

**Usage limits:** `proxy.ts` allows each visitor 40 AI requests an hour, and everyone together 400 a day. Change them with `HOURLY_LIMIT` and `DAILY_LIMIT`. Each server counts for itself, so on a host that runs several servers this is a brake, not an exact cap.
