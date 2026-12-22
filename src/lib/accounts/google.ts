/**
 * Google names the website it sends people back to. Going through Supabase shows the database's address there,
 * so on the live site Google answers this site directly and Supabase only checks the signed answer.
 */
const CLIENT = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
/** The full address of the /google page, exactly as it is registered with Google. */
const RETURN_ADDRESS = process.env.NEXT_PUBLIC_GOOGLE_RETURN_ADDRESS;
const KEY = "hireorbit-google";

const PAGES = ["/recruiter", "/candidate", "/review"] as const;
export type SignInPage = (typeof PAGES)[number];

type Asked = { state: string; nonce: string; returnTo: SignInPage };
export type GoogleReply = { returnTo: SignInPage } & ({ token: string; nonce: string } | { problem: string });

/** Other copies of the app, such as previews, are not registered with Google and keep going through Supabase. */
export const answersHere = () => Boolean(CLIENT && RETURN_ADDRESS && new URL(RETURN_ADDRESS).origin === window.location.origin);

const secret = () => Array.from(crypto.getRandomValues(new Uint8Array(32)), (byte) => byte.toString(16).padStart(2, "0")).join("");

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function goToGoogle(returnTo: SignInPage): Promise<void> {
  const asked: Asked = { state: secret(), nonce: secret(), returnTo };
  sessionStorage.setItem(KEY, JSON.stringify(asked));
  const query = new URLSearchParams({
    client_id: CLIENT!,
    redirect_uri: RETURN_ADDRESS!,
    response_type: "id_token",
    scope: "openid email profile",
    prompt: "select_account",
    state: asked.state,
    // Supabase compares this with the plain value, so a copied answer is useless without this browser tab.
    nonce: await sha256(asked.nonce),
  });
  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${query}`);
}

export function readReply(fragment: string, saved: string | null): GoogleReply {
  const reply = new URLSearchParams(fragment.replace(/^#/, ""));
  const asked: Partial<Asked> = saved ? JSON.parse(saved) : {};
  const returnTo = PAGES.find((page) => page === asked.returnTo) ?? "/candidate";
  if (!asked.state || !asked.nonce || reply.get("state") !== asked.state) {
    return { returnTo, problem: "This sign in has expired. Please start again." };
  }
  const token = reply.get("id_token");
  if (token) return { returnTo, token, nonce: asked.nonce };
  return { returnTo, problem: reply.get("error") === "access_denied" ? "You cancelled the Google sign in. Nothing was shared." : "Google could not sign you in. Please try again." };
}

/** Reads Google's answer once, and removes it from the address bar and the browser history. */
export function takeReply(): GoogleReply {
  const reply = readReply(window.location.hash, sessionStorage.getItem(KEY));
  sessionStorage.removeItem(KEY);
  window.history.replaceState(null, "", window.location.pathname);
  return reply;
}
