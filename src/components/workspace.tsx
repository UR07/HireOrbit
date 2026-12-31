"use client";

import Link from "next/link";
import { Fragment, useMemo, useRef, useState } from "react";
import { SAMPLE_CANDIDATES } from "@/data/sample-candidates";
import { SAMPLE_JOBS } from "@/data/sample-jobs";
import { useMeaning, type MeaningState } from "@/lib/ai/use-meaning";
import { findFeeRequest } from "@/lib/accounts/recruiter-checks";
import { findTitle, parseJob, readJoinBy, withJoinBy } from "@/lib/matching/parse-job";
import { rankCandidates } from "@/lib/matching/rank";
import type { Candidate, ContactMethod, JobRequirements, MatchResult, Track } from "@/lib/matching/types";
import type { RoleSuggestion } from "@/lib/roles";
import { daysUntil, inTime, isoAfter, keepHireBy, savedHireBy, sayDate, sayDay, sayFull, sayHowMany, soonest, spanFor, USUAL_WAIT } from "@/lib/start-date";
import { parseResume } from "@/lib/resume/parse-resume";
import { readResumeFile, ResumeFileError } from "@/lib/resume/read-file";
import { useAction, type JobPost } from "./account-store";
import { SparkMark } from "./marks";
import { HireBy } from "./hire-by";
import { MatchDetails, shortFit } from "./match-details";
import { RoleField } from "./role-field";
import { Requirements } from "./requirements";
import { StartBar, TimelineScale } from "./timeline";
import { useToday, useWide, WIDE } from "./use-browser";

const WEAK_SCORE = 40;
const FIRST_SHOWN = 8;
const LONGEST_JOB = 20000;
const firstJob = { title: findTitle(SAMPLE_JOBS[0].text)!, text: SAMPLE_JOBS[0].text };

/** True while the box still holds at least half of the lines the app put there. */
function mostlyOurs(text: string, filled: string) {
  const lines = filled.split("\n").filter((line) => line.trim());
  return lines.filter((line) => text.includes(line)).length * 2 >= lines.length;
}

/** The first use downloads the model, so it waits for a click on phones and when the browser is set to save data. */
const startWithAi = () =>
  window.matchMedia(WIDE).matches && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData;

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
  /** Keep the dates picked here for the next visit. The demo saves nothing. */
  keepDates?: boolean;
  onOpenContact?: (candidateId: string, jobId: string) => Promise<Partial<Record<ContactMethod, string>>>;
};

