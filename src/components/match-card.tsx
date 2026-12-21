import { useState } from "react";
import { callLink, gmailLink, mailLink, whatsappLink, writeOutreach } from "@/lib/accounts/contact-links";
import { getSkill, locateSkill } from "@/lib/matching/skills";
import { useAction } from "./account-store";
import type { Candidate, ContactMethod, MatchResult, SkillMatch } from "@/lib/matching/types";

type OpenContact = (candidateId: string) => Promise<Candidate["contact"]>;
type Props = { result: MatchResult; rank: number; jobTitle: string; openContact?: OpenContact; openAtFirst?: boolean };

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

const METHOD_LABELS: Record<ContactMethod, string> = { linkedin: "LinkedIn", email: "Gmail", phone: "Call", whatsapp: "WhatsApp" };

type ContactProps = { candidate: Candidate; jobTitle: string; proven: string[]; openContact?: OpenContact };

function Contact({ candidate, jobTitle, proven, openContact }: ContactProps) {
  const [opened, setOpened] = useState<Candidate["contact"]>();
  const [copied, setCopied] = useState(false);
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
    return (
      <div className="contact">
        {candidate.shares.map((method) => <button key={method} type="button" disabled={busy} onClick={() => openWith(method)}>{METHOD_LABELS[method]}</button>)}
        <span>{candidate.name.split(" ")[0]} will see that your company opened these details</span>
        {problem && <p className="field-problem" role="alert">{problem}</p>}
      </div>
    );
  }
  if (!linkedin && !email && !phone && !whatsapp) return <p className="contact"><span>No contact details in this resume</span></p>;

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
    </div>
  );
}

export function MatchCard({ result, rank, jobTitle, openContact, openAtFirst = false }: Props) {
  const { candidate, parts, score, skills } = result;
  const name = (id: string) => getSkill(id).name;
  const found = skills.filter(({ status }) => status === "shown" || status === "listed");
  const missing = skills.filter(({ status, need }) => status === "missing" && need === "must");
  const latest = candidate.roles[0];
  const facts = [
    candidate.yearsExperience >= 1 ? `${candidate.yearsExperience} years` : "Fresher",
    candidate.location,
    candidate.source === "signup" ? "Joined HireOrbit" : undefined,
    candidate.source === "sample" ? "Invented person" : undefined,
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

      <Contact candidate={candidate} jobTitle={jobTitle} proven={proven} openContact={openContact} />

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
