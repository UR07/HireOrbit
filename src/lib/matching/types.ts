import type { Sooner } from "@/lib/start-date";
import type { WorkStyle } from "@/lib/work-style";

export type Family =
  | "testing"
  | "engineering"
  | "data"
  | "design"
  | "sales"
  | "support"
  | "marketing"
  | "finance"
  | "hr"
  | "product"
  | "operations"
  | "admin"
  | "legal"
  | "education"
  | "healthcare"
  | "hospitality"
  | "core"
  | "trades";

export type Role = {
  title: string;
  company?: string;
  years: number;
  internship: boolean;
  lines: string[];
};

export type Project = { title: string; lines: string[] };

export type SkillTest = { name: string; family: Family; score: number };

export type ContactMethod = "linkedin" | "email" | "phone" | "whatsapp";

export type Candidate = {
  id: string;
  source: "sample" | "upload" | "signup";
  name: string;
  /** Total paid work, internships excluded. */
  yearsExperience: number;
  location?: string;
  willingToRelocate?: boolean;
  roles: Role[];
  projects: Project[];
  skills: string[];
  courses: { name: string; institution?: string }[];
  certificates: string[];
  /** Result of a short skill test, 0 to 100. */
  test?: SkillTest;
  expectedSalaryLpa?: number;
  /** Days until they could start. */
  noticeDays?: number;
  /** The last working day of someone who has resigned, as "2027-02-14". */
  lastDay?: string;
  /** Whether the notice can get shorter. */
  sooner?: Sooner;
  /** Only the methods the candidate agreed to share are present. */
  contact: Partial<Record<ContactMethod, string>>;
  /** For people who joined: what they share. The details load when a recruiter opens them. */
  shares?: ContactMethod[];
  /** The recruiter's own jobs this person said they are interested in. Never part of the score. */
  interestedIn?: string[];
  fileName?: string;
  /** How they like to work. Shown to recruiters and never scored. */
  aura?: WorkStyle;
};

/**
 * What the ranking is allowed to see. Name, contact details, employer names and
 * college names are removed so they cannot influence a score.
 */
export type ScorableCandidate = {
  yearsExperience: number;
  location?: string;
  willingToRelocate?: boolean;
  roles: Omit<Role, "company">[];
  projects: Project[];
  skills: string[];
  courses: string[];
  certificates: string[];
  test?: SkillTest;
  expectedSalaryLpa?: number;
  noticeDays?: number;
  sooner?: Sooner;
};

export type RequiredSkill = {
  id: string;
  need: "must" | "nice";
  /** Essential skills remove candidates who show no sign of them. */
  essential: boolean;
};

export type Limit = "location" | "salary" | "notice";

export type JobRequirements = {
  title: string;
  family?: Family;
  skills: RequiredSkill[];
  minYears: number;
  maxYears?: number;
  location?: string;
  remote: boolean;
  maxSalaryLpa?: number;
  maxNoticeDays?: number;
  /** The joining date the job names, as "2027-03-02". It never changes the order or the score. */
  joinBy?: string;
  /** Limits that remove a candidate instead of lowering the score. */
  firmLimits: Limit[];
  /** Work described in the job, used to compare against past work. */
  description: string;
};

export type Track = "experienced" | "fresher";

export type SkillMatch = {
  id: string;
  need: "must" | "nice";
  status: "shown" | "listed" | "related" | "missing";
  credit: number;
  /** The resume line that supports the match. */
  evidence?: string;
  relatedTo?: string;
};

export type ScorePart = {
  key: "skills" | "experience" | "similarity" | "test" | "practical" | "course";
  label: string;
  weight: number;
  /** 0 to 1 before weighting. */
  value: number;
  note: string;
  /** True when the resume does not say, so half credit was given. */
  unknown: boolean;
};

export type MatchResult = {
  candidate: Candidate;
  track: Track;
  score: number;
  parts: ScorePart[];
  skills: SkillMatch[];
  /** The line of work the AI found closest to the job, when the person is close enough. */
  similarLine?: string;
};

export type Excluded = { candidate: Candidate; reasons: string[] };

export type RankedShortlist = {
  experienced: MatchResult[];
  fresher: MatchResult[];
  excluded: Excluded[];
};
