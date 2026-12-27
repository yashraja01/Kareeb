"use client";

import { useEffect, useRef, useState } from "react";
import { allDetails } from "@/lib/details";
import { LANGUAGE_CODES, LANGUAGES } from "@/lib/languages";
import { loadKey, saveKey } from "@/lib/key";
import { addNote, emptyMemory, eraseMemory, loadMemory, saveMemory } from "@/lib/memory";
import { errorText, post } from "@/lib/post";
import { addDays, findNudges } from "@/lib/radar";
import { sampleMemory } from "@/lib/sample";
import type { Answer, Memory, NotePerson, NoteResult, Person } from "@/lib/types";
import { WORDS } from "@/lib/words";
import { BriefAll } from "./everyone";
import { Icon } from "./icons";
import { KeyForm } from "./key";
import { NudgeCard } from "./nudge";
import { PersonSheet } from "./person";
import { Radar } from "./radar";
import { Review } from "./review";
import { Settings } from "./settings";
import { Sheet } from "./sheet";

const MAX_SECONDS = 28; // Saaras accepts clips of up to 30 seconds

const realToday = () => new Date().toLocaleDateString("en-CA"); // YYYY-MM-DD

export function Home({ hasSharedKey }: { hasSharedKey: boolean }) {
  const [memory, setMemory] = useState<Memory>(emptyMemory);
  const [loaded, setLoaded] = useState(false);
  const [later, setLater] = useState<string[]>([]); // nudges put off until the next visit
  const [status, setStatus] = useState<"idle" | "recording" | "thinking">("idle");
  const [mode, setMode] = useState<"tell" | "ask">("tell");
  const [answer, setAnswer] = useState<(Answer & { question: string; audio: string | null }) | null>(null);
  const [sample, setSample] = useState(false); // the sample family is never saved
  const [ahead, setAhead] = useState(0); // days fast-forwarded, with the sample family only
  const [open, setOpen] = useState<{ person: string } | "settings" | "everyone" | "key" | null>(null); // which sheet is showing
  const [ownKey, setOwnKey] = useState(false);
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<NoteResult | null>(null);
  const [error, setError] = useState("");
  const recorder = useRef<MediaRecorder | null>(null);

  // localStorage only exists in the browser, so read it after the first render.
  useEffect(() => {
    setMemory(loadMemory(realToday()));
    setOwnKey(!!loadKey());
    setLoaded(true);
  }, []);

  const today = addDays(realToday(), ahead);
  const nudge = findNudges(memory.people, today).find((n) => !later.includes(n.person.name));

  function save(updated: Memory): boolean {
    try {
      if (!sample) saveMemory(updated);
      setMemory(updated);
      return true;
    } catch {
      setError("I couldn't save that. Your browser storage may be full or blocked.");
      return false;
    }
  }

  function remember(people: NotePerson[]) {
    if (result && save(addNote(memory, result.transcript, people, today))) setResult(null);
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
        allDetails(memory.people, today).forEach((d) => form.append("detail", d));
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

  function changeKey(key: string): boolean {
    try {
      saveKey(key);
    } catch {
      return false;
    }
    setOwnKey(!!key);
    setError("");
    if (key) setOpen(null);
    return true;
  }

  function showSample(on: boolean) {
    setMemory(on && memory.language ? sampleMemory(realToday(), memory.language) : loadMemory(realToday()));
    setSample(on);
    setAhead(0);
    setLater([]);
    setMode("tell");
    setOpen(null);
    setError("");
  }

  function forgetEverything() {
    try {
      eraseMemory();
      saveKey("");
      setOwnKey(false);
      setMemory(emptyMemory);
      setMode("tell");
      setLater([]);
    } catch {
      setError("I couldn't delete that. Clear this site's data in your browser settings.");
    }
    setOpen(null);
  }

  const { language, people } = memory;
  if (!loaded) return <main><h1>Kareeb</h1></main>;
  if (!language) {
    return (
      <main>
        <h1>Kareeb</h1>
        <h2>Choose your language</h2>
        <p>I&apos;ll speak to you in it.</p>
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
  const canTalk = hasSharedKey || ownKey;
  const busy = status !== "idle";
  const chosen = open && typeof open === "object" ? people.find((p) => p.name === open.person) : undefined;

  return (
    <main>
      <header>
        <h1>Kareeb</h1>
        {people.filter((p) => !p.passedAway).length > 1 && (
          <button className="white" disabled={busy} onClick={() => setOpen("everyone")}>Brief all</button>
        )}
        <button className="round white" aria-label="Settings" disabled={busy} onClick={() => setOpen("settings")}><Icon name="settings" /></button>
      </header>

      {sample && (
        <div className="time" role="group" aria-label="Sample family">
          <span aria-live="polite">{ahead ? `${ahead} days later` : "Sample family"}</span>
          <button className="white" disabled={busy} onClick={() => { setAhead(ahead + 7); setLater([]); }}>Skip a week</button>
          <button className="plain" disabled={busy} onClick={() => showSample(false)}>Exit</button>
        </div>
      )}

      <Radar people={people} today={today} onPick={(person) => setOpen({ person })} />

      {nudge ? (
        <NudgeCard
          key={`${nudge.person.name}-${nudge.reason}-${memory.persona}-${language}`}
          nudge={nudge}
          persona={memory.persona}
          language={language}
          onReady={() => setOpen({ person: nudge.person.name })}
          onTalked={() => updatePerson(nudge.person.name, { lastSpoke: today })}
          onLater={() => setLater([...later, nudge.person.name])}
        />
      ) : people.length > 0 ? (
        <section className="nudge"><h2>No calls due today</h2></section>
      ) : (
        <section className="nudge">
          <h2 lang={language}>{words.tagline}</h2>
          <button className="white" disabled={busy} onClick={() => showSample(true)}>Try a sample family</button>
          {!canTalk && <button className="green" onClick={() => setOpen("key")}>Add your Sarvam API key</button>}
        </section>
      )}

      {error && <p role="alert" className="error">{error}</p>}

      {people.length > 0 && (
        <div className="modes" role="group" aria-label="What do you want to do?">
          {(["tell", "ask"] as const).map((m) => (
            <button key={m} aria-pressed={mode === m} disabled={busy} onClick={() => setMode(m)}>
              {m === "tell" ? "Tell" : "Ask"}
            </button>
          ))}
        </div>
      )}

      {typing ? (
        <form onSubmit={(e) => { e.preventDefault(); sendTyped(); }}>
          <button type="button" className="round" aria-label="Speak instead" disabled={busy} onClick={() => setTyping(false)}><Icon name="mic" /></button>
          <input
            autoFocus
            lang={language}
            aria-label={mode === "ask" ? "Type a question" : "Type a note"}
            placeholder={words[mode]}
            value={typed}
            maxLength={2000}
            onChange={(e) => setTyped(e.target.value)}
          />
          <button className="green" disabled={busy || !typed.trim()}>{busy ? "…" : mode === "ask" ? "Ask" : "Tell"}</button>
        </form>
      ) : (
        <div className="talk">
          <button className="round white" aria-label="Type instead" disabled={busy} onClick={() => (canTalk ? setTyping(true) : setOpen("key"))}><Icon name="type" /></button>
          <button
            className={`mic ${status}`}
            aria-labelledby="mic-label"
            disabled={status === "thinking"}
            onClick={() => (status === "recording" ? recorder.current?.stop() : canTalk ? record() : setOpen("key"))}
          >
            <Icon name={status === "recording" ? "stop" : "mic"} size={40} />
          </button>
          <p id="mic-label" lang={language} aria-live="polite">
            {{ idle: words[mode], recording: words.listening, thinking: words.thinking }[status]}
          </p>
        </div>
      )}

      {result && <Review language={language} error={error} result={result} onSave={remember} onDiscard={() => setResult(null)} />}

      {answer && (
        <Sheet label="Answer" title={answer.question} onClose={() => setAnswer(null)}>
          <p className="reply" lang={language}>{answer.answer}</p>
          {answer.audio && <audio controls autoPlay src={`data:audio/wav;base64,${answer.audio}`} />}
          {answer.sources.length > 0 && <small>From what you told me: {answer.sources.join(" · ")}</small>}
        </Sheet>
      )}

      {chosen && (
        <PersonSheet
          key={chosen.name}
          person={chosen}
          persona={memory.persona}
          language={language}
          today={today}
          onChange={(change) => updatePerson(chosen.name, change)}
          onClose={() => setOpen(null)}
        />
      )}

      {open === "everyone" && (
        <BriefAll
          people={people}
          persona={memory.persona}
          language={language}
          today={today}
          onPick={(person) => setOpen({ person })}
          onClose={() => setOpen(null)}
        />
      )}

      {open === "key" && (
        <Sheet label="Sarvam API key" title="Add your Sarvam API key" onClose={() => setOpen(null)}>
          <p>Kareeb needs it to listen, think and speak.</p>
          <KeyForm saved={ownKey} onSave={changeKey} />
        </Sheet>
      )}

      {open === "settings" && (
        <Settings
          memory={memory}
          sample={sample}
          ownKey={ownKey}
          onKey={changeKey}
          onChange={(change) => save({ ...memory, ...change })}
          onPick={(person) => setOpen({ person })}
          onSample={() => showSample(true)}
          onDelete={forgetEverything}
          onClose={() => setOpen(null)}
        />
      )}
    </main>
  );
}
