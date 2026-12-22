import { useState } from "react";
import { describeRole, JOB_ROLES, KIND_NAMES, type JobKind } from "@/data/job-roles";

const KINDS = Object.keys(JOB_ROLES) as JobKind[];

const findRole = (kind: JobKind, text: string) => JOB_ROLES[kind].flatMap(({ roles }) => roles).find((role) => describeRole(role) === text);

/** Tech or Non tech first, then every role of that kind. Choosing one fills in a job description. */
export function RolePicker({ text, onChoose }: { text: string; onChoose: (description: string) => void }) {
  const [kind, setKind] = useState<JobKind>(() => KINDS.find((option) => findRole(option, text)) ?? "tech");
  const roles = JOB_ROLES[kind].flatMap((group) => group.roles);
  const chosen = findRole(kind, text)?.[0] ?? "";

  return (
    <div className="picker">
      <div className="kinds" role="group" aria-label="Kind of job">
        {KINDS.map((option) => <button key={option} type="button" aria-pressed={kind === option} onClick={() => setKind(option)}>{KIND_NAMES[option]}</button>)}
      </div>
      <label className="field-label" htmlFor="job-role">Job role</label>
      <select id="job-role" value={chosen} onChange={(event) => onChoose(describeRole(roles.find(([title]) => title === event.target.value)!))}>
        <option value="" disabled>Choose from {roles.length} {KIND_NAMES[kind].toLowerCase()} roles</option>
        {JOB_ROLES[kind].map(({ group, roles: options }) => (
          <optgroup key={group} label={group}>{options.map(([title]) => <option key={title}>{title}</option>)}</optgroup>
        ))}
      </select>
    </div>
  );
}
