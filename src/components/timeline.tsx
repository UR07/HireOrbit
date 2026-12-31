import type { CSSProperties } from "react";
import { inTime, monthsOn, placeOf, sayDay, sayEarly, sayStart, soonest, SPAN, type Start } from "@/lib/start-date";

const percent = (share: number) => `${share * 100}%`;

/** The months above a timeline. */
export function TimelineScale({ today, span = SPAN }: { today: Date; span?: number }) {
  return (
    <div className="scale" aria-hidden="true">
      <span>Today</span>
      {monthsOn(today, span).map(({ name, at }) => <span key={name} data-edge={at > 0.88 ? "" : undefined} style={{ left: percent(at) }}>{name}</span>)}
    </div>
  );
}

type Props = { today: Date; person: Start; /** The day the job needs someone, counted from today. */ needed: number; span?: number };

/**
 * One person's line: thin while they serve notice, solid from the day they can start, marigold when that is in time.
 * The striped part before it is the time they win when the notice can get shorter.
 */
export function StartBar({ today, person, needed, span = SPAN }: Props) {
  const { noticeDays: notice, sooner } = person;
  const fits = inTime(person, needed);
  const early = soonest(person);
  const from = placeOf(notice ?? 0, span);
  const place = { "--from": percent(from), "--early": percent(placeOf(early ?? notice ?? 0, span)), "--at": percent(placeOf(needed, span)) } as CSSProperties;
  return (
    <span className="bar" data-fits={fits} data-late={fits === "maybe" ? undefined : from > 0.85 ? "always" : from > 0.5 ? "narrow" : undefined} style={place}>
      {early !== undefined && <b aria-hidden="true" />}
      {notice !== undefined && <i aria-hidden="true" />}
      {notice === undefined ? <span>Date not given</span> : fits === "maybe" ? (
        <span><span aria-hidden="true">Maybe {early ? sayDay(today, early) : "now"}<em>, {sooner!.how === "buyout" ? "if bought out" : "if agreed"}</em></span><span className="unseen">Can start {sayStart(today, notice)}, too late, or {sayEarly(today, person)}, in time</span></span>
      ) : (
        <span><span className="unseen">Can start </span>{sayStart(today, notice)}<span className="unseen">{fits ? ", in time" : ", too late"}</span></span>
      )}
    </span>
  );
}
