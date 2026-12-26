# Kareeb

Tell Kareeb anything about your family, whenever you think of it. It remembers what matters and helps you stay close.

Built for the Sarvam Year-End Hackathon, **Call Family More** track.

**How it works:** Saaras listens, Sarvam 105B understands, Bulbul speaks.

**Status:** early build. Choose one of 11 languages and Kareeb talks to you in it. You can speak or type a note, hear a reply, correct what Kareeb understood, and save it. Everything saved stays in your browser. Notes are sent to Sarvam to be understood. The radar shows who is drifting away, and a persona of your choice nudges you to call. Before a call you can get a briefing, ask anything you have told Kareeb, or make a voice message in 11 languages.

## Setup

1. Install Node.js 20.9 or newer.
2. Run `npm install`.
3. Copy `.env.example` to `.env.local` and add your Sarvam API key.
4. Run `npm run dev` and open http://localhost:3000.

## Tests

`tests/cases.mjs` holds everything we throw at Kareeb: real notes, vague ones, notes about nobody, prompt injection, SQL and script attacks, danger signs, and broken requests. They run against the real app and the real AI, which uses Sarvam credits.

1. In one terminal, run `MUTE=1 npm run dev`. `MUTE=1` skips speech, to save credits. In PowerShell, use `$env:MUTE=1; npm run dev`.
2. In another, run `npm test`. For part of it, add words from the group names, such as `npm test vague injection`.

**How Kareeb stays safe:** there is no database, so there is nothing for SQL to reach. The AI must quote the words that name each person, and code checks the quote against the note. Nothing is saved until you confirm it. Answers must point to a saved detail, or Kareeb says it does not know.
