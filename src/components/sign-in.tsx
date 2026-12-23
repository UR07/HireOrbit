"use client";

import { useEffect, useState, type FormEvent } from "react";
import { confirmCode, readyProviders, sendCode, signInWith, type Provider } from "@/lib/accounts/client";
import type { SignInPage } from "@/lib/accounts/google";
import { emailDomain, PUBLIC_MAIL } from "@/lib/accounts/recruiter-checks";
import { useAccounts, useAction } from "./account-store";
import { Field } from "./field";
import { GoogleMark, LinkedInMark, MailMark } from "./marks";
import { SignOut } from "./sign-out";

type Props = { returnTo: SignInPage; label: string; hint: string; providers?: Provider[]; workOnly?: boolean };

const PROVIDERS = {
  google: { name: "Google", Mark: GoogleMark },
  linkedin_oidc: { name: "LinkedIn", Mark: LinkedInMark },
};

const GOOGLE_ONLY: Provider[] = ["google"];

export function SignIn({ returnTo, label, hint, providers = GOOGLE_ONLY, workOnly = false }: Props) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [wrong, setWrong] = useState("");
  /** Undefined until we know which providers are switched on. */
  const [ready, setReady] = useState<Provider[]>();
  const [byEmail, setByEmail] = useState(false);
  const { keepSide } = useAccounts();
  const { busy, problem, run } = useAction();
  const side = returnTo === "/review" ? undefined : returnTo === "/recruiter" ? "recruiter" : "candidate";

  useEffect(() => {
    let current = true;
    void readyProviders().then((on) => { if (current) setReady(on); });
    return () => { current = false; };
  }, []);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (sent) {
      keepSide(side);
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
      keepSide(side);
      await sendCode(email.trim(), returnTo);
      setSent(true);
    });
  }

  const offered = ready ? providers.filter((provider) => ready.includes(provider)) : providers;
  const emailOpen = byEmail || sent || offered.length === 0;
  return (
    <form className="sign-in" onSubmit={submit} noValidate>
      {!sent && offered.length > 0 && (
        <div className="provider-buttons">
          {offered.map((provider) => {
            const { name, Mark } = PROVIDERS[provider];
            return <button key={provider} type="button" className="secondary" disabled={busy || !ready} onClick={() => { keepSide(side); void run(() => signInWith(provider, returnTo)); }}><Mark /> Continue with {name}</button>;
          })}
          {!emailOpen && <button type="button" className="secondary" onClick={() => setByEmail(true)}><MailMark /> {workOnly ? "Use my work email" : "Use my email"}</button>}
        </div>
      )}
      {emailOpen && (
        <div className="by-email">
          {sent ? (
            <>
              <p role="status">We sent an email to <strong>{email}</strong>. Enter the code from it, or open its link on this device.</p>
              <Field label="Code" inputMode="numeric" autoComplete="one-time-code" autoFocus value={code} onChange={setCode} />
            </>
          ) : (
            <Field label={label} type="email" autoComplete="email" autoFocus={byEmail} hint={hint} value={email} problem={wrong} onChange={(value) => { setEmail(value); setWrong(""); }} />
          )}
          <div className="form-actions">
            <button type="submit" className="primary" disabled={busy || (sent && !code.trim())}>{busy ? "One moment…" : sent ? "Sign in" : "Email me a code"}</button>
            {sent && <button type="button" className="text-button" disabled={busy} onClick={() => { setSent(false); setCode(""); }}>Use another email</button>}
          </div>
        </div>
      )}
      {problem && <p className="field-problem" role="alert">{problem}</p>}
    </form>
  );
}

/** Shown when the person is signed in with an account that belongs to another part of the app. */
export function WrongSide({ title, message }: { title: string; message: string }) {
  const { account } = useAccounts();
  return (
    <main className="form-page">
      <h1>{title}</h1>
      <p className="lead">{message} You are signed in as {account?.email}.</p>
      <p className="form-actions spaced"><SignOut /></p>
    </main>
  );
}

/** The account could not be loaded, so nothing else can be decided yet. */
export function AccountProblem() {
  const { problem, refresh } = useAccounts();
  return (
    <main className="form-page">
      <h1>Your account did not load</h1>
      <p className="lead" role="alert">{problem}</p>
      <p className="form-actions spaced">
        <button type="button" className="primary" onClick={refresh}>Try again</button>
        <SignOut />
      </p>
    </main>
  );
}
