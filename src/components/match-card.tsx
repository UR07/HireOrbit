import { getSkill, locateSkill } from "@/lib/matching/skills";
import type { MatchResult, SkillMatch } from "@/lib/matching/types";

type Props = { result: MatchResult; rank: number; jobTitle: string; openAtFirst?: boolean };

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

function emailLink(address: string, name: string, jobTitle: string, skills: string[]): string {
  const role = jobTitle || "a role";
  const reason = skills.length ? ` Your experience with ${skills.join(" and ")} stood out.` : "";
  const body = `Hi ${name.split(" ")[0]},\n\nI am hiring for ${role} and your profile looks like a good fit.${reason}\n\nWould you be open to a short call this week?\n`;
  return `mailto:${address}?subject=${encodeURIComponent(`${role}: are you open to a chat?`)}&body=${encodeURIComponent(body)}`;
}

export function MatchCard({ result, rank, jobTitle, openAtFirst = false }: Props) {
  const { candidate, parts, score, skills } = result;
  const name = (id: string) => getSkill(id).name;
  const found = skills.filter(({ status }) => status === "shown" || status === "listed");
  const missing = skills.filter(({ status, need }) => status === "missing" && need === "must");
  const latest = candidate.roles[0];
  const facts = [
    candidate.yearsExperience >= 1 ? `${candidate.yearsExperience} years` : "Fresher",
    candidate.location,
    candidate.source === "upload" ? candidate.fileName : undefined,
  ].filter(Boolean);
  const { email, phone, linkedin } = candidate.contact;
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

      <div className="contact">
        {email && <a href={emailLink(email, candidate.name, jobTitle, proven)}>Email</a>}
        {phone && <a href={`tel:${phone.replace(/\s/g, "")}`}>Call {phone}</a>}
        {linkedin && <a href={linkedin} target="_blank" rel="noreferrer">LinkedIn</a>}
        {!email && !phone && !linkedin && <span>No contact details in this resume</span>}
        {candidate.source === "sample" && <span>Invented details</span>}
      </div>
    </li>
  );
}
