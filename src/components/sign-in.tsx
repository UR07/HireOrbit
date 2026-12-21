"use client";

import { useState, type FormEvent } from "react";
import { confirmCode, sendCode } from "@/lib/accounts/client";
import { emailDomain, PUBLIC_MAIL } from "@/lib/accounts/recruiter-checks";
import { useAccounts, useAction } from "./account-store";
import { Field } from "./field";

type Props = { returnTo: "/recruiter" | "/candidate" | "/review"; label: string; hint: string; workOnly?: boolean };

export function SignIn({ returnTo, label, hint, workOnly = false }: Props) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [wrong, setWrong] = useState("");
  const { busy, problem, run } = useAction();

  function submit(event: FormEvent) {
    event.preventDefault();
    if (sent) {
      void run(() => confirmCode(email, code.replace(/\s/g, "")));
      return;
    }
    const domain = emailDomain(email);
    const found = !domain
      ? "Enter a full email address."
      : workOnly && PUBLIC_MAIL.has(domain)
        ? "Use your official company email. Personal addresses such as Gmail are not accepted for recruiters."
        : "";
    setWrong(found);
    if (found) return;
    void run(async () => {
      await sendCode(email.trim(), returnTo);
      setSent(true);
    });
  }

  return (
    <form className="sign-in" onSubmit={submit} noValidate>
      {sent ? (
        <>
          <p role="status">We sent an email to <strong>{email}</strong>. Enter the code from it, or open its link on this device.</p>
          <Field label="Code" inputMode="numeric" autoComplete="one-time-code" autoFocus value={code} onChange={setCode} />
        </>
      ) : (
        <Field label={label} type="email" autoComplete="email" hint={hint} value={email} problem={wrong} onChange={(value) => { setEmail(value); setWrong(""); }} />
      )}
      {problem && <p className="field-problem" role="alert">{problem}</p>}
      <div className="form-actions">
        <button type="submit" className="primary" disabled={busy || (sent && !code.trim())}>{busy ? "One moment…" : sent ? "Sign in" : "Email me a code"}</button>
        {sent && <button type="button" className="text-button" disabled={busy} onClick={() => { setSent(false); setCode(""); }}>Use another email</button>}
      </div>
    </form>
  );
}

/** Shown when the person is signed in with an account that belongs to another part of the app. */
export function WrongSide({ title, message }: { title: string; message: string }) {
  const { account, signOut } = useAccounts();
  return (
    <main className="form-page">
      <h1>{title}</h1>
      <p className="lead">{message} You are signed in as {account?.email}.</p>
      <p className="form-actions spaced"><button type="button" className="secondary" onClick={signOut}>Sign out</button></p>
    </main>
  );
}

/** The account could not be loaded, so nothing else can be decided yet. */
export function AccountProblem() {
  const { problem, refresh, signOut } = useAccounts();
  return (
    <main className="form-page">
      <h1>Your account did not load</h1>
      <p className="lead" role="alert">{problem}</p>
      <p className="form-actions spaced">
        <button type="button" className="primary" onClick={refresh}>Try again</button>
        <button type="button" className="text-button" onClick={signOut}>Sign out</button>
      </p>
    </main>
  );
}
