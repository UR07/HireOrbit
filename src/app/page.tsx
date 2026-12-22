import { MatchOrbit } from "@/components/match-orbit";
import { SideCard } from "@/components/side-card";
import { HomeGate } from "@/components/side-lock";
import { SiteHeader } from "@/components/site-header";
import { SIDE_KEY } from "@/lib/accounts/side";

export default function Page() {
  return (
    <>
      <SiteHeader />
      {/* Hides the choice before it is drawn when this device has someone signed in. */}
      <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem("${SIDE_KEY}"))document.documentElement.dataset.returning=""}catch{}` }} />
      <HomeGate>
        <main className="welcome">
          <div className="hero">
            <h1>The job says it. <span>The resume proves it.</span></h1>
            <p className="lead">HireOrbit reads both and introduces the right people. Which side are you on?</p>
          </div>
          <div className="sides">
            <SideCard side="recruiter">
              <h2>Recruiter</h2>
              <p className="sample-line">Strong <mark>Selenium</mark> and <mark>Java</mark>, 0 to 3 years</p>
              <p>Post a job, see the people who fit it, and contact them directly.</p>
              <small>Needs LinkedIn or a company email.</small>
              <span>Find people <i aria-hidden="true">→</i></span>
            </SideCard>
            <SideCard side="candidate">
              <h2>Candidate</h2>
              <p className="sample-line">Built a <mark>Selenium</mark> and <mark>Java</mark> suite of 640 tests</p>
              <p>Add your resume once and let approved recruiters find you.</p>
              <small>Free for candidates.</small>
              <span>Get found <i aria-hidden="true">→</i></span>
            </SideCard>
          </div>
          <MatchOrbit />
          <p className="safety"><strong>Never pay for a job.</strong> Recruiters here may not ask for a fee, a deposit or bank details.</p>
        </main>
      </HomeGate>
    </>
  );
}
