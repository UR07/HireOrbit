import type { ReactNode } from "react";
import { callLink, gmailLink, whatsappLink, writeOutreach } from "@/lib/accounts/contact-links";
import { getSkill, locateSkill } from "@/lib/matching/skills";
import { inTime, sayDate, sayEarly, sayGap, sayStart } from "@/lib/start-date";
import { describeFor } from "@/lib/work-style";
import { useAction } from "./account-store";
import { GmailMark, LinkedInMark, PhoneMark, WhatsAppMark } from "./marks";
import type { Candidate, ContactMethod, MatchResult, SkillMatch } from "@/lib/matching/types";

type OpenContact = (candidateId: string) => Promise<Candidate["contact"]>;
type Props = {
  result: MatchResult;
  jobTitle: string;
  today: Date;
  /** The day the job needs someone, counted from today. */
  needed: number;
  openContact?: OpenContact;
  /** The contact details this recruiter already opened. */
  opened?: Candidate["contact"];
  /** They answered this job themselves. */
  interested?: boolean;
};

/** A line from the profile, with every skill it proves marked. */
function Proof({ line, ids }: { line: string; ids: string[] }) {
  const spans = ids.flatMap((id) => locateSkill(id, line) ? [locateSkill(id, line)!] : []).sort((a, b) => a[0] - b[0]);
  const pieces: ReactNode[] = [];
  let at = 0;
  for (const [start, end] of spans) {
    if (start < at) continue;
    pieces.push(line.slice(at, start), <mark key={start}>{line.slice(start, end)}</mark>);
    at = end;
  }
  return <q>{pieces}{line.slice(at)}</q>;
}

/** The profile lines that prove the most needed skills, best first. */
function proofLines(skills: SkillMatch[]) {
  const lines = new Map<string, string[]>();
  for (const { id, status, evidence } of skills) {
    if (status === "shown" && evidence) lines.set(evidence, [...(lines.get(evidence) ?? []), id]);
  }
  return [...lines].map(([line, ids]) => ({ line, ids })).sort((a, b) => b.ids.length - a.ids.length);
}

const METHOD_LABELS: Record<ContactMethod, ReactNode> = {
  linkedin: <><LinkedInMark color="currentColor" /> LinkedIn</>,
  email: <><GmailMark /> Gmail</>,
  phone: <><PhoneMark /> Call</>,
  whatsapp: <><WhatsAppMark /> WhatsApp</>,
};

/** Call, LinkedIn and Gmail. WhatsApp appears only when it is the one way to use the number. */
const METHODS: ContactMethod[] = ["phone", "linkedin", "email", "whatsapp"];

type ContactProps = Pick<Props, "jobTitle" | "openContact" | "opened"> & { candidate: Candidate; proven: string[] };

function Contact({ candidate, jobTitle, proven, openContact, opened }: ContactProps) {
  const { busy, problem, run } = useAction();
  const contact = opened ?? candidate.contact;
  const { linkedin, email, phone, whatsapp } = contact;
  const outreachTo = (address = "") => writeOutreach(address, candidate.name, jobTitle, proven);
  const outreach = outreachTo(email);

  function linkFor(method: ContactMethod, details: Candidate["contact"]): string | undefined {
    const value = details[method];
    if (!value) return undefined;
    if (method === "linkedin") return value;
    if (method === "email") return gmailLink(outreachTo(value));
    if (method === "phone") return callLink(value);
    return whatsappLink(value, outreach.body);
  }

  /** Loads the details and carries on to the chosen app, so it still takes one click. */
  function openWith(method: ContactMethod) {
    // A browser only allows a new tab while the click is being handled.
    const tab = method === "phone" ? null : window.open("", "_blank");
    if (tab) tab.opener = null;
    void run(async () => {
      try {
        const details = await openContact!(candidate.id);
        const link = linkFor(method, details);
        if (tab && link) tab.location.replace(link);
        else tab?.close();
        if (method === "phone" && link) window.location.href = link;
      } catch (error) {
        tab?.close();
        throw error;
      }
    });
  }

  if (!opened && candidate.shares?.length && openContact) {
    const methods = METHODS.filter((method) => candidate.shares!.includes(method) && (method !== "whatsapp" || !candidate.shares!.includes("phone")));
    return (
      <div className="contact">
        {methods.map((method) => <button key={method} type="button" disabled={busy} onClick={() => openWith(method)}>{METHOD_LABELS[method]}</button>)}
        <span>{candidate.name.split(" ")[0]} will see that your company opened these details</span>
        {problem && <p className="field-problem" role="alert">{problem}</p>}
      </div>
    );
  }
  if (!linkedin && !email && !phone && !whatsapp) return <p className="contact"><span>No contact details in this resume</span></p>;

  return (
    <div className="contact">
      {phone && <a href={callLink(phone)}>{METHOD_LABELS.phone} {phone}</a>}
      {linkedin && <a href={linkedin} target="_blank" rel="noreferrer">{METHOD_LABELS.linkedin}</a>}
      {email && <a href={gmailLink(outreach)} target="_blank" rel="noreferrer">{METHOD_LABELS.email}</a>}
      {whatsapp && !phone && <a href={whatsappLink(whatsapp, outreach.body)} target="_blank" rel="noreferrer">{METHOD_LABELS.whatsapp}</a>}
    </div>
  );
}

