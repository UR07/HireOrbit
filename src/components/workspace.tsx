"use client";

import { useMemo, useRef, useState } from "react";
import { SAMPLE_CANDIDATES } from "@/data/sample-candidates";
import { SAMPLE_JOBS } from "@/data/sample-jobs";
import { parseJob } from "@/lib/matching/parse-job";
import { rankCandidates } from "@/lib/matching/rank";
import type { Candidate, JobRequirements, Track } from "@/lib/matching/types";
import { parseResume } from "@/lib/resume/parse-resume";
import { readResumeFile, ResumeFileError } from "@/lib/resume/read-file";
import { MatchCard } from "./match-card";
import { Requirements } from "./requirements";

const WEAK_SCORE = 40;
const firstJob = SAMPLE_JOBS[0].text;

type FileProblem = { fileName: string; message: string };

export function Workspace() {
  const [text, setText] = useState(firstJob);
  const [readText, setReadText] = useState(firstJob);
  const [job, setJob] = useState<JobRequirements>(() => parseJob(firstJob));
  const [uploads, setUploads] = useState<Candidate[]>([]);
  const [problems, setProblems] = useState<FileProblem[]>([]);
  const [reading, setReading] = useState(false);
  const [includeSamples, setIncludeSamples] = useState(true);
  const [chosenTrack, setChosenTrack] = useState<Track>("experienced");
  const [showWeak, setShowWeak] = useState(false);
  const nextId = useRef(1);
  const peopleSection = useRef<HTMLElement>(null);

  const people = useMemo(() => [...uploads, ...(includeSamples ? SAMPLE_CANDIDATES : [])], [uploads, includeSamples]);
  const shortlist = useMemo(() => rankCandidates(job, people), [job, people]);

  // Fall back to the list that has people when the chosen one is empty.
  const other: Track = chosenTrack === "experienced" ? "fresher" : "experienced";
  const track = shortlist[chosenTrack].length === 0 && shortlist[other].length > 0 ? other : chosenTrack;
  const results = shortlist[track];
  const strong = results.filter(({ score }) => score >= WEAK_SCORE);
  const weak = results.filter(({ score }) => score < WEAK_SCORE);

  function readJob(value: string) {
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
        added.push(parseResume(await readResumeFile(file), file.name, `u${nextId.current++}`));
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
    <>
      <header className="top">
        <h1>Candidate matching</h1>
        <p>Prototype. The sample people are invented, and resumes you add stay in this browser tab.</p>
      </header>

      <main className="layout">
        <section className="job" aria-label="The job">
          <label className="field-label" htmlFor="job-text">Job description</label>
          <textarea id="job-text" value={text} onChange={(event) => setText(event.target.value)} rows={11} placeholder="Paste the job description here" />
          <div className="job-actions">
            <button type="button" className="primary" onClick={() => readJob(text)} disabled={!text.trim() || text === readText}>
              Find matches
            </button>
            <label className="example">
              <span>Try an example</span>
              <select value={SAMPLE_JOBS.find((sample) => sample.text === text)?.id ?? ""} onChange={(event) => readJob(SAMPLE_JOBS.find(({ id }) => id === event.target.value)!.text)}>
                <option value="" disabled>Choose a job</option>
                {SAMPLE_JOBS.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
          </div>
          <Requirements job={job} onChange={setJob} />
        </section>

        <section className="people" ref={peopleSection} aria-label="Matching people">
          <div className="pool">
            <div>
              <h2>{job.title || "Untitled job"}</h2>
              <p>{people.length} people compared</p>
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
                  <MatchCard key={result.candidate.id} result={result} rank={index + 1} jobTitle={job.title} openAtFirst={index === 0} />
                ))}
                {(showWeak || strong.length === 0) && weak.map((result, index) => (
                  <MatchCard key={result.candidate.id} result={result} rank={strong.length + index + 1} jobTitle={job.title} />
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
    </>
  );
}
