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
          <div className="stage sides">
            <h1 className="unseen">HireOrbit. Which side are you on?</h1>
            <SideCard side="candidate"><strong>I&apos;m looking <br />for work</strong><span>Glow, and be found</span></SideCard>
            <SideCard side="recruiter"><strong>I&apos;m looking <br />for someone</strong><span>Find who fits your light</span></SideCard>
          </div>
          <div className="intro">
            <div>
              <h2>The job says it. The resume proves it.</h2>
              <p className="lead">HireOrbit reads both and introduces the right people. A match is two lights overlapping: what the job needs, and what someone has really done.</p>
              <p className="safety"><strong>Never pay for a job.</strong> Recruiters here may not ask for a fee, a deposit or bank details.</p>
            </div>
            <MatchOrbit />
          </div>
        </main>
      </HomeGate>
    </>
  );
}
