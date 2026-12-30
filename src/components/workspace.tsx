"use client";

import Link from "next/link";
import { Fragment, useMemo, useRef, useState } from "react";
import { SAMPLE_CANDIDATES } from "@/data/sample-candidates";
import { SAMPLE_JOBS } from "@/data/sample-jobs";
import { useMeaning, type MeaningState } from "@/lib/ai/use-meaning";
import { findFeeRequest } from "@/lib/accounts/recruiter-checks";
import { findTitle, parseJob } from "@/lib/matching/parse-job";
import { rankCandidates } from "@/lib/matching/rank";
import type { Candidate, ContactMethod, JobRequirements, Track } from "@/lib/matching/types";
import type { RoleSuggestion } from "@/lib/roles";
import { parseResume } from "@/lib/resume/parse-resume";
import { readResumeFile, ResumeFileError } from "@/lib/resume/read-file";
import { useAction, type JobPost } from "./account-store";
import { SparkMark } from "./marks";
import { MatchCard } from "./match-card";
import { RoleField } from "./role-field";
import { Requirements } from "./requirements";

const WEAK_SCORE = 40;
const FIRST_SHOWN = 8;
const firstJob = { title: findTitle(SAMPLE_JOBS[0].text)!, text: SAMPLE_JOBS[0].text };

/** True while the box still holds at least half of the lines the app put there. */
function mostlyOurs(text: string, filled: string) {
  const lines = filled.split("\n").filter((line) => line.trim());
  return lines.filter((line) => text.includes(line)).length * 2 >= lines.length;
}

/** The first use downloads the model, so it waits for a click on phones and when the browser is set to save data. */
const startWithAi = () =>
  window.matchMedia("(min-width: 60rem)").matches && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

function aiNote({ status, progress }: MeaningState): string {
  if (status === "ready") return "Ranked with AI, which compares what the work means and not only the words.";
  if (status === "failed") return "AI match could not start on this device, so people are ranked by shared words.";
  if (status === "off") return "Ranked by shared words. Turn on AI match to also find people who use other words. The first time downloads about 40 MB.";
  if (progress === 0) return "Getting AI match ready. The first time takes a little longer.";
  return `AI is reading the profiles, ${Math.floor(progress * 100)}% done. Until then, people are ranked by shared words.`;
}

/** The short word on the button. The note under it says the rest. */
function aiState({ status, progress }: MeaningState): string {
  if (status === "reading") return `${Math.floor(progress * 100)}%`;
  return status === "ready" ? "On" : status === "off" ? "Off" : "Not available";
}

type FileProblem = { fileName: string; message: string };

type Props = {
  jobs: JobPost[];
  /** People who joined HireOrbit. Samples and added resumes are handled here. */
  people: Candidate[];
  onPost: (title: string, text: string) => Promise<void>;
  onClose: (id: string) => Promise<void>;
  /** The jobs have a public page. False in the demo, and until the company is approved. */
  live?: boolean;
  onOpenContact?: (candidateId: string, jobId: string) => Promise<Partial<Record<ContactMethod, string>>>;
};

