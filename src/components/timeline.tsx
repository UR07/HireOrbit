import type { CSSProperties } from "react";
import { inTime, monthsOn, placeOf, sayStart, SPAN } from "@/lib/start-date";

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

type Props = { today: Date; notice?: number; /** The day the job needs someone, counted from today. */ needed: number; span?: number };

/** One person's line: thin while they serve notice, solid from the day they can start, marigold when that is in time. */
export function StartBar({ today, notice, needed, span = SPAN }: Props) {
  const fits = inTime(notice, needed);
  const from = placeOf(notice ?? 0, span);
  return (
    <span className="bar" data-fits={fits} data-late={from > 0.85 ? "always" : from > 0.5 ? "narrow" : undefined} style={{ "--from": percent(from), "--at": percent(placeOf(needed, span)) } as CSSProperties}>
      {notice !== undefined && <i aria-hidden="true" />}
      <span>{notice === undefined ? "Date not given" : <><span className="unseen">Can start </span>{sayStart(today, notice)}<span className="unseen">{fits ? ", in time" : ", too late"}</span></>}</span>
    </span>
  );
}
