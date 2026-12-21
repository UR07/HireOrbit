import { linkedinProfile } from "./linkedin";

/** Mailboxes anyone can open, so they say nothing about where a person works. */
export const PUBLIC_MAIL = new Set([
  "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.in", "ymail.com", "outlook.com", "outlook.in", "hotmail.com", "live.com", "msn.com",
  "rediffmail.com", "rediff.com", "icloud.com", "me.com", "aol.com", "proton.me", "protonmail.com", "zohomail.com", "zohomail.in", "gmx.com", "mail.com", "yandex.com",
  "mailinator.com", "guerrillamail.com", "10minutemail.com", "tempmail.com", "temp-mail.org", "yopmail.com", "sharklasers.com", "trashmail.com", "getnada.com", "maildrop.cc",
]);

/** Sites where anyone can publish a page for free. */
const FREE_SITES = ["wordpress.com", "blogspot.com", "wixsite.com", "weebly.com", "sites.google.com", "github.io", "vercel.app", "netlify.app", "web.app", "linkedin.com", "facebook.com", "instagram.com"];

const DOMAIN = /^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/;

export type ProofKind = "gstin" | "cin" | "linkedin";

export type RecruiterDetails = {
  name: string;
  jobTitle: string;
  company: string;
  website: string;
  workEmail: string;
  /** Their own profile. Needed when they sign in with LinkedIn. */
  linkedin: string;
  hiringFor: "own" | "clients";
  proofKind: ProofKind;
  proof: string;
};

export type RecruiterProblems = Partial<Record<keyof RecruiterDetails, string>>;

export function emailDomain(email: string): string | undefined {
  const match = email.trim().toLowerCase().match(/^[^\s@]+@([^\s@]+)$/);
  return match && DOMAIN.test(match[1]) ? match[1] : undefined;
}

export function websiteDomain(website: string): string | undefined {
  const value = website.trim().toLowerCase();
  try {
    const { hostname, protocol } = new URL(/^[a-z]+:\/\//.test(value) ? value : `https://${value}`);
    const host = hostname.replace(/^www\./, "");
    return /^https?:$/.test(protocol) && DOMAIN.test(host) ? host : undefined;
  } catch {
    return undefined;
  }
}

const within = (domain: string, parent: string) => domain === parent || domain.endsWith(`.${parent}`);

/** The last character of a GSTIN is computed from the first 14, which catches invented numbers. */
export function isGstin(value: string): boolean {
  const gstin = value.trim().toUpperCase();
  if (!/^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(gstin)) return false;
  let sum = 0;
  for (let index = 0; index < 14; index++) {
    const product = parseInt(gstin[index], 36) * (index % 2 ? 2 : 1);
    sum += Math.floor(product / 36) + (product % 36);
  }
  return ((36 - (sum % 36)) % 36).toString(36).toUpperCase() === gstin[14];
}

export function isCin(value: string): boolean {
  return /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/.test(value.trim().toUpperCase());
}

function isLinkedInCompany(value: string): boolean {
  return /^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/company\/[\w%.-]+\/?$/i.test(value.trim());
}

/**
 * Automatic checks only filter out obvious fakes. Anyone can buy a domain, so a
 * recruiter who passes still needs a person to approve them.
 */
export function checkRecruiter(details: RecruiterDetails, needsLinkedin = false): RecruiterProblems {
  const problems: RecruiterProblems = {};
  if (!details.name.trim()) problems.name = "Enter your full name.";
  if (!details.jobTitle.trim()) problems.jobTitle = "Enter your job title.";
  if (!details.company.trim()) problems.company = "Enter the company name.";

  const site = websiteDomain(details.website);
  if (!site) problems.website = "Enter the company website, such as company.com.";
  else if (FREE_SITES.some((free) => within(site, free))) problems.website = "Use the company's own website, not a free page or social profile.";

  const mail = emailDomain(details.workEmail);
  if (!mail) problems.workEmail = "Enter your full work email address.";
  else if (PUBLIC_MAIL.has(mail)) problems.workEmail = "Use your official company email. Personal addresses such as Gmail are not accepted for recruiters.";
  else if (site && !problems.website && !within(mail, site) && !within(site, mail)) problems.workEmail = `This email does not belong to ${site}. Use an address at your company's website.`;

  if ((needsLinkedin || details.linkedin.trim()) && !linkedinProfile(details.linkedin)) problems.linkedin = "Enter your profile link, such as linkedin.com/in/name.";

  if (details.proofKind === "gstin" && !isGstin(details.proof)) problems.proof = "This GSTIN is not valid. Check all 15 characters.";
  if (details.proofKind === "cin" && !isCin(details.proof)) problems.proof = "This CIN is not valid. Check all 21 characters.";
  if (details.proofKind === "linkedin" && !isLinkedInCompany(details.proof)) problems.proof = "Enter the company page link, such as linkedin.com/company/name.";
  return problems;
}

const FEE = /\b(?:registration|security|training|application|joining|onboarding|interview|refundable|laptop|document(?:ation)?|verification)\s+(?:fees?|deposits?|charges?|amount|payment)\b|\b(?:pay|deposit|transfer|send)\s+(?:us\s+)?(?:an?\s+)?(?:amount\s+of\s+)?(?:rs\.?|inr|₹)\s*\d/gi;
const DENIED = /\b(?:no|never|not|without|zero|any)\b[^.\n]{0,40}$/i;

/** Finds wording that asks candidates for money. "No registration fee" is fine. */
export function findFeeRequest(text: string): string | undefined {
  for (const match of text.matchAll(FEE)) {
    if (!DENIED.test(text.slice(0, match.index))) return match[0];
  }
  return undefined;
}
