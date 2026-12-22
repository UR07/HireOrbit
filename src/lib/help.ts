export type Help = {
  question: string;
  answer: string;
  link?: { href: string; name: string };
  /** Other words people use when they ask this, including common Hindi ones. */
  words: string;
};

/** The questions on the FAQ page. The help chat answers from the same list. */
export const HELP: { group: string; items: Help[] }[] = [
  {
    group: "Staying safe",
    items: [
      { question: "A recruiter asked me for money. What should I do?", answer: "Do not pay. Recruiters here may not ask for a fee, a deposit or bank details. Report them from your Candidate page. A report about money suspends the recruiter at once, until a reviewer looks into it.", link: { href: "/candidate", name: "Open the Candidate page" }, words: "pay paying paid payment fee deposit bank upi otp rupees rs paisa paise scam scammer fraud fake cheat cheated report complain complaint suspicious" },
      { question: "How are recruiters checked?", answer: "They sign in with LinkedIn or their company email, and give the company website and a registration number or company page. A person compares all of it before they can see any real candidate.", words: "recruiter verify verified verification check genuine real trust approve approved approval pending waiting gstin cin" },
      { question: "Who can see my phone number and email?", answer: "Nobody, until an approved recruiter with a posted job opens them, and only if you chose to share them. A recruiter can open up to 30 new people a day, and you see which company opened yours.", link: { href: "/privacy", name: "Read the privacy policy" }, words: "contact details privacy private data safe secure mobile share shared hide visible" },
    ],
  },
  {
    group: "For candidates",
    items: [
      { question: "Is it only for software testing?", answer: "No. HireOrbit also reads skills in development, data analytics, design, sales, marketing, finance, HR and customer support.", words: "tech non nontech field fields roles role developer analyst industry kind type categories" },
      { question: "Which cities does it cover?", answer: "All of India. Pick your city when you make your profile. If your town is not in the list, choose the nearest city, and tick the box if you are willing to move for work.", words: "city town location india state bangalore bengaluru delhi mumbai hyderabad pune chennai kolkata remote relocate where" },
      { question: "Does it cost candidates anything?", answer: "No. HireOrbit is free for candidates.", words: "candidate price pricing charge free fees subscription jobseeker" },
      { question: "I am a fresher. Can I join?", answer: "Yes. Freshers have their own list, where projects and internships count more than years of work.", words: "freshers student graduate college internship intern experience beginner" },
      { question: "How do I make my profile?", answer: "Open the Candidate page, sign in and add your resume, or the PDF of your own LinkedIn profile. HireOrbit fills in the form, and you check it before you save.", link: { href: "/candidate", name: "Open the Candidate page" }, words: "create register signup join apply start add upload resume cv naukri job find looking candidate" },
      { question: "Do you keep my resume?", answer: "No. It is read in your browser to fill in your profile, and the file is not uploaded. We keep only the profile you check and save.", words: "store stored save saved cv file pdf upload uploaded" },
      { question: "Can I hide or delete my profile?", answer: "Yes. You can pause, replace or delete it at any time from the Candidate page.", link: { href: "/candidate", name: "Open the Candidate page" }, words: "remove pause account close edit change update deactivate deleting" },
    ],
  },
  {
    group: "For recruiters",
    items: [
      { question: "How do I post a job?", answer: "Open the Recruiter page and sign in. Paste the job description, correct anything HireOrbit read wrongly, and you see the people who fit, with the reasons.", link: { href: "/recruiter", name: "Open the Recruiter page" }, words: "recruiter hire hiring vacancy opening jd description candidates people find employer company" },
      { question: "What does it cost recruiters?", answer: "There is nothing to pay today.", words: "recruiter price pricing charge free fees subscription plan company hiring" },
      { question: "Can I try it before I am approved?", answer: "Yes. The Recruiter page has a demo with invented people that needs no sign in.", link: { href: "/recruiter", name: "Open the Recruiter page" }, words: "demo sample test trial approval pending waiting" },
      { question: "How is the score worked out?", answer: "From skills, experience, similar work and practical points such as city and notice period. Treat it as a starting point, and always read the profile yourself.", link: { href: "/how-it-works", name: "See how the points are shared" }, words: "scoring points rank ranking match matching calculated percentage algorithm ai" },
      { question: "Can I use resumes I already have?", answer: "Yes. Add them on the Recruiter page and they are ranked next to everyone else. They are read in your browser and are not saved.", words: "own import bulk upload cvs database" },
      { question: "Can one account be both a recruiter and a candidate?", answer: "No. Use a different email address for each side.", words: "both switch two sides same email" },
    ],
  },
  {
    group: "Signing in",
    items: [
      { question: "I cannot sign in. What should I do?", answer: "Candidates can use Google, LinkedIn or an email code. Recruiters use LinkedIn or a code sent to their company email. If a code does not arrive, look in your spam folder, or use a sign in button instead.", words: "login log signin password code otp google linkedin error working problem issue not arrive received stuck" },
    ],
  },
];

const EVERY = HELP.flatMap(({ items }) => items);
const IGNORED = new Set("a an and any are as at be before by can could did do does for from get give have hello help here hey hi how i if in is it its me much my need not of on one or our please should so tell than that the their them there they this to use want was we what when which who will with would you your hireorbit".split(" "));

/** Lower case words without a plural s, so "fees" and "fee" are the same word. */
function wordsOf(text: string) {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  return new Set(words.filter((word) => word.length > 1 && !IGNORED.has(word)).map((word) => (word.length > 3 ? word.replace(/(?<!s)s$/, "") : word)));
}

const KNOWN = EVERY.map((help) => ({ help, words: wordsOf(`${help.question} ${help.words}`) }));

/** The closest questions, best first: one, or two when they fit equally well. Empty when nothing fits. */
export function findHelp(text: string): Help[] {
  const asked = [...wordsOf(text)];
  // A word that belongs to few questions says more than one that belongs to many.
  const weight = (word: string) => 1 / KNOWN.filter(({ words }) => words.has(word)).length;
  const scored = KNOWN.map(({ help, words }) => ({ help, score: asked.reduce((sum, word) => sum + (words.has(word) ? weight(word) : 0), 0) }));
  const best = Math.max(...scored.map(({ score }) => score));
  if (best === 0) return [];
  return scored.filter(({ score }) => score > best - 0.001).slice(0, 2).map(({ help }) => help);
}