const STATUS: Record<SkillMatch["status"], string> = { shown: "Yes", listed: "Listed", related: "Similar work", missing: "Not shown" };

const mustsOf = ({ skills }: MatchResult) => skills.filter(({ need }) => need === "must");

/** The few words under a name in the list. */
export function shortFit(result: MatchResult): string {
  const must = mustsOf(result);
  if (must.length === 0) return `${result.score} of 100`;
  return `${must.filter(({ status }) => status === "shown" || status === "listed").length} of ${must.length} ${must.length === 1 ? "need" : "needs"}`;
}

/** Everything about one person: when they can start, what is met, how to reach them, and why this score. */
export function MatchDetails({ result, jobTitle, today, needed, openContact, opened, interested }: Props) {
  const { candidate, parts, score, skills, similarLine } = result;
  const { noticeDays: notice, lastDay } = candidate;
  const fits = inTime(candidate, needed);
  const early = sayEarly(today, candidate);
  const name = (id: string) => getSkill(id).name;
  const firstName = candidate.name.split(" ")[0];
  const must = mustsOf(result);
  const extra = skills.filter(({ need, status }) => need === "nice" && status !== "missing");
  const [best, ...more] = proofLines(skills);
  const latest = candidate.roles[0];
  const facts = [
    candidate.yearsExperience >= 1 ? `${candidate.yearsExperience} ${candidate.yearsExperience === 1 ? "year" : "years"}` : "Fresher",
    candidate.location,
    candidate.expectedSalaryLpa !== undefined && `Expects ${candidate.expectedSalaryLpa} LPA`,
  ].filter(Boolean);
  const from = candidate.source === "sample" ? "Sample person" : candidate.source === "upload" ? candidate.fileName : undefined;
  const feels = candidate.aura && describeFor(candidate.aura);
  const proven = skills.filter(({ status }) => status === "shown").slice(0, 2).map(({ id }) => name(id));

  return (
    <article className="person" aria-label={candidate.name}>
      <div className="when" data-fits={fits}>
        {notice === undefined ? (
          <><p>Can start</p><p className="when-date">Not said</p><p>Ask {firstName} before you plan a date</p></>
        ) : (
          <>
            <p>Can start</p><p className="when-date">{sayStart(today, notice)}</p><p>{sayGap(notice, needed)}</p>
            {early && <p className="when-early">Or {early}.{fits === "maybe" && " That is in time."}</p>}
            {lastDay && notice > 0 && <p className="when-early">Already resigned. Last working day {sayDate(today, lastDay)}.</p>}
          </>
        )}
      </div>
      <div className="person-body">
        <div>
          <h2>{candidate.name}</h2>
          <p className="quiet">{[latest?.title ?? candidate.courses[0]?.name, latest?.company].filter(Boolean).join(", ")}</p>
          <p className="quiet">{facts.join(" · ")}</p>
          {from && <p className="quiet">{from}</p>}
          {interested && <p className="tag">Interested in this job</p>}
        </div>
        {best && <p className="proof"><Proof {...best} /></p>}
        {!best && similarLine && <p className="proof">Similar work: <q>{similarLine}</q></p>}
        {must.length > 0 && (
          <ul className="needs" aria-label="What the job needs">
            {must.map(({ id, status }) => <li key={id} data-met={status === "shown" || status === "listed"}><span>{name(id)}</span><span>{STATUS[status]}</span></li>)}
          </ul>
        )}
        {extra.length > 0 && <p>Also has {extra.slice(0, 4).map(({ id }) => name(id)).join(", ")}{extra.length > 4 && ` and ${extra.length - 4} more`}.</p>}
        {feels && <p>{feels}</p>}

        <Contact candidate={candidate} jobTitle={jobTitle} proven={proven} openContact={openContact} opened={opened} />

        <details>
          <summary>Why this score, {score} of 100</summary>
          <ul className="parts">
            {parts.map(({ key, label, weight, value, note, unknown }) => (
              <li key={key}>
                <strong>{label}</strong><span>{Math.round(weight * value)} of {weight}</span>
                <i aria-hidden="true"><b style={{ width: `${value * 100}%` }} /></i>
                <p>{note}{unknown && ". Half credit where unknown."}</p>
              </li>
            ))}
          </ul>
          {more.length > 0 && <ul className="proofs" aria-label="More from the profile">{more.slice(0, 3).map((proof) => <li key={proof.line}><Proof {...proof} /></li>)}</ul>}
        </details>
      </div>
    </article>
  );
}
