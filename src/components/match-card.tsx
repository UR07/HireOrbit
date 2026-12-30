import { useState, type ReactNode } from "react";
import { callLink, gmailLink, whatsappLink, writeOutreach } from "@/lib/accounts/contact-links";
import { describeFor } from "@/lib/aura";
import { getSkill, locateSkill } from "@/lib/matching/skills";
import { useAction } from "./account-store";
import { Overlap } from "./light";
import { GmailMark, LinkedInMark, PhoneMark, WhatsAppMark } from "./marks";
import type { Candidate, ContactMethod, MatchResult, SkillMatch } from "@/lib/matching/types";

type OpenContact = (candidateId: string) => Promise<Candidate["contact"]>;
type Props = { result: MatchResult; rank: number; jobTitle: string; openContact?: OpenContact; /** They answered this job themselves. */ interested?: boolean };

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

/** LinkedIn, Gmail and Call. WhatsApp appears only when it is the one way to use the number. */
const METHODS: ContactMethod[] = ["linkedin", "email", "phone", "whatsapp"];

type ContactProps = { candidate: Candidate; jobTitle: string; proven: string[]; openContact?: OpenContact };

function Contact({ candidate, jobTitle, proven, openContact }: ContactProps) {
  const [opened, setOpened] = useState<Candidate["contact"]>();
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
        setOpened(details);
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
      {linkedin && <a href={linkedin} target="_blank" rel="noreferrer">{METHOD_LABELS.linkedin}</a>}
      {email && <a href={gmailLink(outreach)} target="_blank" rel="noreferrer">{METHOD_LABELS.email}</a>}
      {phone && <a href={callLink(phone)}>{METHOD_LABELS.phone} {phone}</a>}
      {whatsapp && !phone && <a href={whatsappLink(whatsapp, outreach.body)} target="_blank" rel="noreferrer">{METHOD_LABELS.whatsapp}</a>}
    </div>
  );
}

const SHOWN_SKILLS = 6;

export function MatchCard({ result, rank, jobTitle, openContact, interested }: Props) {
  const { candidate, parts, score, skills, similarLine } = result;
  const name = (id: string) => getSkill(id).name;
  const has = skills.filter(({ status }) => status === "shown" || status === "listed");
  const must = skills.filter(({ need }) => need === "must");
  const missing = must.filter(({ status }) => status === "missing");
  const close = must.filter(({ status }) => status === "related");
  const [best, ...more] = proofLines(skills);
  const latest = candidate.roles[0];
  const facts = [
    candidate.yearsExperience >= 1 ? `${candidate.yearsExperience} ${candidate.yearsExperience === 1 ? "year" : "years"}` : "Fresher",
    candidate.location,
    candidate.expectedSalaryLpa !== undefined && `${candidate.expectedSalaryLpa} LPA`,
    candidate.noticeDays !== undefined && (candidate.noticeDays === 0 ? "Can join now" : `${candidate.noticeDays} days notice`),
    candidate.source === "sample" && "Sample person",
    candidate.source === "upload" && candidate.fileName,
  ].filter(Boolean);
  const feels = candidate.aura && describeFor(candidate.aura);
  const proven = skills.filter(({ status }) => status === "shown").slice(0, 2).map(({ id }) => name(id));

  return (
    <li className="match">
      <div className="match-head">
        <div className="who">
          <h3><span className="rank" aria-label={`Rank ${rank}`}>{rank}</span> {candidate.name}</h3>
          <p>{[latest?.title ?? candidate.courses[0]?.name, latest?.company].filter(Boolean).join(", ")}</p>
          {interested && <p className="interested">Interested in this job</p>}
          <p className="facts">{facts.join(" · ")}</p>
        </div>
        <p className="score"><Overlap score={score} light={candidate.aura?.light} /><span><strong>{score}</strong> of 100</span></p>
      </div>

      {must.length > 0 && <p className="fit">Has <strong>{must.length - missing.length - close.length} of {must.length}</strong> must have skills{close.length > 0 && `, and similar experience for ${close.length} more`}</p>}
      <ul className="skills">
        {has.slice(0, SHOWN_SKILLS).map(({ id }) => <li key={id}>{name(id)}</li>)}
        {has.length > SHOWN_SKILLS && <li className="more">{has.length - SHOWN_SKILLS} more</li>}
      </ul>
      {missing.length > 0 && <p className="lacks">Not named in the profile: {missing.slice(0, 3).map(({ id }) => name(id)).join(", ")}{missing.length > 3 && ` and ${missing.length - 3} more`}</p>}
      {feels && <p className="feels">{feels}</p>}
      {best && <p className="proof"><Proof {...best} /></p>}
      {!best && similarLine && <p className="proof">Similar work: <q>{similarLine}</q></p>}

      <Contact candidate={candidate} jobTitle={jobTitle} proven={proven} openContact={openContact} />

      <details>
        <summary>Why this score</summary>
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
    </li>
  );
}
