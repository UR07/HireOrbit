"use client";

import { useMemo, useRef, useState } from "react";
import { SAMPLE_CANDIDATES } from "@/data/sample-candidates";
import { SAMPLE_JOBS } from "@/data/sample-jobs";
import { findFeeRequest } from "@/lib/accounts/recruiter-checks";
import { parseJob } from "@/lib/matching/parse-job";
import { rankCandidates } from "@/lib/matching/rank";
import type { Candidate, ContactMethod, JobRequirements, Track } from "@/lib/matching/types";
import { parseResume } from "@/lib/resume/parse-resume";
import { readResumeFile, ResumeFileError } from "@/lib/resume/read-file";
import { useAction, type JobPost } from "./account-store";
import { MatchCard } from "./match-card";
import { Requirements } from "./requirements";

const WEAK_SCORE = 40;
const firstJob = SAMPLE_JOBS[0].text;

type FileProblem = { fileName: string; message: string };

type Props = {
  jobs: JobPost[];
  /** People who joined HireOrbit. Samples and added resumes are handled here. */
  people: Candidate[];
  onPost: (title: string, text: string) => Promise<void>;
  onClose: (id: string) => Promise<void>;
  onOpenContact?: (candidateId: string, jobId: string) => Promise<Partial<Record<ContactMethod, string>>>;
};

