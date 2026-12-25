"use client";

import { useState } from "react";
import { PERSONAS, type PersonaId } from "@/lib/personas";
import type { Nudge } from "@/lib/radar";

type Props = { nudge: Nudge; persona: PersonaId; onTalked: () => void; onLater: () => void };

/** The reason shows straight away. The persona speaks only when asked, which also saves credits. */
export function NudgeCard({ nudge, persona, onTalked, onLater }: Props) {
  const [spoken, setSpoken] = useState<{ line: string; audio: string | null } | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");
  const [error, setError] = useState("");
  const speaker = PERSONAS[nudge.gentle ? "gentle" : persona].label.toLowerCase();

  async function hear() {
    setState("loading");
    try {
      const res = await fetch("/api/nudge", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          persona,
          name: nudge.person.name,
          reason: nudge.reason,
          askAbout: nudge.person.followUp,
          gentle: nudge.gentle,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSpoken(data);
      setState("idle");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setState("failed");
    }
  }

  return (
    <section className="nudge" aria-label="Who to call">
      <h2>Call {nudge.person.name}</h2>
      <p>{nudge.reason}.</p>
      {spoken && <p className="line" lang="hi">{spoken.line}</p>}
      {spoken?.audio && <audio controls autoPlay src={`data:audio/wav;base64,${spoken.audio}`} />}
      {state === "failed" && <p role="alert" className="error">{error}</p>}
      <div className="row">
        <button onClick={onTalked}>We talked</button>
        {!spoken && (
          <button className="quiet" disabled={state === "loading"} onClick={hear}>
            {state === "loading" ? "One second…" : `Hear the ${speaker}`}
          </button>
        )}
        <button className="quiet" onClick={onLater}>Later</button>
      </div>
    </section>
  );
}
