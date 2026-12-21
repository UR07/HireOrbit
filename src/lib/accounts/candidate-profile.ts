import type { Candidate, ContactMethod, Role } from "@/lib/matching/types";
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
export function linkedinProfile(value: string): string | undefined {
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

export const CONTACT_METHODS: ContactMethod[] = ["linkedin", "email", "phone", "whatsapp"];

/** The part of a profile that is stored for matching. Name and contact details have their own columns. */
export function toStored({ yearsExperience, location, willingToRelocate, roles, projects, skills, courses, certificates, expectedSalaryLpa, noticeDays }: Candidate) {
  return { yearsExperience, location, willingToRelocate, roles, projects, skills, courses, certificates, expectedSalaryLpa, noticeDays };
}

const text = (value: unknown): string => (typeof value === "string" ? value : "");
const list = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
const texts = (value: unknown): string[] => list(value).filter((item): item is string => typeof item === "string");
const record = (value: unknown): Record<string, unknown> => (value !== null && typeof value === "object" ? (value as Record<string, unknown>) : {});
const number = (value: unknown): number | undefined => (typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : undefined);

/** Another person wrote this profile, so every part is checked before it reaches the ranking. */
export function fromStored(row: { id: string; name: string; shares?: string[]; profile: unknown }): Candidate {
  const profile = record(row.profile);
  return {
    id: row.id,
    source: "signup",
    name: row.name,
    yearsExperience: number(profile.yearsExperience) ?? 0,
    location: text(profile.location) || undefined,
    willingToRelocate: profile.willingToRelocate === true,
    roles: list(profile.roles).map(record).map(
      (role): Role => ({ title: text(role.title), company: text(role.company) || undefined, years: number(role.years) ?? 0, internship: role.internship === true, lines: texts(role.lines) }),
    ),
    projects: list(profile.projects).map(record).map((project) => ({ title: text(project.title), lines: texts(project.lines) })),
    skills: texts(profile.skills),
    courses: list(profile.courses).map(record).map((course) => ({ name: text(course.name), institution: text(course.institution) || undefined })),
    certificates: texts(profile.certificates),
    expectedSalaryLpa: number(profile.expectedSalaryLpa),
    noticeDays: number(profile.noticeDays),
    contact: {},
    shares: CONTACT_METHODS.filter((method) => row.shares?.includes(method)),
  };
}
