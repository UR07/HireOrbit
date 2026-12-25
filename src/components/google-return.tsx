"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AccountError, confirmGoogle } from "@/lib/accounts/client";
import { takeReply, type SignInPage } from "@/lib/accounts/google";
import { BLUE, CORAL, Light } from "./light";

/** Google sends people here. It finishes the sign in and opens the page they started from. */
export function GoogleReturn() {
  const router = useRouter();
  const started = useRef(false);
  const [failed, setFailed] = useState<{ problem: string; returnTo: SignInPage }>();

  useEffect(() => {
    // The answer can be read only once.
    if (started.current) return;
    started.current = true;
    const reply = takeReply();
    if ("problem" in reply) {
      setFailed(reply);
      return;
    }
    confirmGoogle(reply.token, reply.nonce).then(
      () => router.replace(reply.returnTo),
      (error) => setFailed({ returnTo: reply.returnTo, problem: error instanceof AccountError ? error.message : "Something went wrong. Try again in a moment." }),
    );
  }, [router]);

  if (!failed) {
    return (
      <main className="stage lost" aria-busy="true">
        <Light {...CORAL} />
        <Light {...BLUE} />
        <h1>Signing you in</h1>
      </main>
    );
  }
  return (
    <main className="form-page">
      <h1>You are not signed in</h1>
      <p className="lead" role="alert">{failed.problem}</p>
      <p className="form-actions spaced"><Link href={failed.returnTo} className="primary">Back to sign in</Link></p>
    </main>
  );
}
