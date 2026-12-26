"use client";

import { useState } from "react";
import { LANGUAGE_CODES, LANGUAGES, type LanguageCode, type MessageVoice } from "@/lib/languages";
import { errorText, post } from "@/lib/post";

/** Say it in your words, check it in theirs, then share it. Nothing is sent automatically. */
export function MessageButton({ name, myLanguage }: { name: string; myLanguage: LanguageCode }) {
  const [open, setOpen] = useState(false);
  const [gist, setGist] = useState("");
  const [language, setLanguage] = useState<LanguageCode>(myLanguage);
  const [voice, setVoice] = useState<MessageVoice>("woman");
  const [message, setMessage] = useState("");
  const [audio, setAudio] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await task();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }

  const draft = () => run(async () => {
    setAudio("");
    setMessage((await post<{ message: string }>("/api/message", { name, gist, language, voice })).message);
  });
  const record = () => run(async () => setAudio((await post<{ audio: string }>("/api/speak", { message, language, voice })).audio));

  async function share() {
    const bytes = Uint8Array.from(atob(audio), (c) => c.charCodeAt(0));
    const file = new File([bytes], "message.wav", { type: "audio/wav" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] }).catch(() => {}); // the user closed the share sheet
      return;
    }
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }

  // A changed language or voice makes the old draft wrong.
  const reset = () => { setMessage(""); setAudio(""); };

  if (!open) return <button className="quiet" onClick={() => setOpen(true)}>Send a message</button>;
  return (
    <div className="panel" role="region" aria-label={`Message for ${name}`}>
      <textarea aria-label="What do you want to say?" placeholder="Wish her luck, say I'll visit on Sunday" maxLength={400} value={gist} onChange={(e) => setGist(e.target.value)} />
      <label className="pick">
        Their language
        <select value={language} onChange={(e) => { setLanguage(e.target.value as LanguageCode); reset(); }}>
          {LANGUAGE_CODES.map((code) => <option key={code} value={code}>{LANGUAGES[code].name}</option>)}
        </select>
      </label>
      <label className="pick">
        Voice
        <select value={voice} onChange={(e) => { setVoice(e.target.value as MessageVoice); reset(); }}>
          <option value="woman">Woman</option>
          <option value="man">Man</option>
        </select>
      </label>
      {message && (
        <textarea aria-label="Message to send" lang={language} rows={4} maxLength={450} value={message} onChange={(e) => { setMessage(e.target.value); setAudio(""); }} />
      )}
      {audio && <audio controls src={`data:audio/wav;base64,${audio}`} />}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="row wrap">
        {!message && <button disabled={busy || !gist.trim()} onClick={draft}>{busy ? "Writing…" : "Write it"}</button>}
        {message && !audio && <button disabled={busy || !message.trim()} onClick={record}>{busy ? "Recording…" : "Make voice message"}</button>}
        {audio && <button onClick={share}>Share</button>}
        {message && <button className="quiet" disabled={busy} onClick={draft}>Rewrite</button>}
        <button className="quiet" onClick={() => setOpen(false)}>Close</button>
      </div>
    </div>
  );
}
