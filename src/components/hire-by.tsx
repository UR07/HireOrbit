import { useState } from "react";
import { daysUntil, isoAfter, LONGEST_NOTICE, sayDay } from "@/lib/start-date";

type Props = {
  today: Date;
  /** The day the job needs someone, counted from today. */
  needed: number;
  /** The length of the timeline, and of the slider under the date. */
  span: number;
  note?: string;
  only: boolean;
  onOnly: (only: boolean) => void;
  /** `stretch` asks for a timeline that reaches this day. */
  onPick: (day: string, stretch: boolean) => void;
};

/** The day a job needs someone: a date to pick, a slider to try others, and a way to see only who can make it. */
export function HireBy({ today, needed, span, note, only, onOnly, onPick }: Props) {
  /** What stands in the date box while it is not a day someone can be hired by. */
  const [typed, setTyped] = useState<string>();

  function pick(value: string) {
    const days = daysUntil(today, value);
    const fine = days !== undefined && days >= 0 && days < LONGEST_NOTICE;
    setTyped(fine ? undefined : value);
    if (fine) onPick(value, true);
  }

  return (
    <div className="needed">
      <div className="needed-day">
        <label htmlFor="hire-by">Hire by <strong>{sayDay(today, needed)}</strong></label>
        <input id="hire-by" type="date" min={isoAfter(today, 0)} max={isoAfter(today, LONGEST_NOTICE - 1)} value={typed ?? isoAfter(today, needed)} aria-invalid={Boolean(typed)} aria-describedby="hire-by-note" onChange={(event) => pick(event.target.value)} onBlur={() => { if (!typed) setTyped(undefined); }} />
      </div>
      <input id="needed" type="range" aria-label="Try another date" min={0} max={span} value={Math.min(needed, span)} aria-valuetext={sayDay(today, needed)} onChange={(event) => { setTyped(undefined); onPick(isoAfter(today, Number(event.target.value)), false); }} />
      <p id="hire-by-note" role="status" className={typed ? "field-problem" : "hint"}>{typed ? "Pick a day from today to a year ahead." : note}</p>
      <label className="check"><input type="checkbox" checked={only} onChange={(event) => onOnly(event.target.checked)} /> Only people who can join by then</label>
    </div>
  );
}
