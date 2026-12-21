"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { RecruiterDetails } from "@/lib/accounts/recruiter-checks";
import type { Candidate } from "@/lib/matching/types";

export type JobPost = { id: string; title: string; text: string };

/**
 * Preview data for one browser tab. Real accounts, approval and hidden contact
 * details must be enforced by the server once the database is connected.
 */
type Accounts = {
  recruiter?: { details: RecruiterDetails; status: "review" | "approved" };
  candidate?: { profile: Candidate; paused: boolean };
  jobs: JobPost[];
};

type Store = Accounts & { ready: boolean; update: (change: Partial<Accounts>) => void };

const KEY = "hireorbit-preview";
const empty: Accounts = { jobs: [] };
const AccountContext = createContext<Store | null>(null);

export function AccountProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<Accounts>(empty);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem(KEY);
      if (saved) setAccounts({ ...empty, ...JSON.parse(saved) });
    } catch {
      // Storage can be blocked. The preview then lasts until the page is reloaded.
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      sessionStorage.setItem(KEY, JSON.stringify(accounts));
    } catch {
      // Same as above.
    }
  }, [accounts, ready]);

  const update = (change: Partial<Accounts>) => setAccounts((current) => ({ ...current, ...change }));
  return <AccountContext value={{ ...accounts, ready, update }}>{children}</AccountContext>;
}

export function useAccounts(): Store {
  const store = useContext(AccountContext);
  if (!store) throw new Error("useAccounts needs AccountProvider");
  return store;
}
