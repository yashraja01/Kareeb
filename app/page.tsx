"use client";

import { useEffect, useRef, useState } from "react";
import { addNote, emptyMemory, loadMemory, saveMemory } from "@/lib/memory";
import type { Memory, NotePerson, NoteResult } from "@/lib/types";
import { Review } from "./review";

const MAX_SECONDS = 28; // Saaras accepts clips of up to 30 seconds

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
const pretty = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function Home() {
  const [memory, setMemory] = useState<Memory>(emptyMemory);
  const [status, setStatus] = useState<"idle" | "recording" | "thinking">("idle");
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<NoteResult | null>(null);
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);

  // localStorage only exists in the browser, so read it after the first render.
  useEffect(() => setMemory(loadMemory()), []);

  function remember(people: NotePerson[]) {
    if (!result) return;
    const updated = addNote(memory, result.transcript, people, today());
    try {
      saveMemory(updated);
      setMemory(updated);
      setResult(null);
    } catch {
      setError("I couldn't save that. Your browser storage may be full or blocked.");
    }
  }

  async function send(form: FormData) {
    memory.people.forEach((p) => form.append("known", p.name));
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
        disabled={status === "thinking" || !!result}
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
        <button disabled={status !== "idle" || !!result || !typed.trim()}>Tell</button>
      </form>

      {error && <p role="alert" className="error">{error}</p>}

      {result && <Review result={result} onSave={remember} onDiscard={() => setResult(null)} />}

      {memory.people.length > 0 && (
        <section aria-label="Your people">
          <h2>Your people</h2>
          {memory.people.map((p) => (
            <article key={p.name}>
              <h3>{p.name}</h3>
              <small>{p.lastSpoke ? `Last talked ${pretty(p.lastSpoke)}` : "No call recorded yet"}</small>
              <ul>
                {p.events.map((e, i) => <li key={`e${i}`}><strong>{e.what}</strong>{e.date && `, ${pretty(e.date)}`}</li>)}
                {p.facts.map((f, i) => <li key={i}>{f.text}</li>)}
              </ul>
              {p.followUp && <p className="ask">Ask next: {p.followUp}</p>}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
