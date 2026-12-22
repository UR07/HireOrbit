import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main className="welcome">
        <div className="hero">
          <div>
            <h1>The job says it. <span>The resume proves it.</span></h1>
            <p className="lead">HireOrbit reads both and introduces the right people. Which side are you on?</p>
          </div>
          <img src="/logo.svg" alt="" width={240} height={240} />
        </div>
        <div className="sides">
          <Link href="/recruiter" className="side side-recruiter">
            <h2>Recruiter</h2>
            <p className="sample-line">Strong <mark>Selenium</mark> and <mark>Java</mark>, 3 to 6 years</p>
            <p>Post a job, see the people who fit it, and contact them directly.</p>
            <small>Needs LinkedIn or a company email.</small>
            <span>Find people</span>
          </Link>
          <Link href="/candidate" className="side side-candidate">
            <h2>Candidate</h2>
            <p className="sample-line">Built a <mark>Selenium</mark> and <mark>Java</mark> suite of 640 tests</p>
            <p>Add your resume once and let approved recruiters find you.</p>
            <small>Free for candidates.</small>
            <span>Get found</span>
          </Link>
        </div>
        <p className="safety"><strong>Never pay for a job.</strong> Recruiters here may not ask for a fee, a deposit or bank details.</p>
      </main>
    </>
  );
}