export function Workspace({ jobs, people: joined, onPost, onClose, live = false, keepDates = false, onOpenContact }: Props) {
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
  /** The job form is open until there is a posted job to look at. */
  const [editing, setEditing] = useState(jobs.length === 0);
  /** The person whose details are open. */
  const [chosen, setChosen] = useState<string>();
  const kept = (id: string | undefined) => (keepDates && id ? savedHireBy(id) : undefined);
  /** The day this recruiter picked. Undefined while it follows what the job says. */
  const [picked, setPicked] = useState(() => kept(jobs[0]?.id));
  /** The timeline is long enough for this day, so it does not shrink under a finger on the slider. */
  const [reach, setReach] = useState(picked);
  const [onlyInTime, setOnlyInTime] = useState(false);
  const [opened, setOpened] = useState<Record<string, Candidate["contact"]>>({});
  const [useAi, setUseAi] = useState(startWithAi);
  const { busy, problem: jobProblem, run } = useAction();
  const nextId = useRef(1);
  const peopleSection = useRef<HTMLElement>(null);
  const today = useToday() ?? new Date();
  const wide = useWide();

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

  /** Days until a date. Undefined when there is none, or when it has passed. */
  const ahead = (day: string | undefined) => { const days = daysUntil(today, day); return days !== undefined && days >= 0 ? days : undefined; };
  const jobDay = ahead(job.joinBy);
  const needed = ahead(picked) ?? jobDay ?? job.maxNoticeDays ?? USUAL_WAIT;
  const neededBy = sayDay(today, needed);
  const span = spanFor(Math.max(job.maxNoticeDays ?? 0, jobDay ?? 0, ahead(reach) ?? 0));

  const everyone = shortlist[track];
  const canJoin = ({ candidate }: MatchResult) => Boolean(inTime(candidate, needed));
  const listed = (all: MatchResult[]) => (onlyInTime ? all.filter(canJoin) : all);
  const results = listed(everyone);
  const silent = everyone.filter(({ candidate }) => candidate.noticeDays === undefined).length;
  const tooLate = everyone.filter((result) => !canJoin(result)).length - silent;
  /** The first day on which someone here could start, for when nobody can by the picked one. */
  const firstDay = Math.min(...everyone.map(({ candidate }) => soonest(candidate) ?? candidate.noticeDays ?? Infinity));
  const strong = results.filter(({ score }) => score >= WEAK_SCORE).length;
  const shown = showAll ? results : results.slice(0, FIRST_SHOWN);
  const hidden = results.length - FIRST_SHOWN;

  // Beside the list there is always someone to look at. On a phone the details open under a name that was tapped.
  const current = results.find(({ candidate }) => candidate.id === chosen) ?? (wide ? results[0] : undefined);

  const contactJob = posted ?? jobs[0];
  const openContact = onOpenContact && contactJob && (async (candidateId: string) => {
    const details = await onOpenContact(candidateId, contactJob.id);
    setOpened((all) => ({ ...all, [candidateId]: details }));
    return details;
  });

  /** A picked date goes into the job, so candidates read it too. A date that was just written in the text wins. */
  const written = editing ? readJoinBy(text) : undefined;
  const dayToAdd = picked && ahead(picked) !== undefined && picked !== written && (!written || written === job.joinBy) && text.length <= LONGEST_JOB - 100 ? picked : undefined;

  function postJob() {
    const found = findFeeRequest(`${title}\n${text}`);
    setFeeRequest(found);
    if (found) return;
    void run(async () => {
      const name = (title.trim() || "Untitled job").slice(0, 200);
      const body = dayToAdd ? withJoinBy(text, dayToAdd) : text;
      await onPost(name, body);
      setUnused(undefined);
      readJob(name, body);
      setEditing(false);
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
    setChosen(undefined);
    setPicked(undefined);
    setReach(undefined);
  }

  function pickDay(day: string, stretch: boolean) {
    setPicked(day);
    if (stretch) setReach(day);
    if (keepDates && postedId) keepHireBy(jobs.map(({ id }) => id), postedId, day);
  }

  /** Who else reads the picked day, and where. */
  function dateNote(): string | undefined {
    if (!picked && job.joinBy && jobDay === undefined) return `The joining date in this job, ${sayFull(job.joinBy)}, has passed. Pick a new one.`;
    if (!picked || picked === job.joinBy) return jobDay === undefined ? undefined : "This date is in the job, so candidates read it too.";
    if (!posted) return "Candidates read this date once you post the job.";
    return jobDay === undefined ? "Only you see this date. It is not in the posted job." : `Only you see this date. The posted job says ${sayDate(today, job.joinBy!)}.`;
  }

  function openPosted(post: JobPost) {
    setUnused(undefined);
    setFilled(post.text);
    readJob(post.title, post.text);
    setPicked(kept(post.id));
    setReach(kept(post.id));
    setEditing(false);
    showPeople();
  }

  function choose(id: string) {
    setChosen(!wide && id === chosen ? undefined : id);
    if (wide) setEditing(false);
  }

  /** On a phone the results sit below the job, so bring them into view. */
  function showPeople() {
    if (!wide) peopleSection.current?.scrollIntoView();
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

  const jobForm = (
    <section className="job" id="job-form" aria-label="The job">
      <div className="job-head">
        <h2>The job</h2>
        <button type="button" className="text-button" onClick={() => setEditing(false)}>Close</button>
      </div>
      <RoleField title={title} onChoose={chooseRole} />
      {unused && <p className="replaced" role="status">{unused.note} <button type="button" className="text-button" onClick={() => { setFilled(unused.text); readJob(title, unused.text); setUnused(undefined); }}>{unused.action}</button></p>}
      <label className="field-label" htmlFor="job-text">Job description</label>
      <textarea id="job-text" value={text} onChange={(event) => editText(event.target.value)} rows={11} maxLength={LONGEST_JOB} placeholder="Paste the job description here" aria-describedby="job-hint" />
      <p id="job-hint" className="hint">Paste your own, or edit this one. Add your city and salary for closer matches.</p>
      <div className="job-actions">
        <button type="button" className="primary" onClick={postJob} disabled={busy || !text.trim() || isPosted({ title, text }) !== undefined}>
          Post job
        </button>
      </div>
      {dayToAdd && !isPosted({ title, text }) && <p className="hint">Candidates will read “Joining by {sayFull(dayToAdd)}” in it, from your hire by date.</p>}
      <p className="hint">A posted job gets a public page once your company is approved, for up to 60 days. Phone numbers and emails in it are hidden.</p>
      {jobProblem && <p className="field-problem" role="alert">{jobProblem}</p>}
      {feeRequest && (
        <p className="field-problem" role="alert">This post mentions “{feeRequest}”. Jobs that ask candidates for money cannot be posted. Remove it, or say clearly that you never ask for one.</p>
      )}
      <Requirements job={job} onChange={setJob} />
    </section>
  );

  const personDetails = current && (
    <MatchDetails key={current.candidate.id} result={current} jobTitle={job.title} today={today} needed={needed} openContact={openContact} opened={opened[current.candidate.id]} interested={interested.includes(current.candidate)} />
  );

  return (
    <main className="desk">
      <div className="desk-main">
        <div className="posted">
          {jobs.length > 0 && (
            <ul aria-label="Your posted jobs">
              {jobs.map((post) => (
                <li key={post.id} data-current={post === posted}>
                  <button type="button" aria-current={post === posted} onClick={() => openPosted(post)}>{post.title}</button>
                  <button type="button" className="remove" aria-label={`Close ${post.title}`} disabled={busy} onClick={() => run(() => onClose(post.id))}>×</button>
                </li>
              ))}
            </ul>
          )}
          {!editing && <button type="button" className="secondary" aria-expanded={false} aria-controls="job-form" onClick={() => setEditing(true)}>{jobs.length > 0 ? "Change or add a job" : "Change the job"}</button>}
          {!editing && jobProblem && <p className="field-problem" role="alert">{jobProblem}</p>}
        </div>

        {!wide && editing && jobForm}

        <section className="people" ref={peopleSection} aria-label="Matching people">
          <div className="people-head">
            <div>
              <h1>{job.title || "Untitled job"}{job.location && !job.remote && `, ${job.location}`}</h1>
              {everyone.length > 0 && <p className="lead" role="status">{sayHowMany(everyone.slice(0, FIRST_SHOWN).map(({ candidate }) => candidate), needed, neededBy)}</p>}
              <p className="hint">
                {posted ? "Posted" : "Not posted yet"}, {people.length} {people.length === 1 ? "person" : "people"} compared{interested.length > 0 && `, ${interested.length} interested in this job`}
                {live && posted && <>. <Link href={`/jobs/${posted.id}`} target="_blank">See the public page</Link></>}
              </p>
            </div>
            <HireBy today={today} needed={needed} span={span} note={dateNote()} only={onlyInTime} onOnly={(only) => { setOnlyInTime(only); setShowAll(false); }} onPick={pickDay} />
          </div>

          <div className="pool-actions">
            <button type="button" className="ai-button" aria-pressed={useAi && meaning.status !== "failed"} disabled={meaning.status === "failed"} onClick={() => setUseAi(!useAi)}>
              <SparkMark /> AI match <span className="ai-state" aria-hidden="true">{aiState(meaning)}</span>
            </button>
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
            <label className="check">
              <input type="checkbox" checked={includeSamples && !onlyThem} disabled={onlyThem} onChange={(event) => setIncludeSamples(event.target.checked)} />
              Include sample people
            </label>
            {interested.length > 0 && (
              <label className="check">
                <input type="checkbox" checked={onlyThem} onChange={(event) => setOnlyInterested(event.target.checked)} />
                Only interested people
              </label>
            )}
          </div>
          <p className="hint" role="status">{aiNote(meaning)}</p>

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
              <button key={option} type="button" aria-pressed={track === option} disabled={shortlist[option].length === 0} onClick={() => { setChosenTrack(option); setShowAll(false); setChosen(undefined); }}>
                {option === "experienced" ? "Experienced" : "Freshers"} <span>{listed(shortlist[option]).length}</span>
              </button>
            ))}
          </div>

          {everyone.length > 0 && results.length === 0 ? (
            <div className="empty">
              <h2>Nobody here can join by {neededBy}</h2>
              <p>{firstDay === Infinity ? "None of them have said when they can start." : `The first of them could start ${firstDay === 0 ? "today" : `on ${sayDay(today, firstDay)}`}.`}</p>
              <p className="form-actions spaced">
                {firstDay !== Infinity && <button type="button" className="secondary" onClick={() => pickDay(isoAfter(today, firstDay), true)}>Use {sayDay(today, firstDay)}</button>}
                <button type="button" className="text-button" onClick={() => setOnlyInTime(false)}>Show everyone</button>
              </p>
            </div>
          ) : results.length === 0 ? (
            <div className="empty">
              <h2>{people.length ? "Nobody fits these requirements" : "No people to compare yet"}</h2>
              <p>{people.length ? "Loosen a limit or change an essential skill to see more people." : "Add resumes, or include the sample people."}</p>
            </div>
          ) : (
            <>
              {strong === 0 && <p className="notice">No strong matches. The closest people are below.</p>}
              <div className="timeline">
                <TimelineScale today={today} span={span} />
                <ol className="matches">
                  {shown.map((result, index) => {
                    const { candidate } = result;
                    const open = result === current;
                    return (
                      <Fragment key={candidate.id}>
                        {index > 0 && index === strong && <li className="weaker">Weaker matches</li>}
                        <li className="match">
                          <button type="button" className="row" data-fits={inTime(candidate, needed)} aria-pressed={wide ? open : undefined} aria-expanded={wide ? undefined : open} onClick={() => choose(candidate.id)}>
                            <span className="row-name"><strong>{candidate.name}</strong> <span>{shortFit(result)}</span>{interested.includes(candidate) && <> <span className="tag">Interested</span></>}</span>
                            <StartBar today={today} person={candidate} needed={needed} span={span} />
                          </button>
                          {!wide && open && personDetails}
                        </li>
                      </Fragment>
                    );
                  })}
                </ol>
              </div>
              <p className="rest">
                {hidden > 0 && (
                  <button type="button" className="secondary" onClick={() => setShowAll(!showAll)}>
                    {showAll ? `Show only the first ${FIRST_SHOWN}` : `Show the other ${hidden} ${hidden === 1 ? "person" : "people"}`}
                  </button>
                )}
                <span>
                  {onlyInTime && tooLate + silent > 0 && `Left out: ${[tooLate > 0 && `${tooLate} who ${tooLate === 1 ? "starts" : "start"} later`, silent > 0 && `${silent} who did not say`].filter(Boolean).join(" and ")}. `}
                  In order of fit, closest first. The date does not change the order.
                </span>
              </p>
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
      </div>

      {wide && (editing || personDetails) && <aside className="desk-side">{editing ? jobForm : personDetails}</aside>}
    </main>
  );
}
