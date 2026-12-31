import { useId, useState } from "react";
import { LONGEST_NOTICE, NOTICE_CHOICES, readDays, sayDay } from "@/lib/start-date";
import { useToday } from "./use-browser";

type Props = { /** The days as they were typed. Empty when not said. */ value: string; onChange: (value: string) => void };

/** The days of notice someone has to serve, and the date that makes. */
export function StartPicker({ value, onChange }: Props) {
  const id = useId();
  const today = useToday();
  const notice = readDays(value);
  const wrong = value.trim() !== "" && notice === undefined;
  // Kept apart from the value, so a number that is also a button does not leave the box while someone types.
  const [typed, setTyped] = useState(() => (notice !== undefined && NOTICE_CHOICES.includes(notice) ? "" : value));
  return (
    <div className="pick">
      <p className="pick-date" role="status">{notice === undefined ? "Not said yet" : notice === 0 ? "Right away" : today && sayDay(today, notice)}</p>
      <div className="pick-days" role="group" aria-label="Days of notice you have to serve">
        {NOTICE_CHOICES.map((days) => <button key={days} type="button" aria-pressed={days === notice} onClick={() => { setTyped(""); onChange(String(days)); }}>{days || "None"}</button>)}
      </div>
      <p className="pick-other">
        <span>Days of notice you have to serve</span>
        <label htmlFor={id}>Other</label>
        <input id={id} type="text" inputMode="numeric" maxLength={3} value={typed} aria-invalid={wrong} aria-describedby={wrong ? `${id}-note` : undefined} onChange={(event) => { setTyped(event.target.value); onChange(event.target.value); }} />
      </p>
      {wrong && <p id={`${id}-note`} className="field-problem">Enter whole days, from 0 to {LONGEST_NOTICE}.</p>}
    </div>
  );
}
