import type { LanguageCode } from "@/lib/languages";
import type { PersonaId } from "@/lib/personas";
import { drift, upcoming } from "@/lib/radar";
import type { Person } from "@/lib/types";
import { BriefingButton } from "./briefing";
import { MessageButton } from "./message";
import { Sheet } from "./sheet";

const EVERY = { 3: "every few days", 7: "every week", 14: "every 2 weeks", 30: "every month", 90: "every 3 months" };

const pretty = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

type Props = {
  person: Person; persona: PersonaId; language: LanguageCode; today: string;
  onChange: (change: Partial<Person>) => void; onClose: () => void;
};

/** Everything Kareeb knows about one person, and what you can do next. */
export function PersonSheet({ person: p, persona, language, today, onChange, onClose }: Props) {
  const events = upcoming(p, today);
  return (
    <Sheet label={`About ${p.name}`} title={p.name} onClose={onClose}>
      <p className="since">
        {p.passedAway ? "In loving memory" : p.lastSpoke ? `Last talked ${pretty(p.lastSpoke)}` : "No call recorded yet"}
        {!p.passedAway && drift(p, today) >= 1 && <strong> · time to call</strong>}
      </p>
      {events.length + p.facts.length > 0 && (
        <ul className="known">
          {events.map((e, i) => <li key={`e${i}`}><strong>{e.what}</strong>{e.date && `, ${pretty(e.date)}`}</li>)}
          {p.facts.map((f, i) => <li key={i}>{f.text}</li>)}
        </ul>
      )}
      {!p.passedAway && (
        <>
          {p.followUp && <p className="next">Ask next: {p.followUp}</p>}
          <div className="stack">
            <BriefingButton key={language} person={p} persona={persona} language={language} today={today} />
            <MessageButton name={p.name} myLanguage={language} />
            {p.lastSpoke !== today && <button className="quiet" onClick={() => onChange({ lastSpoke: today })}>We talked today</button>}
          </div>
          <label className="pick">
            Stay in touch
            <select value={p.everyDays} onChange={(e) => onChange({ everyDays: Number(e.target.value) })}>
              {Object.entries(EVERY).map(([days, label]) => <option key={days} value={days}>{label}</option>)}
            </select>
          </label>
        </>
      )}
    </Sheet>
  );
}
