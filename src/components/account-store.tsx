"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { accountClient, AccountError, callAccount } from "@/lib/accounts/client";
import type { RecruiterDetails } from "@/lib/accounts/recruiter-checks";
import { rememberedSide, rememberSide, sideOf, type Side } from "@/lib/accounts/side";
import { keepWantedJob } from "@/lib/accounts/wanted-job";
import { keepNotice } from "@/lib/start-date";
import type { ContactMethod } from "@/lib/matching/types";

export type JobPost = { id: string; title: string; text: string };
export type RecruiterStatus = "review" | "approved" | "rejected" | "suspended";

export type Account = {
  email: string;
  admin: boolean;
  /** Signed in with LinkedIn, so the work email is typed in rather than proven. */
  linkedin: boolean;
  linkedinName: string | null;
  recruiter: (RecruiterDetails & { status: RecruiterStatus; note: string | null }) | null;
  candidate: { name: string; email: string; phone: string | null; linkedin: string | null; shares: ContactMethod[]; profile: unknown; paused: boolean; emailAlerts?: boolean } | null;
  jobs: JobPost[];
};

type Store = {
  ready: boolean;
  /** Undefined when signed out. */
  account?: Account;
  /** The only side this person may use until they sign out. */
  side?: Side;
  /** Notes the side someone is signing in on. */
  keepSide: (side: Side | undefined) => void;
  problem: string;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AccountContext = createContext<Store | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [account, setAccount] = useState<Account>();
  const [problem, setProblem] = useState("");
  const [signedInOn, setSignedInOn] = useState<Side>();
  const person = useRef<string | undefined>(undefined);

  const keepSide = useCallback((side: Side | undefined) => {
    rememberSide(side);
    setSignedInOn(side);
  }, []);

  const refresh = useCallback(async () => {
    const asked = person.current;
    if (!asked) return;
    try {
      const loaded = await callAccount<Account>("my_account");
      // Ignore an answer that arrives after the person signed out or changed.
      if (person.current !== asked) return;
      setAccount(loaded);
      // A finished account decides the side, whatever this device noted before.
      const own = sideOf(loaded, rememberedSide());
      if (own) keepSide(own);
      setProblem("");
    } catch (error) {
      if (person.current === asked) setProblem((error as AccountError).message);
    }
  }, [keepSide]);

  useEffect(() => {
    const supabase = accountClient();
    if (!supabase) {
      setReady(true);
      return;
    }
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      const next = session?.user.id;
      if (next && next === person.current) return;
      // Signing out opens both sides again.
      if (person.current) {
        rememberSide(undefined);
        keepNotice(undefined);
        keepWantedJob(undefined);
      }
      person.current = next;
      setSignedInOn(rememberedSide());
      setAccount(undefined);
      if (!next) {
        setProblem("");
        setReady(true);
        return;
      }
      setReady(false);
      // Supabase holds a lock during this callback, so ask for data after it ends.
      setTimeout(() => void refresh().then(() => setReady(true)), 0);
    });
    return () => data.subscription.unsubscribe();
  }, [refresh]);

  const signOut = async () => {
    await accountClient()?.auth.signOut({ scope: "local" });
  };

  return <AccountContext value={{ ready, account, side: sideOf(account, signedInOn), keepSide, problem, refresh, signOut }}>{children}</AccountContext>;
}

export function useAccounts(): Store {
  const store = useContext(AccountContext);
  if (!store) throw new Error("useAccounts needs AccountProvider");
  return store;
}

/** Runs one action at a time and keeps its error message. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setProblem("");
    try {
      await action();
    } catch (error) {
      setProblem(error instanceof AccountError ? error.message : "Something went wrong. Try again in a moment.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, problem, run };
}