export function Workspace({ jobs, people: joined, onPost, onClose, live = false, onOpenContact }: Props) {
  const [title, setTitle] = useState((jobs[0] ?? firstJob).title);
  const [text, setText] = useState((jobs[0] ?? firstJob).text);
  /** The job that the matches on the right belong to. */
  const [read, setRead] = useState({ title, text });
  /** The last description the app put in the box, to tell the recruiter's own words from ours. */
  const [filled, setFilled] = useState(text);
  const [job, setJob] = useState<JobRequirements>(() => parseJob(text, title));
  /** The description that was not used when the role changed, and how to get it. */
  const [unused, setUnused] = useState<{ note: string; action: string; text: string }>();
  const [feeRequest, setFeeRequest] = useState<string>();
  const [uploads, setUploads] = useState<Candidate[]>([]);
  const [problems, setProblems] = useState<FileProblem[]>([]);
  const [reading, setReading] = useState(false);
  const [includeSamples, setIncludeSamples] = useState(true);
  const [chosenTrack, setChosenTrack] = useState<Track>("experienced");
  const [onlyInterested, setOnlyInterested] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [useAi, setUseAi] = useState(startWithAi);
  const { busy, problem: jobProblem, run } = useAction();
  const nextId = useRef(1);
  const peopleSection = useRef<HTMLElement>(null);

  const isPosted = (one: { title: string; text: string }) => jobs.find((post) => post.text === one.text && post.title === one.title);
  const posted = isPosted(read);
  const postedId = posted?.id;
  const interested = useMemo(() => joined.filter(({ interestedIn }) => postedId && interestedIn?.includes(postedId)), [joined, postedId]);
  const onlyThem = onlyInterested && interested.length > 0;

  const people = useMemo(() => onlyThem ? interested : [...joined, ...uploads, ...(includeSamples ? SAMPLE_CANDIDATES : [])], [onlyThem, interested, joined, uploads, includeSamples]);
  const meaning = useMeaning(`${job.title}\n${job.description}`, people, useAi);
  const shortlist = useMemo(() => rankCandidates(job, people, meaning.read), [job, people, meaning.read]);

  // Fall back to the list that has people when the chosen one is empty.
  const other: Track = chosenTrack === "experienced" ? "fresher" : "experienced";
  const track = shortlist[chosenTrack].length === 0 && shortlist[other].length > 0 ? other : chosenTrack;
  const results = shortlist[track];
  const strong = results.filter(({ score }) => score >= WEAK_SCORE).length;
  const shown = showAll ? results : results.slice(0, FIRST_SHOWN);
  const hidden = results.length - FIRST_SHOWN;

  const contactJob = posted ?? jobs[0];
  const openContact = onOpenContact && contactJob && ((candidateId: string) => onOpenContact(candidateId, contactJob.id));

  function postJob() {
    const found = findFeeRequest(`${title}\n${text}`);
    setFeeRequest(found);
    if (found) return;
    void run(async () => {
      const name = (title.trim() || "Untitled job").slice(0, 200);
      await onPost(name, text);
      setUnused(undefined);
      readJob(name, text);
      showPeople();
    });
  }

  /** Fills in a description to start from. A description the recruiter wrote stays, and nothing they typed is lost. */
  function chooseRole(role: RoleSuggestion, leaving: boolean) {
    const untouched = !text.trim() || text === filled || jobs.some((post) => post.text === text);
    if (!untouched && !mostlyOurs(text, filled)) {
      setUnused(role.ready ? { note: "Your own description was kept.", action: "Use a ready one", text: role.description } : undefined);
      readJob(role.title, text);
    } else {
      setUnused(untouched ? undefined : { note: "Your text was replaced.", action: "Put it back", text });
      setFilled(role.description);
      readJob(role.title, role.description);
    }
    if (!leaving) showPeople();
  }

  /** A pasted description often names its own job, so the role follows it. */
  function editText(value: string) {
    const found = findTitle(value);
    if (found && found !== findTitle(text)) setTitle(found);
    setText(value);
  }

  function readJob(newTitle: string, value: string) {
    setFeeRequest(undefined);
    setTitle(newTitle);
    setText(value);
    setRead({ title: newTitle, text: value });
    setJob(parseJob(value, newTitle));
    setShowAll(false);
  }

  /** On a phone the results sit below the job, so bring them into view. */
  function showPeople() {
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
        <RoleField title={title} onChoose={chooseRole} />
        {unused && <p className="replaced" role="status">{unused.note} <button type="button" className="text-button" onClick={() => { setFilled(unused.text); readJob(title, unused.text); setUnused(undefined); }}>{unused.action}</button></p>}
        <label className="field-label" htmlFor="job-text">Job description</label>
        <textarea id="job-text" value={text} onChange={(event) => editText(event.target.value)} rows={11} maxLength={20000} placeholder="Paste the job description here" aria-describedby="job-hint" />
        <p id="job-hint" className="hint">Paste your own, or edit this one. Add your city and salary for closer matches.</p>
        <div className="job-actions">
          <button type="button" className="primary" onClick={postJob} disabled={busy || !text.trim() || isPosted({ title, text }) !== undefined}>
            Post job
          </button>
        </div>
        <p className="hint">A posted job gets a public page once your company is approved, for up to 60 days. Phone numbers and emails in it are hidden.</p>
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
                  <button type="button" className="text-button" aria-current={post === posted} onClick={() => { setUnused(undefined); setFilled(post.text); readJob(post.title, post.text); showPeople(); }}>{post.title}</button>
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
            <p>{posted ? "Posted" : "Not posted yet"}, {people.length} {people.length === 1 ? "person" : "people"} compared{interested.length > 0 && `, ${interested.length} interested in this job`}</p>
            {live && posted && <p><Link href={`/jobs/${posted.id}`} target="_blank">See the public page</Link></p>}
          </div>
          <div className="pool-actions">
            <button type="button" className="ai-button" aria-pressed={useAi && meaning.status !== "failed"} disabled={meaning.status === "failed"} onClick={() => setUseAi(!useAi)}>
              <SparkMark /> AI match <span className="ai-state" aria-hidden="true">{aiState(meaning)}</span>
            </button>
            {interested.length > 0 && (
              <label className="check">
                <input type="checkbox" checked={onlyThem} onChange={(event) => setOnlyInterested(event.target.checked)} />
                Only interested people
              </label>
            )}
            <label className="check">
              <input type="checkbox" checked={includeSamples && !onlyThem} disabled={onlyThem} onChange={(event) => setIncludeSamples(event.target.checked)} />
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

        <p className="ai-note" role="status">{aiNote(meaning)}</p>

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
            <button key={option} type="button" aria-pressed={track === option} disabled={shortlist[option].length === 0} onClick={() => { setChosenTrack(option); setShowAll(false); }}>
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
            {strong === 0 && <p className="notice">No strong matches. The closest people are below.</p>}
            <ol className="matches">
              {shown.map((result, index) => (
                <Fragment key={result.candidate.id}>
                  {index > 0 && index === strong && <li className="weaker">Weaker matches</li>}
                  <MatchCard result={result} rank={index + 1} jobTitle={job.title} openContact={openContact} interested={interested.includes(result.candidate)} />
                </Fragment>
              ))}
            </ol>
            {hidden > 0 && (
              <button type="button" className="secondary rest" onClick={() => setShowAll(!showAll)}>
                {showAll ? `Show only the first ${FIRST_SHOWN}` : `Show the rest of the matches (${hidden})`}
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
