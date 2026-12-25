import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { JOB_ROLES, KIND_NAMES, type JobKind } from "@/data/job-roles";
import { listedKind, roleFor, suggestRoles, type RoleSuggestion } from "@/lib/roles";

const KINDS = Object.keys(JOB_ROLES) as JobKind[];
const EXAMPLES: Record<JobKind, string> = { tech: "Type a role or skill, like QA", nontech: "Type a role or skill, like nurse" };

type Props = {
  title: string;
  /** `leaving` is true when the recruiter typed a role and moved on without picking one. */
  onChoose: (role: RoleSuggestion, leaving: boolean) => void;
};

/** Tech or Non tech, then a job role to type. Roles are suggested on every letter, and any other title works too. */
export function RoleField({ title, onChoose }: Props) {
  const [kind, setKind] = useState<JobKind>(() => listedKind(title) ?? "tech");
  /** Undefined until the recruiter types, so the field shows the job's own title. */
  const [typed, setTyped] = useState<string>();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const id = useId();

  useEffect(() => setKind((current) => listedKind(title) ?? current), [title]);

  const options = useMemo(() => {
    const text = typed?.trim();
    if (!text) return [];
    const found = suggestRoles(text, kind);
    const own = roleFor(text, kind);
    return found.some((role) => role.title.toLowerCase() === own.title.toLowerCase()) ? found : [...found, own];
  }, [typed, kind]);
  const showing = open && options.length > 0;

  useEffect(() => {
    if (showing) list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [showing, active]);

  const belongs = (listedKind(title) ?? kind) === kind;

  function choose(role: RoleSuggestion, leaving = false) {
    setTyped(undefined);
    setOpen(false);
    setKind(role.kind);
    onChoose(role, leaving);
  }

  function leave() {
    setOpen(false);
    const text = typed?.trim();
    if (!text || text.toLowerCase() === title.toLowerCase()) setTyped(undefined);
    else choose(roleFor(text, kind), true);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!options.length) return;
      event.preventDefault();
      if (showing) setActive((active + (event.key === "ArrowDown" ? 1 : -1) + options.length) % options.length);
      setOpen(true);
    } else if (event.key === "Enter" && showing) {
      event.preventDefault();
      choose(options[active]);
    } else if (event.key === "Escape") {
      if (showing) setOpen(false);
      else setTyped(undefined);
    }
  }

  return (
    <div className="picker">
      <div className="kinds" role="group" aria-label="Kind of job">
        {KINDS.map((option) => (
          <button key={option} type="button" aria-pressed={kind === option} onMouseDown={(event) => event.preventDefault()} onClick={() => { setKind(option); setTyped(""); setOpen(false); input.current?.focus(); }}>{KIND_NAMES[option]}</button>
        ))}
      </div>
      <label className="field-label" htmlFor={id}>Job role</label>
      <div className="suggest">
        <input
          ref={input}
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          maxLength={120}
          placeholder={EXAMPLES[kind]}
          aria-autocomplete="list"
          aria-expanded={showing}
          aria-controls={`${id}-list`}
          aria-activedescendant={showing ? `${id}-${active}` : undefined}
          value={typed ?? (belongs ? title : "")}
          onFocus={(event) => event.target.select()}
          onChange={(event) => { setTyped(event.target.value); setActive(0); setOpen(true); }}
          onKeyDown={onKeyDown}
          onBlur={leave}
        />
        <ul ref={list} id={`${id}-list`} role="listbox" aria-label="Suggested roles" hidden={!showing}>
          {showing && options.map((role, index) => (
            // Keeping the mouse press from moving focus lets the click land before the list closes.
            <li key={role.title} id={`${id}-${index}`} role="option" aria-selected={index === active} onMouseDown={(event) => event.preventDefault()} onMouseMove={() => setActive(index)} onClick={() => choose(role)}>
              {role.own ? `Use “${role.title}”` : role.title}
              <span>{role.note}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
