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
      { question: "Is it only for software testing?", answer: "No. It covers tech and non tech jobs, from software, data and design to sales, finance, HR, teaching, nursing, hotels, construction and skilled trades. Recruiters type a job role, pick from more than 1,000 suggested titles, or paste their own description.", words: "tech non nontech field fields roles role developer analyst industry kind type categories" },
      { question: "Which cities does it cover?", answer: "All of India. Pick your city when you make your profile. If your town is not in the list, choose the nearest city, and tick the box if you are willing to move for work.", words: "city town location india state bangalore bengaluru delhi mumbai hyderabad pune chennai kolkata remote relocate where" },
      { question: "Does it cost candidates anything?", answer: "No. HireOrbit is free for candidates.", words: "candidate price pricing charge free fees subscription jobseeker" },
      { question: "I am a fresher. Can I join?", answer: "Yes. Freshers have their own list, where projects and internships count more than years of work.", words: "freshers student graduate college internship intern experience beginner" },
      { question: "Where can I see open jobs?", answer: "On the Jobs page, without signing in. Every company there was checked by a person. If you like a job, press “I am interested”. The company then sees your profile and that you want the job.", link: { href: "/jobs", name: "See open jobs" }, words: "browse openings vacancies list search interested interest answer applying application" },
      { question: "How do I make my profile?", answer: "Open the Candidate page, sign in and add your resume, or the PDF of your own LinkedIn profile. HireOrbit fills in the form, and you check it before you save.", link: { href: "/candidate", name: "Open the Candidate page" }, words: "create register signup join apply start add upload resume cv naukri job find looking candidate" },
      { question: "Why do you ask how I like to work?", answer: "So a recruiter gets a feel for you: with many people or on your own, at a calm pace or in a rush. You can add three words people use for you. Approved recruiters see it beside your name. It is optional, it never changes your score, and you can change it on the Candidate page.", link: { href: "/candidate", name: "Open the Candidate page" }, words: "style words personality light calm rush" },
      { question: "Why do you ask when I could start?", answer: "Many people in India serve 30 to 90 days of notice, and jobs are lost when that comes up at the end. Give your days of notice, or your last working day if you have resigned, and recruiters see the date you could start beside your name. Open jobs that say so show how long they can wait. You can change it any time on the Candidate page.", link: { href: "/candidate", name: "Open the Candidate page" }, words: "notice period joining date days serving immediate joiner resigned last working day" },
      { question: "What if my notice can be bought out?", answer: "Say so under your date, or say that your employer may let you go sooner, and in how many days you could start then. Recruiters see it as a maybe beside your usual date, never as a promise. Who pays for a buy out is between you and the company. HireOrbit never asks you for money.", link: { href: "/candidate", name: "Open the Candidate page" }, words: "buyout buy out bought shorten shorter early release negotiable leave sooner notice" },
      { question: "Will you send me emails?", answer: "Only when an approved company opens your contact details. You can turn these emails off on the Candidate page.", link: { href: "/candidate", name: "Open the Candidate page" }, words: "mail mails notification notifications notify alert alerts unsubscribe spam inbox" },
      { question: "Do you keep my resume?", answer: "No. It is read in your browser to fill in your profile, and the file is not uploaded. We keep only the profile you check and save.", words: "store stored save saved cv file pdf upload uploaded" },
      { question: "Can I hide or delete my profile?", answer: "Yes. You can pause, replace or delete it at any time from the Candidate page.", link: { href: "/candidate", name: "Open the Candidate page" }, words: "remove pause account close edit change update deactivate deleting" },
    ],
  },
  {
    group: "For recruiters",
    items: [
      { question: "How do I post a job?", answer: "Open the Recruiter page and sign in. Choose Tech or Non tech and a role, or paste your own job description. Correct anything HireOrbit read wrongly, and you see the people who fit, with the reasons. Once your company is approved, the job also gets a public page for up to 60 days.", link: { href: "/recruiter", name: "Open the Recruiter page" }, words: "recruiter hire hiring vacancy opening jd description candidates people find employer company developer staff" },
      { question: "What does it cost recruiters?", answer: "There is nothing to pay today.", words: "recruiter price pricing charge free fees subscription plan company hiring" },
      { question: "Can I try it before I am approved?", answer: "Yes. The Recruiter page has a demo with invented people that needs no sign in.", link: { href: "/recruiter", name: "Open the Recruiter page" }, words: "demo sample test trial approval pending waiting" },
      { question: "How is the score worked out?", answer: "From skills, experience, similar work and practical points such as city and notice period. AI matching compares what the work means, so people who use other words are found too. Treat it as a starting point, and always read the profile yourself.", link: { href: "/how-it-works", name: "See how the points are shared" }, words: "scoring points rank ranking match matching calculated percentage algorithm" },
      { question: "What does the hire by date do?", answer: "It colours the list. People who can start by that day are yellow, striped ones could make it only if their notice is bought out or shortened, and grey ones start later. You can choose to see only people who can join by then. The date never changes the order or the score. Pick it before you post a job, and candidates read it there too.", link: { href: "/recruiter", name: "Open the Recruiter page" }, words: "needed by joining slider timeline yellow grey striped marigold colour color late date" },
      { question: "How does HireOrbit use AI?", answer: "An AI model compares the work in a profile with the work in the job, so the same work in other words still counts. It runs in your browser, so profiles are not sent to an AI company. It suggests people and never rejects anyone.", link: { href: "/privacy", name: "Read how AI is used" }, words: "hireorbit use ai artificial intelligence machine learning model meaning smart training data" },
      { question: "Can I use resumes I already have?", answer: "Yes. Add them on the Recruiter page and they are ranked next to everyone else. They are read in your browser and are not saved.", words: "own import bulk upload cvs database" },
      { question: "Can one account be both a recruiter and a candidate?", answer: "No. While you are signed in on one side, HireOrbit always opens your own page. Sign out first, then use a different email address.", words: "both switch two sides same email" },
    ],
  },
  {
    group: "Signing in",
    items: [
      { question: "I cannot sign in. What should I do?", answer: "If you are looking for a job, press the Google or LinkedIn button on the Candidate page. If you are hiring, press the LinkedIn button on the Recruiter page. If you asked for an email code and it has not come, look in your spam folder.", words: "login log signin password code otp google linkedin error working problem issue not arrive received stuck" },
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

export type Reply = { text?: string; answers: Help[]; showTopics?: boolean; showContact?: boolean };

const GREETING = /^\W*(hi+|hello|hey|namaste|good (morning|afternoon|evening))\b/i;
const THANKS = /\b(thanks?|thank you|thx|dhanyavaad|shukriya)\b/i;
const WANTS_SUPPORT = /\b(human|agent|representative|customer care|support team|contact support|(talk|speak|chat) (to|with))\b/i;
const NOT_SOLVED = /\bstill\b|\b(did ?n[o']?t|does ?n[o']?t|not) (help|solve|fix)|\bnot (helpful|solved|fixed|resolved)\b|\b(useless|unresolved)\b/i;
const CONFUSED = /\b(did ?n[o']?t|do ?n[o']?t|did not|do not|can ?n?[o']?t|not) (understand|understood|get it|follow)|\b(confus\w*|unclear|not clear|samajh)\b/i;

/** What the chat says back. It always gives the person a next step. */
export function replyTo(text: string): Reply {
  if (WANTS_SUPPORT.test(text)) return { text: "Of course. Please email HireOrbit support and tell us what you need help with.", answers: [], showContact: true };
  if (NOT_SOLVED.test(text)) return { text: "I am sorry this is not solved yet. Please send the details to HireOrbit support, and we will look into it for you.", answers: [], showContact: true };
  const answers = findHelp(text);
  if (answers.length > 0) return { answers };
  if (CONFUSED.test(text)) return { text: "I am sorry that was not clear. Please choose the topic closest to your question, or contact HireOrbit support and we will guide you.", answers: [], showTopics: true, showContact: true };
  if (THANKS.test(text)) return { text: "You are welcome! Is there anything else I can help you with?", answers: [] };
  if (GREETING.test(text)) return { text: "Hello! Please type your question, or choose a topic below.", answers: [], showTopics: true };
  return { text: "Thank you for your question. Our support can help you best with this one. Please send us the details by email, or choose a topic below.", answers: [], showTopics: true, showContact: true };
}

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
