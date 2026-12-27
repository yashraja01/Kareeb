"use client";

import { useState } from "react";
import { looksLikeKey } from "@/lib/key";

/** Visitors use their own Sarvam key, so nobody spends anyone else's credits. */
export function KeyForm({ saved, onSave }: { saved: boolean; onSave: (key: string) => boolean }) {
  const [key, setKey] = useState("");
  const [error, setError] = useState("");

  if (saved) {
    return (
      <div className="stack">
        <p>Your key is saved in this browser.</p>
        <button className="quiet" onClick={() => onSave("")}>Remove my key</button>
      </div>
    );
  }
  function submit() {
    if (!looksLikeKey(key.trim())) return setError("That doesn't look like a Sarvam API key. Copy the whole key and try again.");
    if (!onSave(key.trim())) setError("I couldn't save that. Your browser storage may be full or blocked.");
  }
  return (
    <div className="stack">
      <p>
        Get one from the <a href="https://dashboard.sarvam.ai" target="_blank" rel="noreferrer">Sarvam dashboard</a>. It uses your credits.
        It is kept in this browser, and sent through Kareeb&apos;s server to Sarvam with each request. The server never saves it.
      </p>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <input type="password" autoComplete="off" aria-label="Sarvam API key" placeholder="Paste your key" value={key} onChange={(e) => setKey(e.target.value)} />
        <button disabled={!key.trim()}>Save</button>
      </form>
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  );
}
