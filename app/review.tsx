"use client";

import { useState } from "react";
import type { NotePerson, NoteResult } from "@/lib/types";

type Props = { result: NoteResult; language: string; onSave: (people: NotePerson[]) => void; onDiscard: () => void };

/** Check and correct what Kareeb understood before it is saved. */
export function Review({ result, language, onSave, onDiscard }: Props) {
  const [people, setPeople] = useState(result.note.people);
  const update = (i: number, change: Partial<NotePerson>) =>
    setPeople(people.map((p, j) => (j === i ? { ...p, ...change } : p)));
  const without = <T,>(list: T[], i: number) => list.filter((_, j) => j !== i);
  const replace = <T,>(list: T[], i: number, item: T) => list.map((old, j) => (j === i ? item : old));

  return (
    <section aria-label="Review note">
      <blockquote>{result.transcript}</blockquote>
      <p lang={language}><strong>{result.note.reply}</strong></p>
      {result.audio && <audio controls autoPlay src={`data:audio/wav;base64,${result.audio}`} />}

      {people.length > 0 && <h2>Did I get this right?</h2>}
      {people.map((p, i) => (
        <article key={i}>
          <div className="row">
            <input aria-label="Name" className="name" value={p.name} onChange={(e) => update(i, { name: e.target.value })} />
            <button className="remove" aria-label={`Remove ${p.name}`} onClick={() => setPeople(without(people, i))}>×</button>
          </div>
          <label className="check">
            <input type="checkbox" checked={p.spoke} onChange={(e) => update(i, { spoke: e.target.checked })} />
            I talked to them today
          </label>
          {result.note.people.some((found) => found.passedAway) && (
            <label className="check">
              <input type="checkbox" checked={p.passedAway} onChange={(e) => update(i, { passedAway: e.target.checked })} />
              They have passed away
            </label>
          )}
          {p.facts.map((fact, j) => (
            <div className="row" key={j}>
              <input aria-label="Detail" value={fact} onChange={(e) => update(i, { facts: replace(p.facts, j, e.target.value) })} />
              <button className="remove" aria-label="Remove detail" onClick={() => update(i, { facts: without(p.facts, j) })}>×</button>
            </div>
          ))}
          {p.events.map((event, j) => (
            <div className="row event" key={j}>
              <input aria-label="Event" value={event.what} onChange={(e) => update(i, { events: replace(p.events, j, { ...event, what: e.target.value }) })} />
              <input aria-label="Event date" type="date" value={event.date} onChange={(e) => update(i, { events: replace(p.events, j, { ...event, date: e.target.value }) })} />
              <button className="remove" aria-label="Remove event" onClick={() => update(i, { events: without(p.events, j) })}>×</button>
            </div>
          ))}
          <div className="row">
            <button className="quiet" onClick={() => update(i, { facts: [...p.facts, ""] })}>Add detail</button>
            <button className="quiet" onClick={() => update(i, { events: [...p.events, { what: "", date: "" }] })}>Add date</button>
          </div>
        </article>
      ))}

      <div className="row actions">
        {people.length > 0 && <button onClick={() => onSave(people)}>Remember this</button>}
        <button className="quiet" onClick={onDiscard}>{people.length > 0 ? "Discard" : "Close"}</button>
      </div>
    </section>
  );
}
