import { useId, type InputHTMLAttributes } from "react";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "onChange"> & {
  label: string;
  hint?: string;
  problem?: string;
  onChange: (value: string) => void;
};

export function Field({ label, hint, problem, onChange, ...input }: Props) {
  const id = useId();
  return (
    <div className="field">
      <label className="field-label" htmlFor={id}>{label}</label>
      <input {...input} id={id} aria-invalid={Boolean(problem)} aria-describedby={problem || hint ? `${id}-note` : undefined} onChange={(event) => onChange(event.target.value)} />
      {(problem || hint) && <p id={`${id}-note`} className={problem ? "field-problem" : "hint"}>{problem ?? hint}</p>}
    </div>
  );
}

/** Moves focus to the first field that needs attention, after the messages have rendered. */
export function focusFirstProblem(form: HTMLFormElement) {
  requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
}
