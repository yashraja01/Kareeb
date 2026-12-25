"use client";

import { useRef, useState } from "react";
import type { NoteResult } from "@/lib/types";

const MAX_SECONDS = 28; // Saaras accepts clips of up to 30 seconds

export default function Home() {
  const [status, setStatus] = useState<"idle" | "recording" | "thinking">("idle");
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<NoteResult | null>(null);
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);

  async function send(form: FormData) {
    setStatus("thinking");
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/note", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
      setTyped("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setStatus("idle");
    }
  }

  async function record() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const timer = setTimeout(() => rec.stop(), MAX_SECONDS * 1000);
      rec.ondataavailable = (e) => chunks.push(e.data);
      rec.onstop = () => {
        clearTimeout(timer);
        stream.getTracks().forEach((t) => t.stop());
        const type = rec.mimeType.split(";")[0] || "audio/webm";
        const form = new FormData();
        form.append("audio", new File(chunks, `note.${type.split("/")[1]}`, { type }));
        send(form);
      };
      rec.start();
      recorder.current = rec;
      setStatus("recording");
    } catch {
      setError("I need microphone access to listen. You can also type below.");
    }
  }

  function sendTyped() {
    const form = new FormData();
    form.append("text", typed);
    send(form);
  }

  return (
    <main>
      <h1>Kareeb</h1>
      <p>Tell me anything about your people. I&apos;ll remember.</p>

      <button
        className={`mic ${status}`}
        disabled={status === "thinking"}
        onClick={() => (status === "recording" ? recorder.current?.stop() : record())}
      >
        {{ idle: "Tell me something", recording: "Listening… tap to stop", thinking: "Remembering…" }[status]}
      </button>

      <form onSubmit={(e) => { e.preventDefault(); sendTyped(); }}>
        <input
          aria-label="Type a note"
          placeholder="Mausi ka operation 12 January ko hai"
          value={typed}
          maxLength={2000}
          onChange={(e) => setTyped(e.target.value)}
        />
        <button disabled={status !== "idle" || !typed.trim()}>Save</button>
      </form>

      {error && <p role="alert" className="error">{error}</p>}

      {result && (
        <section aria-live="polite">
          <blockquote>{result.transcript}</blockquote>
          <p><strong>{result.note.reply}</strong></p>
          {result.audio && <audio controls autoPlay src={`data:audio/wav;base64,${result.audio}`} />}
          {result.note.people.map((p, i) => (
            <article key={i}>
              <h2>{p.name} {p.spoke && <small>you spoke</small>}</h2>
              <ul>
                {p.facts.map((f, j) => <li key={j}>{f}</li>)}
                {p.events.map((e, j) => <li key={`e${j}`}>{e.what}: {e.date || "date unknown"}</li>)}
              </ul>
              {p.followUp && <p>Ask next: {p.followUp}</p>}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
