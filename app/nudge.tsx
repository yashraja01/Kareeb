"use client";

import { useRef, useState } from "react";
import type { LanguageCode } from "@/lib/languages";
import { PERSONAS, type PersonaId } from "@/lib/personas";
import { errorText, post } from "@/lib/post";
import type { Nudge } from "@/lib/radar";
import { Icon } from "./icons";

type Props = {
  nudge: Nudge; persona: PersonaId; language: LanguageCode;
  onReady: () => void; onTalked: () => void; onLater: () => void;
};

/** The reason shows straight away. The persona speaks only when asked, which also saves credits. */
export function NudgeCard({ nudge, persona, language, onReady, onTalked, onLater }: Props) {
  const [spoken, setSpoken] = useState<{ line: string; audio: string | null } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const player = useRef<HTMLAudioElement>(null);
  const speaker = PERSONAS[nudge.gentle ? "gentle" : persona].label.toLowerCase();

  async function hear() {
    if (spoken) return void player.current?.play();
    setLoading(true);
    setError("");
    try {
      setSpoken(await post("/api/nudge", {
        persona,
        language,
        name: nudge.person.name,
        reason: nudge.reason,
        askAbout: nudge.person.followUp,
        gentle: nudge.gentle,
      }));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="nudge" aria-label="Who to call">
      <div className="nudge-top">
        <div>
          <h2>Call {nudge.person.name}</h2>
          {spoken ? <p className="line" lang={language}>{spoken.line}</p> : <p>{loading ? "One second…" : `${nudge.reason}.`}</p>}
        </div>
        {(!spoken || spoken.audio) && (
          <button className="round white" disabled={loading} aria-label={spoken ? "Play again" : `Hear the ${speaker}`} onClick={hear}>
            <Icon name="hear" />
          </button>
        )}
      </div>
      {spoken?.audio && <audio ref={player} autoPlay src={`data:audio/wav;base64,${spoken.audio}`} />}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="row">
        <button className="green" onClick={onReady}>Get ready</button>
        <button className="white" onClick={onTalked}>We talked</button>
        <button className="plain" onClick={onLater}>Later</button>
      </div>
    </section>
  );
}
