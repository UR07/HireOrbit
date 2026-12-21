import type { Candidate, ContactMethod } from "@/lib/matching/types";
import { emailDomain } from "./recruiter-checks";

export type CandidateDetails = {
  name: string;
  email: string;
  phone: string;
  linkedin: string;
  location: string;
  yearsExperience: string;
  noticeDays: string;
  expectedSalaryLpa: string;
  willingToRelocate: boolean;
  /** Which contact details approved recruiters may see. */
  shares: Record<ContactMethod, boolean>;
  agreed: boolean;
};

export type CandidateProblems = Partial<Record<keyof CandidateDetails, string>>;

/** Fills the form from a resume so the candidate only has to correct it. */
export function detailsFrom(resume: Candidate): CandidateDetails {
  const { contact } = resume;
  return {
    name: resume.name,
    email: contact.email ?? "",
    phone: contact.phone ?? "",
    linkedin: contact.linkedin ?? "",
    location: resume.location ?? "",
    yearsExperience: String(resume.yearsExperience),
    noticeDays: resume.noticeDays?.toString() ?? "",
    expectedSalaryLpa: resume.expectedSalaryLpa?.toString() ?? "",
    willingToRelocate: resume.willingToRelocate ?? false,
    shares: { linkedin: false, email: true, phone: false, whatsapp: false },
    agreed: false,
  };
}

const isAmount = (value: string) => value.trim() === "" || (Number.isFinite(Number(value)) && Number(value) >= 0);

export function checkCandidate(details: CandidateDetails): CandidateProblems {
  const problems: CandidateProblems = {};
  if (!details.name.trim()) problems.name = "Enter your full name.";
  if (!emailDomain(details.email)) problems.email = "Enter a full email address.";
  const digits = details.phone.replace(/\D/g, "");
  if ((details.phone.trim() || details.shares.phone || details.shares.whatsapp) && (digits.length < 10 || digits.length > 15)) problems.phone = "Enter a phone number with at least 10 digits.";
  if ((details.linkedin.trim() || details.shares.linkedin) && !linkedinProfile(details.linkedin)) problems.linkedin = "Enter your profile link, such as linkedin.com/in/name.";
  if (details.yearsExperience.trim() === "" || !isAmount(details.yearsExperience)) problems.yearsExperience = "Enter your years of paid work. Use 0 if you are a fresher.";
  if (!isAmount(details.noticeDays)) problems.noticeDays = "Enter a number of days.";
  if (!isAmount(details.expectedSalaryLpa)) problems.expectedSalaryLpa = "Enter a number in lakhs a year.";
  if (!Object.values(details.shares).some(Boolean)) problems.shares = "Choose at least one way for recruiters to reach you.";
  if (!details.agreed) problems.agreed = "Agree to this before your profile can be shown.";
  return problems;
}

/** Rebuilds the link from the profile name, so nothing else in the text can become a link. */
function linkedinProfile(value: string): string | undefined {
  const match = value.trim().match(/^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([\w%-]+)\/?(?:\?.*)?$/i);
  return match ? `https://www.linkedin.com/in/${match[1]}` : undefined;
}

/** Resume lines can hold contact details too, and matching quotes those lines to recruiters. */
const withoutContact = (line: string) =>
  line
    .replace(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g, "[email]")
    .replace(/(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/[\w%-]+\/?/gi, "[LinkedIn]")
    .replace(/(?:\+\d{1,3}[\s-]?)?(?<!\d)(?:\d[\s-]?){9}\d(?!\d)/g, "[phone]");

const amount = (value: string) => (value.trim() === "" ? undefined : Number(value));

/** The profile recruiters are matched against. Contact details the candidate did not share are left out. */
export function buildProfile(resume: Candidate, details: CandidateDetails): Candidate {
  const { shares } = details;
  return {
    ...resume,
    roles: resume.roles.map((role) => ({ ...role, lines: role.lines.map(withoutContact) })),
    projects: resume.projects.map((project) => ({ ...project, lines: project.lines.map(withoutContact) })),
    skills: resume.skills.map(withoutContact),
    source: "signup",
    fileName: undefined,
    name: details.name.trim(),
    yearsExperience: Number(details.yearsExperience),
    location: details.location || undefined,
    willingToRelocate: details.willingToRelocate,
    noticeDays: amount(details.noticeDays),
    expectedSalaryLpa: amount(details.expectedSalaryLpa),
    contact: {
      ...(shares.linkedin && { linkedin: linkedinProfile(details.linkedin) }),
      ...(shares.email && { email: details.email.trim() }),
      ...(shares.phone && { phone: details.phone.trim() }),
      ...(shares.whatsapp && { whatsapp: details.phone.trim() }),
    },
  };
}
