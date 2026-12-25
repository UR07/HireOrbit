import { getSkill, SKILLS } from "@/lib/matching/skills";
import type { JobRequirements, Limit, RequiredSkill } from "@/lib/matching/types";
import { CITY_NAMES } from "@/lib/matching/vocabulary";

type Props = { job: JobRequirements; onChange: (job: JobRequirements) => void };

const allSkills = [...SKILLS].sort((a, b) => a.name.localeCompare(b.name));

function readNumber(value: string): number | undefined {
  const number = Number(value);
  return value.trim() === "" || !Number.isFinite(number) || number < 0 ? undefined : number;
}

export function Requirements({ job, onChange }: Props) {
  const update = (change: Partial<JobRequirements>) => onChange({ ...job, ...change });
  const updateSkill = (id: string, change: Partial<RequiredSkill>) =>
    update({ skills: job.skills.map((skill) => (skill.id === id ? { ...skill, ...change } : skill)) });
  const setFirm = (limit: Limit, firm: boolean) =>
    update({ firmLimits: firm ? [...job.firmLimits, limit] : job.firmLimits.filter((item) => item !== limit) });

  const firmBox = (limit: Limit, label: string, disabled: boolean) => (
    <label className="check firm">
      <input type="checkbox" aria-label={label} checked={job.firmLimits.includes(limit)} disabled={disabled} onChange={(event) => setFirm(limit, event.target.checked)} />
      Must fit
    </label>
  );

  return (
    <div className="requirements">
      <h2>What we understood</h2>
      <p className="hint">Correct anything that is wrong. The list updates as you change it.</p>

      {job.skills.length === 0 && <p className="notice">No known skills found. Add at least one below.</p>}
      <ul className="skill-list">
        {job.skills.map(({ id, need, essential }) => {
          const { name } = getSkill(id);
          return (
            <li key={id}>
              <span>{name}</span>
              <select
                aria-label={`Importance of ${name}`}
                value={essential ? "essential" : need}
                onChange={(event) => updateSkill(id, event.target.value === "essential" ? { need: "must", essential: true } : { need: event.target.value as RequiredSkill["need"], essential: false })}
              >
                <option value="essential">Essential</option>
                <option value="must">Must have</option>
                <option value="nice">Nice to have</option>
              </select>
              <button type="button" className="remove" aria-label={`Remove ${name}`} onClick={() => update({ skills: job.skills.filter((skill) => skill.id !== id) })}>×</button>
            </li>
          );
        })}
      </ul>
      <select className="add-skill" aria-label="Add a skill" value="" onChange={(event) => update({ skills: [...job.skills, { id: event.target.value, need: "must", essential: false }] })}>
        <option value="" disabled>Add a skill</option>
        {allSkills.filter(({ id }) => !job.skills.some((skill) => skill.id === id)).map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
      </select>
      <p className="hint">Essential removes anyone whose resume shows no sign of the skill.</p>

      <div className="limits">
        <div className="limit">
          <span>Years</span>
          <div className="pair">
            <input type="number" min={0} aria-label="Minimum years" value={job.minYears} onChange={(event) => update({ minYears: readNumber(event.target.value) ?? 0 })} />
            <span>to</span>
            <input type="number" min={0} aria-label="Maximum years" placeholder="Any" value={job.maxYears ?? ""} onChange={(event) => update({ maxYears: readNumber(event.target.value) })} />
          </div>
        </div>
        <div className="limit">
          <label htmlFor="location">Location</label>
          <select id="location" value={job.remote ? "remote" : job.location ?? ""} onChange={(event) => update(event.target.value === "remote" ? { remote: true } : { remote: false, location: event.target.value || undefined })}>
            <option value="">Any</option>
            <option value="remote">Remote</option>
            {CITY_NAMES.map((city) => <option key={city}>{city}</option>)}
          </select>
          {firmBox("location", "Location must fit", job.remote || !job.location)}
        </div>
        <div className="limit">
          <label htmlFor="salary">Salary up to, LPA</label>
          <input id="salary" type="number" min={0} step="0.5" placeholder="Any" value={job.maxSalaryLpa ?? ""} onChange={(event) => update({ maxSalaryLpa: readNumber(event.target.value) || undefined })} />
          {firmBox("salary", "Salary must fit", job.maxSalaryLpa === undefined)}
        </div>
        <div className="limit">
          <label htmlFor="notice">Notice up to, days</label>
          <input id="notice" type="number" min={0} placeholder="Any" value={job.maxNoticeDays ?? ""} onChange={(event) => update({ maxNoticeDays: readNumber(event.target.value) })} />
          {firmBox("notice", "Notice period must fit", job.maxNoticeDays === undefined)}
        </div>
      </div>
    </div>
  );
}
