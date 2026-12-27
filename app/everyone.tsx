"use client";

import { useState } from "react";
import type { LanguageCode } from "@/lib/languages";
import type { PersonaId } from "@/lib/personas";
import { errorText, post } from "@/lib/post";
import { roundUp } from "@/lib/radar";
import type { Person } from "@/lib/types";
import { Sheet } from "./sheet";

const SPOKEN = 5; // more than five is tiring to listen to

type Props = {
  people: Person[]; persona: PersonaId; language: LanguageCode; today: string;
  onPick: (name: string) => void; onClose: () => void;
};

/** One line each, most pressing first. The text comes from memory, so it is instant and cannot be made up. */
export function BriefAll({ people, persona, language, today, onPick, onClose }: Props) {
  const [audio, setAudio] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const all = roundUp(people, today);
  const spoken = all.slice(0, SPOKEN);

  async function listen() {
    setLoading(true);
    setError("");
    try {
      const result = await post<{ audio: string | null }>("/api/brief-all", {
        news: spoken.map((p) => ({ name: p.person.name, reason: p.reason })),
        gentle: spoken.some((p) => p.gentle),
        persona,
        language,
      });
      if (result.audio) setAudio(result.audio);
      else setError("I can't speak right now, but it's all written here.");
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Sheet label="Brief all" title="Everyone in brief" onClose={onClose}>
      {audio ? (
        <audio controls autoPlay src={`data:audio/wav;base64,${audio}`} />
      ) : (
        <button className="full" disabled={loading} onClick={listen}>
          {loading ? "One second…" : all.length > SPOKEN ? `Listen to the first ${SPOKEN}` : "Listen"}
        </button>
      )}
      {error && <p role="alert" className="error">{error}</p>}
      <ul className="brief">
        {all.map(({ person, reason, urgent }) => (
          <li key={person.name}>
            <button className="plain" onClick={() => onPick(person.name)}>
              <strong>{person.name}{urgent && <em> · time to call</em>}</strong>
              <span>{reason}.</span>
              {person.followUp && <span className="next">Ask: {person.followUp}</span>}
            </button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
