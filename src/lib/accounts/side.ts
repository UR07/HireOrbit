export type Side = "recruiter" | "candidate";

export const SIDES: Record<Side, { name: string; href: `/${Side}` }> = {
  recruiter: { name: "Recruiter", href: "/recruiter" },
  candidate: { name: "Candidate", href: "/candidate" },
};

export const otherSide = (side: Side): Side => (side === "recruiter" ? "candidate" : "recruiter");

type Kinds = { recruiter: unknown; candidate: unknown };

/** The one side a signed in person may use. Before they finish the form, it is the side they signed in on. */
export function sideOf(account: Kinds | undefined, signedInOn: Side | undefined): Side | undefined {
  if (!account) return undefined;
  if (account.recruiter) return "recruiter";
  if (account.candidate) return "candidate";
  return signedInOn;
}

const KEY = "hireorbit-side";

/** This device remembers the side until sign out, so a reload or a direct link cannot change it. */
export function rememberedSide(): Side | undefined {
  try {
    const saved = localStorage.getItem(KEY);
    return saved === "recruiter" || saved === "candidate" ? saved : undefined;
  } catch {
    return undefined;
  }
}

export function rememberSide(side: Side | undefined) {
  try {
    if (side) localStorage.setItem(KEY, side);
    else localStorage.removeItem(KEY);
  } catch {
    // Storage can be blocked. A finished account still keeps its side, because the database knows it.
  }
}
