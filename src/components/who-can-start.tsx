"use client";

import Link from "next/link";
import { useState } from "react";
import { inTime, nextDates, sayDay, sayHowMany } from "@/lib/start-date";
import { StartBar, TimelineScale } from "./timeline";
import { useToday } from "./use-browser";

// Invented people, only for this picture: a name and the days of notice they still have to serve.
const PEOPLE: [string, number][] = [["Ira Kulkarni", 30], ["Nandini Rao", 0], ["Devansh Mehta", 60], ["Farah Siddiqui", 15], ["Joseph Kurian", 90], ["Arnab Dutta", 60], ["Harpreet Gill", 45], ["Meenal Joshi", 30]];
const FIRST_DRAWN = new Date(2027, 0, 1);

/** The first thing on the home page: pick a date and see who could be there by then. */
export function WhoCanStart() {
  const known = useToday();
  const today = known ?? FIRST_DRAWN;
  const dates = nextDates(today);
  const [choice, setChoice] = useState(1);
  const needed = dates[choice];
  const date = sayDay(today, needed);
  return (
    // The server does not know the reader's date, so this keeps its place and shows once the browser has said.
    <section className="who-can" data-waiting={known ? undefined : ""}>
      <div className="who-can-head">
        <h1>Who can start by {date.replace(" ", "\u00a0")}?</h1>
        {/* Up here, so nobody has to scroll to begin. */}
        <p className="form-actions">
          <Link href="/recruiter" className="primary">I am hiring</Link>
          <Link href="/candidate" className="secondary">I am looking for a job</Link>
        </p>
        <div className="chips" role="group" aria-label="Needed by">
          {dates.map((days, index) => <button key={index} type="button" aria-pressed={index === choice} onClick={() => setChoice(index)}>{sayDay(today, days)}</button>)}
        </div>
      </div>
      <div className="timeline">
        <TimelineScale today={today} />
        <ol>
          {PEOPLE.map(([name, notice]) => (
            <li key={name} className="row" data-fits={inTime({ noticeDays: notice }, needed)}><span className="row-name">{name}</span><StartBar today={today} person={{ noticeDays: notice }} needed={needed} /></li>
          ))}
        </ol>
      </div>
      <div className="who-can-foot">
        <p><strong role="status">{sayHowMany(PEOPLE.map(([, noticeDays]) => ({ noticeDays })), needed, date)}</strong> The thin line is notice they still have to serve. HireOrbit shows it at the start, so you do not find out at the end. These people are invented.</p>
      </div>
    </section>
  );
}
