"use client";

import { useState } from "react";
import { LANGUAGE_CODES, LANGUAGES, type LanguageCode } from "@/lib/languages";
import { PERSONAS, type PersonaId } from "@/lib/personas";
import type { Memory } from "@/lib/types";
import { KeyForm } from "./key";
import { Sheet } from "./sheet";

type Props = {
  memory: Memory; sample: boolean; ownKey: boolean;
  onKey: (key: string) => boolean;
  onChange: (change: Partial<Memory>) => void;
  onPick: (name: string) => void; onSample: () => void; onDelete: () => void; onClose: () => void;
};

export function Settings({ memory, sample, ownKey, onKey, onChange, onPick, onSample, onDelete, onClose }: Props) {
  const [sure, setSure] = useState(false);
  return (
    <Sheet label="Settings" title="Settings" onClose={onClose}>
      <label className="pick">
        Language
        <select value={memory.language} onChange={(e) => onChange({ language: e.target.value as LanguageCode })}>
          {LANGUAGE_CODES.map((code) => <option key={code} value={code}>{LANGUAGES[code].native}</option>)}
        </select>
      </label>
      <label className="pick">
        Who should nudge you?
        <select value={memory.persona} onChange={(e) => onChange({ persona: e.target.value as PersonaId })}>
          {Object.entries(PERSONAS).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
        </select>
      </label>

      {memory.people.length > 0 && (
        <>
          <h3>Everyone you&apos;ve told me about</h3>
          <div className="everyone">
            {memory.people.map((p) => <button key={p.name} className="quiet" onClick={() => onPick(p.name)}>{p.name}</button>)}
          </div>
        </>
      )}

      <h3>Sarvam API key</h3>
      <KeyForm saved={ownKey} onSave={onKey} />

      <h3>Your privacy</h3>
      <p>
        What you save stays in this browser, on this device. There is no account, and Kareeb keeps no copy.
        When you speak, type, ask or tap for a voice, the words needed are sent to Sarvam AI to be understood or spoken.
      </p>
      {!sample && (
        <div className="stack">
          <button className="quiet" onClick={onSample}>Try a sample family</button>
          {sure ? (
            <>
              <p role="alert" className="error">This erases everyone and everything you&apos;ve told Kareeb, and your API key. It can&apos;t be undone.</p>
              <button onClick={onDelete}>Yes, delete everything</button>
              <button className="quiet" onClick={() => setSure(false)}>Keep it</button>
            </>
          ) : (
            <button className="quiet" onClick={() => setSure(true)}>Delete everything</button>
          )}
        </div>
      )}
    </Sheet>
  );
}
