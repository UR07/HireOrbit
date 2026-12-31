import Link from "next/link";
import { HomeGate } from "@/components/side-lock";
import { SiteHeader } from "@/components/site-header";
import { WhoCanStart } from "@/components/who-can-start";
import { SIDE_KEY } from "@/lib/accounts/side";

// Invented jobs, only to show what the Jobs page says about each one.
const EXAMPLES = [
  ["Staff Nurse, ICU", "Up to 5.4 LPA", "Indore. Can wait 30 days"],
  ["Software Test Engineer", "Up to 14 LPA", "Bengaluru. Can wait 60 days"],
  ["Primary Teacher", "Up to 4.8 LPA", "Jaipur. Can wait 90 days"],
];

export default function Page() {
  return (
    <>
      <SiteHeader />
      {/* Hides the page before it is drawn when this device has someone signed in. */}
      <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("${SIDE_KEY}"))document.documentElement.dataset.returning=""}catch{}` }} />
      <HomeGate>
        <main className="welcome">
          <WhoCanStart />
          <section className="can-wait">
            <div>
              <h2>Ninety days of notice? Some jobs can wait.</h2>
              <p>Say once when you could start. Recruiters see the date beside your name, and open jobs say how long they can wait. It is free, and every company was checked by a person.</p>
              <p><Link href="/candidate" className="primary">Set my start date</Link></p>
            </div>
            <ul aria-label="Example jobs">
              {EXAMPLES.map(([title, pay, wait]) => <li key={title}><strong>{title}</strong><span>{pay}</span><p>{wait}</p></li>)}
              <li><small>These three are examples. <Link href="/jobs">See the real open jobs</Link></small></li>
            </ul>
          </section>
          <section className="promise">
            <h2>Skills first, dates second, and a reason beside every name.</h2>
            <div>
              <p>The list is ordered by how well people fit the job. Open any name to read what is met and what is missing.</p>
              <p className="safety"><strong>Never pay for a job.</strong> Recruiters here may not ask for a fee, a deposit or bank details.</p>
            </div>
          </section>
        </main>
      </HomeGate>
    </>
  );
}