export function Workspace({ jobs, people: joined, onPost, onClose, onOpenContact }: Props) {
  const [text, setText] = useState(jobs[0]?.text ?? firstJob);
  const [readText, setReadText] = useState(text);
  const [job, setJob] = useState<JobRequirements>(() => parseJob(text));
  const [feeRequest, setFeeRequest] = useState<string>();
  const [uploads, setUploads] = useState<Candidate[]>([]);
  const [problems, setProblems] = useState<FileProblem[]>([]);
  const [reading, setReading] = useState(false);
  const [includeSamples, setIncludeSamples] = useState(true);
  const [chosenTrack, setChosenTrack] = useState<Track>("experienced");
  const [showWeak, setShowWeak] = useState(false);
  const { busy, problem: jobProblem, run } = useAction();
  const nextId = useRef(1);
  const peopleSection = useRef<HTMLElement>(null);

  const people = useMemo(() => [...joined, ...uploads, ...(includeSamples ? SAMPLE_CANDIDATES : [])], [joined, uploads, includeSamples]);
  const shortlist = useMemo(() => rankCandidates(job, people), [job, people]);

  // Fall back to the list that has people when the chosen one is empty.
  const other: Track = chosenTrack === "experienced" ? "fresher" : "experienced";
  const track = shortlist[chosenTrack].length === 0 && shortlist[other].length > 0 ? other : chosenTrack;
  const results = shortlist[track];
  const strong = results.filter(({ score }) => score >= WEAK_SCORE);
  const weak = results.filter(({ score }) => score < WEAK_SCORE);

  const posted = jobs.find((post) => post.text === readText);

  const contactJob = posted ?? jobs[0];
  const openContact = onOpenContact && contactJob && ((candidateId: string) => onOpenContact(candidateId, contactJob.id));

  function postJob() {
    const found = findFeeRequest(text);
    setFeeRequest(found);
    if (found) return;
    void run(async () => {
      await onPost((parseJob(text).title || "Untitled job").slice(0, 200), text);
      readJob(text);
    });
  }

  function readJob(value: string) {
    setFeeRequest(undefined);
    setText(value);
    setReadText(value);
    setJob(parseJob(value));
    setShowWeak(false);
    // On a phone the results sit below the job, so bring them into view.
    if (window.matchMedia("(max-width: 59.99rem)").matches) peopleSection.current?.scrollIntoView();
  }

  async function addFiles(files: File[]) {
    setReading(true);
    setProblems([]);
    const added: Candidate[] = [];
    const failed: FileProblem[] = [];
    // One at a time keeps memory steady when many resumes are chosen.
    for (const file of files) {
      try {
        const { text, links } = await readResumeFile(file);
        added.push(parseResume(text, file.name, `u${nextId.current++}`, { links }));
      } catch (error) {
        const message = error instanceof ResumeFileError ? error.message : "This resume could not be read.";
        failed.push({ fileName: file.name, message });
      }
    }
    setUploads((current) => [...current, ...added]);
    setProblems(failed);
    setReading(false);
  }

  return (
    <main className="layout">
      <section className="job" aria-label="The job">
        <label className="field-label" htmlFor="job-text">Job description</label>
        <textarea id="job-text" value={text} onChange={(event) => setText(event.target.value)} rows={11} maxLength={20000} placeholder="Paste the job description here" />
        <div className="job-actions">
          <button type="button" className="primary" onClick={postJob} disabled={busy || !text.trim() || jobs.some((post) => post.text === text)}>
            Post job
          </button>
          <label className="example">
            <span>Try an example</span>
            <select value={SAMPLE_JOBS.find((sample) => sample.text === text)?.id ?? ""} onChange={(event) => readJob(SAMPLE_JOBS.find(({ id }) => id === event.target.value)!.text)}>
              <option value="" disabled>Choose a job</option>
              {SAMPLE_JOBS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
        </div>
        {jobProblem && <p className="field-problem" role="alert">{jobProblem}</p>}
        {feeRequest && (
          <p className="field-problem" role="alert">This post mentions “{feeRequest}”. Jobs that ask candidates for money cannot be posted. Remove it, or say clearly that you never ask for one.</p>
        )}
        {jobs.length > 0 && (
          <div className="posted">
            <h2>Your posted jobs</h2>
            <ul>
              {jobs.map((post) => (
                <li key={post.id}>
                  <button type="button" className="text-button" aria-current={post.text === readText} onClick={() => readJob(post.text)}>{post.title}</button>
                  <button type="button" className="remove" aria-label={`Close ${post.title}`} disabled={busy} onClick={() => run(() => onClose(post.id))}>×</button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <Requirements job={job} onChange={setJob} />
      </section>

      <section className="people" ref={peopleSection} aria-label="Matching people">
        <div className="pool">
          <div>
            <h2>{job.title || "Untitled job"}</h2>
            <p>{posted ? "Posted" : "Not posted yet"}, {people.length} people compared</p>
          </div>
          <div className="pool-actions">
            <label className="check">
              <input type="checkbox" checked={includeSamples} onChange={(event) => setIncludeSamples(event.target.checked)} />
              Include sample people
            </label>
            <label className="upload">
              <input
                type="file"
                multiple
                accept=".pdf,.docx,.txt"
                disabled={reading}
                onChange={(event) => {
                  const files = [...(event.target.files ?? [])];
                  event.target.value = "";
                  if (files.length) void addFiles(files);
                }}
              />
              <span>{reading ? "Reading resumes…" : "Add resumes"}</span>
            </label>
          </div>
        </div>

        {uploads.length > 0 && (
          <p className="uploads">
            {uploads.length} {uploads.length === 1 ? "resume" : "resumes"} added{" "}
            <button type="button" className="text-button" onClick={() => setUploads([])}>Remove added resumes</button>
          </p>
        )}
        {problems.length > 0 && (
          <ul className="problems" role="alert">
            {problems.map(({ fileName, message }, index) => <li key={index}><strong>{fileName}</strong> {message}</li>)}
          </ul>
        )}

        <div className="tracks" role="group" aria-label="Experience level">
          {(["experienced", "fresher"] as const).map((option) => (
            <button key={option} type="button" aria-pressed={track === option} disabled={shortlist[option].length === 0} onClick={() => { setChosenTrack(option); setShowWeak(false); }}>
              {option === "experienced" ? "Experienced" : "Freshers"} <span>{shortlist[option].length}</span>
            </button>
          ))}
        </div>

        {results.length === 0 ? (
          <div className="empty">
            <h3>{people.length ? "Nobody fits these requirements" : "No people to compare yet"}</h3>
            <p>{people.length ? "Loosen a limit or change an essential skill to see more people." : "Add resumes, or include the sample people."}</p>
          </div>
        ) : (
          <>
            {strong.length === 0 && <p className="notice">No strong matches. The closest people are below.</p>}
            <ol className="matches">
              {strong.map((result, index) => (
                <MatchCard key={result.candidate.id} result={result} rank={index + 1} jobTitle={job.title} openContact={openContact} openAtFirst={index === 0} />
              ))}
              {(showWeak || strong.length === 0) && weak.map((result, index) => (
                <MatchCard key={result.candidate.id} result={result} rank={strong.length + index + 1} jobTitle={job.title} openContact={openContact} />
              ))}
            </ol>
            {weak.length > 0 && strong.length > 0 && (
              <button type="button" className="text-button" onClick={() => setShowWeak(!showWeak)}>
                {showWeak ? "Hide" : "Show"} {weak.length} weaker {weak.length === 1 ? "match" : "matches"}
              </button>
            )}
          </>
        )}

        {shortlist.excluded.length > 0 && (
          <details className="excluded">
            <summary>{shortlist.excluded.length} {shortlist.excluded.length === 1 ? "person" : "people"} left out by your limits</summary>
            <ul>
              {shortlist.excluded.map(({ candidate, reasons }) => <li key={candidate.id}><strong>{candidate.name}</strong> {reasons.join(". ")}</li>)}
            </ul>
          </details>
        )}
      </section>
    </main>
  );
}
