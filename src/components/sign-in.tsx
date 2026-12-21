"use client";

import { useEffect, useState, type FormEvent } from "react";
import { confirmCode, googleReady, sendCode, signInWithGoogle } from "@/lib/accounts/client";
import { emailDomain, PUBLIC_MAIL } from "@/lib/accounts/recruiter-checks";
import { useAccounts, useAction } from "./account-store";
import { Field } from "./field";

type Props = { returnTo: "/recruiter" | "/candidate" | "/review"; label: string; hint: string; workOnly?: boolean };

export function SignIn({ returnTo, label, hint, workOnly = false }: Props) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [wrong, setWrong] = useState("");
  const [google, setGoogle] = useState(false);
  const { busy, problem, run } = useAction();

  useEffect(() => {
    let current = true;
    void googleReady().then((on) => { if (current) setGoogle(on); });
    return () => { current = false; };
  }, []);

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
      {google && !sent && (
        <div className="google">
          <p className="or">or</p>
          <button type="button" className="secondary" disabled={busy} onClick={() => void run(() => signInWithGoogle(returnTo))}><GoogleMark /> Continue with Google</button>
          {workOnly && <p className="hint">Works when your company email runs on Google.</p>}
        </div>
      )}
    </form>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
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
