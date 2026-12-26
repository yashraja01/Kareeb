"use client";

import { useEffect, useRef, useState } from "react";
import { allDetails } from "@/lib/details";
import { LANGUAGE_CODES, LANGUAGES, type LanguageCode } from "@/lib/languages";
import { addNote, emptyMemory, loadMemory, saveMemory } from "@/lib/memory";
import { PERSONAS, type PersonaId } from "@/lib/personas";
import { errorText, post } from "@/lib/post";
import { findNudges, upcoming } from "@/lib/radar";
import type { Answer, Memory, NotePerson, NoteResult, Person } from "@/lib/types";
import { WORDS } from "@/lib/words";
import { BriefingButton } from "./briefing";
import { MessageButton } from "./message";
import { NudgeCard } from "./nudge";
import { Radar } from "./radar";
import { Review } from "./review";

const MAX_SECONDS = 28; // Saaras accepts clips of up to 30 seconds

const EVERY = { 3: "every few days", 7: "every week", 14: "every 2 weeks", 30: "every month", 90: "every 3 months" };

const today = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD
const pretty = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

export default function Home() {
  const [memory, setMemory] = useState<Memory>(emptyMemory);
  const [loaded, setLoaded] = useState(false);
  const [later, setLater] = useState<string[]>([]); // nudges put off until the next visit
  const [status, setStatus] = useState<"idle" | "recording" | "thinking">("idle");
  const [mode, setMode] = useState<"tell" | "ask">("tell");
  const [answer, setAnswer] = useState<(Answer & { question: string; audio: string | null }) | null>(null);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<NoteResult | null>(null);
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);

  // localStorage only exists in the browser, so read it after the first render.
  useEffect(() => {
    setMemory(loadMemory(today()));
    setLoaded(true);
  }, []);

  const nudge = findNudges(memory.people, today()).find((n) => !later.includes(n.person.name));

  function save(updated: Memory): boolean {
    try {
      saveMemory(updated);
      setMemory(updated);
      return true;
    } catch {
      setError("I couldn't save that. Your browser storage may be full or blocked.");
      return false;
    }
  }

  function remember(people: NotePerson[]) {
    if (result && save(addNote(memory, result.transcript, people, today()))) setResult(null);
  }

  const updatePerson = (name: string, change: Partial<Person>) =>
    save({ ...memory, people: memory.people.map((p) => (p.name === name ? { ...p, ...change } : p)) });

  async function send(form: FormData) {
    setStatus("thinking");
    setError("");
    setResult(null);
    setAnswer(null);
    form.append("language", memory.language);
    try {
      if (mode === "ask") {
        allDetails(memory.people, today()).forEach((d) => form.append("detail", d));
        setAnswer(await post("/api/ask", form));
      } else {
        memory.people.forEach((p) => form.append("known", p.name));
        setResult(await post("/api/note", form));
      }
      setTyped("");
    } catch (e) {
      setError(errorText(e));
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

  const { language } = memory;
  if (!loaded) return <main><h1>Kareeb</h1></main>;
  if (!language) {
    return (
      <main>
        <h1>Kareeb</h1>
        <p>Choose your language. I&apos;ll speak to you in it.</p>
        <div className="languages">
          {LANGUAGE_CODES.map((code) => (
            <button key={code} lang={code} aria-label={LANGUAGES[code].name} onClick={() => save({ ...memory, language: code })}>
              {LANGUAGES[code].native}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="error">{error}</p>}
      </main>
    );
  }
  const words = WORDS[language];

  return (
    <main>
      <header>
        <h1>Kareeb</h1>
        <select
          aria-label="Language"
          value={language}
          disabled={status !== "idle"}
          onChange={(e) => { setAnswer(null); save({ ...memory, language: e.target.value as LanguageCode }); }}
        >
          {LANGUAGE_CODES.map((code) => <option key={code} value={code}>{LANGUAGES[code].native}</option>)}
        </select>
      </header>
      <p lang={language}>{words.tagline}</p>

      {memory.people.length > 0 && (
        <div className="modes" role="group" aria-label="What do you want to do?">
          {(["tell", "ask"] as const).map((m) => (
            <button key={m} aria-pressed={mode === m} disabled={status !== "idle" || !!result} onClick={() => { setMode(m); setAnswer(null); }}>
              {m === "tell" ? "Tell" : "Ask"}
            </button>
          ))}
        </div>
      )}

      <button
        className={`mic ${status}`}
        lang={language}
        disabled={status === "thinking" || !!result}
        onClick={() => (status === "recording" ? recorder.current?.stop() : record())}
      >
        {{ idle: words[mode], recording: words.listening, thinking: words.thinking }[status]}
      </button>

      <form onSubmit={(e) => { e.preventDefault(); sendTyped(); }}>
        <input
          aria-label={mode === "ask" ? "Type a question" : "Type a note"}
          placeholder="Or type here"
          value={typed}
          maxLength={2000}
          onChange={(e) => setTyped(e.target.value)}
        />
        <button disabled={status !== "idle" || !!result || !typed.trim()}>{mode === "ask" ? "Ask" : "Tell"}</button>
      </form>

      {error && <p role="alert" className="error">{error}</p>}

      {result && <Review language={language} result={result} onSave={remember} onDiscard={() => setResult(null)} />}

      {answer && (
        <section className="answer" aria-label="Answer" aria-live="polite">
          <blockquote>{answer.question}</blockquote>
          <p lang={language}><strong>{answer.answer}</strong></p>
          {answer.audio && <audio controls autoPlay src={`data:audio/wav;base64,${answer.audio}`} />}
          {answer.sources.length > 0 && <small>From what you told me: {answer.sources.join(" · ")}</small>}
        </section>
      )}

      {!result && !answer && nudge && (
        <NudgeCard
          key={`${nudge.person.name}-${memory.persona}-${language}`}
          nudge={nudge}
          persona={memory.persona}
          language={language}
          onTalked={() => updatePerson(nudge.person.name, { lastSpoke: today() })}
          onLater={() => setLater([...later, nudge.person.name])}
        />
      )}

      {memory.people.length > 0 && (
        <section aria-label="Your people">
          <h2>Your people</h2>
          <Radar people={memory.people} today={today()} />
          <label className="pick">
            Who should nudge you?
            <select value={memory.persona} onChange={(e) => save({ ...memory, persona: e.target.value as PersonaId })}>
              {Object.entries(PERSONAS).map(([id, p]) => <option key={id} value={id}>{p.label}</option>)}
            </select>
          </label>
          {memory.people.map((p, i) => (
            <article key={p.name} id={`person-${i}`}>
              <h3>{p.name}</h3>
              <small>
                {p.passedAway ? "In loving memory" : p.lastSpoke ? `Last talked ${pretty(p.lastSpoke)}` : "No call recorded yet"}
              </small>
              <ul>
                {upcoming(p, today()).map((e, j) => (
                  <li key={`e${j}`}><strong>{e.what}</strong>{e.date && `, ${pretty(e.date)}`}</li>
                ))}
                {p.facts.map((f, j) => <li key={j}>{f.text}</li>)}
              </ul>
              {!p.passedAway && (
                <>
                  {p.followUp && <p className="ask">Ask next: {p.followUp}</p>}
                  <label className="pick">
                    Stay in touch
                    <select value={p.everyDays} onChange={(e) => updatePerson(p.name, { everyDays: Number(e.target.value) })}>
                      {Object.entries(EVERY).map(([days, label]) => <option key={days} value={days}>{label}</option>)}
                    </select>
                  </label>
                  <div className="row wrap">
                    <BriefingButton key={language} person={p} persona={memory.persona} language={language} today={today()} />
                    <MessageButton name={p.name} myLanguage={language} />
                  </div>
                </>
              )}
            </article>
          ))}
        </section>
      )}
    </main>
  );
}
