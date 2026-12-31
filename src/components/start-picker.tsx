import { useId, useState } from "react";
import { checkStart, isoAfter, LONGEST_NOTICE, NOTICE_CHOICES, readDays, readIso, sayDay, startFrom, type StartDraft } from "@/lib/start-date";
import { useToday } from "./use-browser";

type Props = { value: StartDraft; onChange: (value: StartDraft) => void };

const SOONER = [["buyout", "If it is bought out"], ["agreed", "If my employer agrees"]] as const;

/** When someone could start: their days of notice or their last working day, and whether it can be sooner. */
export function StartPicker({ value, onChange }: Props) {
  const id = useId();
  const today = useToday() ?? new Date();
  const { said, sooner } = value;
  const { noticeDays: notice } = startFrom(value, today);
  const wrong = checkStart(value, today);
  /** They have resigned, so they know the date and not only the days. */
  const [resigned, setResigned] = useState(() => readIso(said) !== undefined);
  /** What stands in the other kind of box, so trying both loses nothing. */
  const [other, setOther] = useState("");
  // Kept apart from the value, so a number that is also a button does not leave the box while someone types.
  const [typed, setTyped] = useState(() => (resigned || NOTICE_CHOICES.includes(Number(said || NaN)) ? "" : said));
  const early = sooner && !wrong.sooner ? readDays(sooner.days) : undefined;

  function answer(next: boolean) {
    if (next === resigned) return;
    setResigned(next);
    setOther(said);
    onChange({ said: other, sooner });
  }

  return (
    <div className="pick">
      <p className="pick-date" role="status">{notice === undefined ? "Not said yet" : notice === 0 ? "Right away" : sayDay(today, notice)}</p>
      <div className="kinds" role="group" aria-label="What you know">
        <button type="button" aria-pressed={!resigned} onClick={() => answer(false)}>Days of notice</button>
        <button type="button" aria-pressed={resigned} onClick={() => answer(true)}>Last working day</button>
      </div>
      {resigned ? (
        <p className="pick-other">
          <label htmlFor={id}>Your last working day</label>
          <input id={id} type="date" min={isoAfter(today, 0)} max={isoAfter(today, LONGEST_NOTICE - 1)} value={said} aria-invalid={Boolean(wrong.said)} aria-describedby={wrong.said ? `${id}-note` : undefined} onChange={(event) => onChange({ said: event.target.value, sooner })} />
        </p>
      ) : (
        <>
          <div className="pick-days" role="group" aria-label="Days of notice you have to serve">
            {NOTICE_CHOICES.map((days) => <button key={days} type="button" aria-pressed={days === readDays(said)} onClick={() => { setTyped(""); onChange({ said: String(days), sooner }); }}>{days || "None"}</button>)}
          </div>
          <p className="pick-other">
            <span>Days of notice you have to serve</span>
            <label htmlFor={id}>Other</label>
            <input id={id} type="text" inputMode="numeric" maxLength={3} value={typed} aria-invalid={Boolean(wrong.said)} aria-describedby={wrong.said ? `${id}-note` : undefined} onChange={(event) => { setTyped(event.target.value); onChange({ said: event.target.value, sooner }); }} />
          </p>
        </>
      )}
      {wrong.said && <p id={`${id}-note`} className="field-problem">{wrong.said}</p>}
      {notice !== undefined && notice > 0 && (
        <div className="pick-sooner" role="group" aria-labelledby={`${id}-sooner`}>
          <p id={`${id}-sooner`}>Could you leave sooner?</p>
          <div className="chips">
            <button type="button" aria-pressed={!sooner} onClick={() => onChange({ said })}>No</button>
            {SOONER.map(([how, label]) => <button key={how} type="button" aria-pressed={sooner?.how === how} onClick={() => onChange({ said, sooner: { how, days: sooner?.days ?? "" } })}>{label}</button>)}
          </div>
          {sooner && (
            <>
              <p className="pick-other">
                <label htmlFor={`${id}-days`}>Then I could start in this many days</label>
                <input id={`${id}-days`} type="text" inputMode="numeric" maxLength={3} value={sooner.days} aria-invalid={sooner.days.trim() !== "" && Boolean(wrong.sooner)} aria-describedby={`${id}-early`} onChange={(event) => onChange({ said, sooner: { ...sooner, days: event.target.value } })} />
              </p>
              <p id={`${id}-early`} role="status" className={sooner.days.trim() && wrong.sooner ? "field-problem" : undefined}>
                {early === undefined ? wrong.sooner : <>That is <strong>{early === 0 ? "right away" : sayDay(today, early)}</strong> at the earliest.</>}
              </p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
