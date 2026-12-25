"use client";

import { useAccounts } from "./account-store";
import { SignOutMark } from "./marks";

export function SignOut() {
  const { signOut } = useAccounts();
  return <button type="button" className="sign-out" onClick={signOut}><SignOutMark />Sign out</button>;
}
