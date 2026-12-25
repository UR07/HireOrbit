import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { answersHere, goToGoogle, type SignInPage } from "./google";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
let client: SupabaseClient | undefined;

/** Only call this in the browser. It is undefined when the app runs without a database. */
export function accountClient(): SupabaseClient | undefined {
  if (url && key) client ??= createClient(url, key);
  return client;
}

/** An error whose message can be shown to the person as it is. */
export class AccountError extends Error {}

const OFFLINE = "HireOrbit could not be reached. Check your connection and try again.";
const RAISED = "P0001";
const BROKEN_RULE = "23514";

/** Runs one of the database functions in supabase/migrations. */
export async function callAccount<T = void>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const supabase = accountClient();
  if (!supabase) throw new AccountError("Accounts are not set up on this copy of the app.");
  const { data, error } = await supabase.rpc(name, args);
  if (!error) return data as T;
  if (error.code === RAISED) throw new AccountError(error.message);
  if (error.code === BROKEN_RULE) throw new AccountError("One of the answers was not accepted. Check the form and try again.");
  throw new AccountError(error.code ? "Something went wrong. Try again in a moment." : OFFLINE);
}

const SIGN_IN_ERRORS: Record<string, string> = {
  email_address_not_authorized: "We cannot send codes to this address yet. Email sending is still being set up.",
  over_email_send_rate_limit: "Too many codes were sent. Try again in an hour.",
  over_request_rate_limit: "Too many tries. Wait a few minutes and try again.",
  otp_expired: "This code is wrong or has expired. Check it, or ask for a new one.",
  email_address_invalid: "This email address was not accepted. Check the spelling.",
};

const signInError = (error: { code?: string; status?: number }) =>
  new AccountError(SIGN_IN_ERRORS[error.code ?? ""] ?? (error.status ? "Sign in did not work. Try again in a moment." : OFFLINE));

export async function sendCode(email: string, returnTo: string): Promise<void> {
  const supabase = accountClient();
  if (!supabase) throw new AccountError("Accounts are not set up on this copy of the app.");
  const { error } = await supabase.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}${returnTo}` } });
  if (error) throw signInError(error);
}

export type Provider = "google" | "linkedin_oidc";

/** The providers that are switched on in Supabase, so a button never leads to an error page. */
export async function readyProviders(): Promise<Provider[]> {
  if (!url || !key) return [];
  try {
    const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
    if (!response.ok) return [];
    const { external } = await response.json();
    return (["google", "linkedin_oidc"] as const).filter((provider) => external?.[provider] === true);
  } catch {
    return [];
  }
}

const SIGN_IN_OPTIONS: Record<Provider, Record<string, string>> = {
  google: { prompt: "select_account" },
  // Without this, LinkedIn offers Google, Apple and passkeys on its own page only in some browsers.
  linkedin_oidc: { enable_extended_login: "true" },
};

/** Leaves the page for the provider, which sends the person back to `returnTo`. */
export async function signInWith(provider: Provider, returnTo: SignInPage): Promise<void> {
  if (provider === "google" && answersHere()) return goToGoogle(returnTo);
  const { error } = await accountClient()!.auth.signInWithOAuth({
    provider,
    options: { redirectTo: `${window.location.origin}${returnTo}`, queryParams: SIGN_IN_OPTIONS[provider] },
  });
  if (error) throw signInError(error);
}

/** Supabase checks Google's signature and the nonce before it signs anyone in. */
export async function confirmGoogle(token: string, nonce: string): Promise<void> {
  const supabase = accountClient();
  if (!supabase) throw new AccountError("Accounts are not set up on this copy of the app.");
  const { error } = await supabase.auth.signInWithIdToken({ provider: "google", token, nonce });
  if (error) throw signInError(error);
}

export async function confirmCode(email: string, code: string): Promise<void> {
  const { error } = await accountClient()!.auth.verifyOtp({ email, token: code, type: "email" });
  if (error) throw signInError(error);
}
