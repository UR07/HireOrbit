import Link from "next/link";

export function ChooseSide({ title }: { title: string }) {
  return (
    <section className="choose">
      <h2>{title}</h2>
      <div className="form-actions">
        <Link href="/recruiter" className="primary">I am hiring</Link>
        <Link href="/candidate" className="secondary">I am looking for a job</Link>
      </div>
    </section>
  );
}
