"use client";

import { useState } from "react";
import { detailsOf, knownBefore } from "@/lib/details";
import type { LanguageCode } from "@/lib/languages";
import type { PersonaId } from "@/lib/personas";
import { errorText, post } from "@/lib/post";
import { isGentle } from "@/lib/radar";
import type { Briefing, Person } from "@/lib/types";

type Props = { person: Person; persona: PersonaId; language: LanguageCode; today: string };

/** What to know before you dial. */
export function BriefingButton({ person, persona, language, today }: Props) {
  const [result, setResult] = useState<{ briefing: Briefing; audio: string | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    setError("");
    try {
      setResult(await post("/api/brief", {
        name: person.name,
        // Call history is left out: the card already shows it, and the model tends to garble it.
        details: detailsOf({ ...person, lastSpoke: "" }, today).filter((d) => !d.endsWith("No call recorded yet")),
        gentle: isGentle(person, today),
        persona,
        language,
      }));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  const { recap, careful } = knownBefore(person, today);
  const part = (title: string, lines: string[]) =>
    lines.length > 0 && <><h4>{title}</h4><ul>{lines.map((line, i) => <li key={i}>{line}</li>)}</ul></>;

  return (
    <>
      <button className="quiet" disabled={loading} onClick={result ? () => setResult(null) : load}>
        {loading ? "One second…" : result ? "Close briefing" : "Brief me"}
      </button>
      {error && <p role="alert" className="error">{error}</p>}
      {result && (
        <div className="panel" aria-label={`Briefing for ${person.name}`} role="region">
          {result.audio && <audio controls autoPlay src={`data:audio/wav;base64,${result.audio}`} />}
          {part("Remember", recap)}
          {part("Ask about", result.briefing.ask)}
          {careful && <p>{careful}</p>}
        </div>
      )}
    </>
  );
}
