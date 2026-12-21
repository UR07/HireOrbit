import { useState } from "react";
import { callLink, gmailLink, mailLink, whatsappLink, writeOutreach } from "@/lib/accounts/contact-links";
import { getSkill, locateSkill } from "@/lib/matching/skills";
import type { Candidate, MatchResult, SkillMatch } from "@/lib/matching/types";

type Props = { result: MatchResult; rank: number; jobTitle: string; canContact: boolean; openAtFirst?: boolean };

function Evidence({ match }: { match: SkillMatch }) {
  if (!match.evidence) return null;
  const span = locateSkill(match.relatedTo ?? match.id, match.evidence);
  if (!span) return <q>{match.evidence}</q>;
  return (
    <q>
      {match.evidence.slice(0, span[0])}
      <mark>{match.evidence.slice(...span)}</mark>
      {match.evidence.slice(span[1])}
    </q>
  );
}

const STATUS: Record<SkillMatch["status"], string> = {
  shown: "Shown in work",
  listed: "Listed only",
  related: "Related skill",
  missing: "Not found",
};

function Contact({ candidate, jobTitle, proven, canContact }: { candidate: Candidate; jobTitle: string; proven: string[]; canContact: boolean }) {
  const [copied, setCopied] = useState(false);
  const { linkedin, email, phone, whatsapp } = candidate.contact;
  if (!linkedin && !email && !phone && !whatsapp) return <p className="contact"><span>No contact details in this resume</span></p>;
  // Recruiters already hold the resumes they added, so only other people are locked.
  if (!canContact && candidate.source !== "upload") return <p className="contact"><span>Contact details open once your company is approved</span></p>;

  const outreach = writeOutreach(email ?? "", candidate.name, jobTitle, proven);
  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(outreach.body);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="contact">
      {linkedin && <a href={linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}
      {email && <a href={gmailLink(outreach)} target="_blank" rel="noreferrer">Gmail</a>}
      {phone && <a href={callLink(phone)}>Call {phone}</a>}
      {whatsapp && <a href={whatsappLink(whatsapp, outreach.body)} target="_blank" rel="noreferrer">WhatsApp</a>}
      {email && <a className="minor" href={mailLink(outreach)}>Other email app</a>}
      {linkedin && <button type="button" className="text-button minor" onClick={copyMessage}>{copied ? "Message copied" : "Copy a message for LinkedIn"}</button>}
      {candidate.source === "sample" && <span>Invented details</span>}
    </div>
  );
}

export function MatchCard({ result, rank, jobTitle, canContact, openAtFirst = false }: Props) {
  const { candidate, parts, score, skills } = result;
  const name = (id: string) => getSkill(id).name;
  const found = skills.filter(({ status }) => status === "shown" || status === "listed");
  const missing = skills.filter(({ status, need }) => status === "missing" && need === "must");
  const latest = candidate.roles[0];
  const facts = [
    candidate.yearsExperience >= 1 ? `${candidate.yearsExperience} years` : "Fresher",
    candidate.location,
    candidate.source === "signup" ? "Joined HireOrbit" : undefined,
    candidate.source === "upload" ? candidate.fileName : undefined,
  ].filter(Boolean);
  const proven = skills.filter(({ status }) => status === "shown").slice(0, 2).map(({ id }) => name(id));

  return (
    <li className="match">
      <div className="match-head">
        <span className="rank" aria-label={`Rank ${rank}`}>{rank}</span>
        <div className="who">
          <h3>{candidate.name}</h3>
          <p>{[latest?.title ?? candidate.courses[0]?.name, latest?.company].filter(Boolean).join(", ")}</p>
          <p className="facts">{facts.join(" · ")}</p>
        </div>
        <p className="score"><strong>{score}</strong> of 100</p>
      </div>

      <div className="bar" aria-hidden="true">
        {parts.map(({ key, weight, value }) => (
          <span key={key} style={{ flexGrow: weight }}><i style={{ width: `${value * 100}%` }} /></span>
        ))}
      </div>

      <p className="fit">
        {found.length > 0 && <>Has {found.slice(0, 5).map(({ id }) => name(id)).join(", ")}{found.length > 5 && ` and ${found.length - 5} more`}. </>}
        {missing.length > 0 && <span className="gap">No sign of {missing.slice(0, 4).map(({ id }) => name(id)).join(", ")}{missing.length > 4 && ` and ${missing.length - 4} more`}.</span>}
      </p>

      <Contact candidate={candidate} jobTitle={jobTitle} proven={proven} canContact={canContact} />

      <details open={openAtFirst}>
        <summary>Why this score</summary>
        <table className="parts">
          <tbody>
            {parts.map(({ key, label, weight, value, note, unknown }) => (
              <tr key={key}>
                <th scope="row">{label}</th>
                <td className="points">{Math.round(weight * value)} of {weight}</td>
                <td>{note}{unknown && <em> Half credit where unknown.</em>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {skills.length > 0 && (
          <ul className="evidence">
            {skills.map((match) => (
              <li key={match.id} data-status={match.status}>
                <span className="evidence-name">{name(match.id)}{match.need === "nice" && <small> nice to have</small>}</span>
                <span className="evidence-status">{STATUS[match.status]}</span>
                <Evidence match={match} />
              </li>
            ))}
          </ul>
        )}
      </details>
    </li>
  );
}
