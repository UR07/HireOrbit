import type { Family } from "./types";

export type Skill = {
  id: string;
  name: string;
  family: Family | "general";
  aliases: string[];
  /** Aliases that are also ordinary words, so capital letters must match. */
  exactCase?: string[];
  /** Skills that partly transfer, with a strength from 0 to 1. */
  related?: Record<string, number>;
};

type Row = [
  id: string,
  name: string,
  family: Skill["family"],
  aliases: string[],
  related?: Record<string, number>,
  exactCase?: string[],
];

const rows: Row[] = [
  // Testing
  ["selenium", "Selenium", "testing", ["selenium", "selenium webdriver"], { playwright: 0.8, cypress: 0.7, webdriverio: 0.9 }],
  ["playwright", "Playwright", "testing", ["playwright"], { selenium: 0.8, cypress: 0.8, webdriverio: 0.7 }],
  ["cypress", "Cypress", "testing", ["cypress", "cypress.io"], { playwright: 0.8, selenium: 0.7 }],
  ["webdriverio", "WebdriverIO", "testing", ["webdriverio", "wdio"], { selenium: 0.9, playwright: 0.7 }],
  ["appium", "Appium", "testing", ["appium"], { selenium: 0.5, "mobile-testing": 0.7 }],
  ["mobile-testing", "Mobile testing", "testing", ["mobile testing", "mobile app testing", "mobile automation"], { appium: 0.8 }],
  ["test-automation", "Test automation", "testing", ["test automation", "automation testing", "automated testing", "automated tests", "qa automation", "automation framework", "automation frameworks", "automation scripts", "automated regression"], { selenium: 0.9, playwright: 0.9, cypress: 0.9, webdriverio: 0.9, appium: 0.8 }],
  ["manual-testing", "Manual testing", "testing", ["manual testing", "functional testing", "exploratory testing", "manual test cases"], { "test-design": 0.6 }],
  ["test-design", "Test case design", "testing", ["test case design", "test cases", "test plans", "test planning", "test scenarios", "test strategy"], { "manual-testing": 0.6 }],
  ["regression-testing", "Regression testing", "testing", ["regression testing", "regression suite", "regression tests", "regression pack", "automated regression"], { "manual-testing": 0.4, "test-automation": 0.5 }],
  ["api-testing", "API testing", "testing", ["api testing", "api tests", "api automation", "rest assured", "restassured", "web services testing", "postman"], { "rest-api": 0.4 }],
  ["postman", "Postman", "testing", ["postman"], { "api-testing": 0.6 }],
  ["rest-assured", "REST Assured", "testing", ["rest assured", "restassured", "rest-assured"], { "api-testing": 0.6, postman: 0.5 }],
  ["performance-testing", "Performance testing", "testing", ["performance testing", "load testing", "stress testing", "jmeter", "k6", "gatling", "loadrunner"]],
  ["jmeter", "JMeter", "testing", ["jmeter"], { "performance-testing": 0.7 }],
  ["bdd", "BDD and Cucumber", "testing", ["bdd", "cucumber", "gherkin", "behaviour driven development", "behavior driven development", "specflow"]],
  ["testng", "TestNG or JUnit", "testing", ["testng", "junit", "junit5"], { pytest: 0.5 }],
  ["pytest", "pytest", "testing", ["pytest"], { testng: 0.5, python: 0.4 }],
  ["jira", "Jira", "general", ["jira"], {}],
  ["agile", "Agile", "general", ["agile", "scrum", "sprint planning", "kanban"], { jira: 0.4 }],
  // Engineering
  ["java", "Java", "engineering", ["java", "core java", "java 8", "java 17"], { kotlin: 0.6, "spring-boot": 0.8, csharp: 0.4 }],
  ["kotlin", "Kotlin", "engineering", ["kotlin"], { java: 0.6 }],
  ["spring-boot", "Spring Boot", "engineering", ["spring boot", "springboot", "spring framework", "spring mvc"], { java: 0.4 }],
  ["python", "Python", "engineering", ["python", "python3"], { django: 0.8, fastapi: 0.8, pandas: 0.7 }],
  ["django", "Django", "engineering", ["django"], { fastapi: 0.6, python: 0.4 }],
  ["fastapi", "FastAPI or Flask", "engineering", ["fastapi", "flask"], { django: 0.6, python: 0.4 }],
  ["javascript", "JavaScript", "engineering", ["javascript", "es6"], { typescript: 0.9, react: 0.7, nodejs: 0.7 }],
  ["typescript", "TypeScript", "engineering", ["typescript"], { javascript: 0.6, angular: 0.7 }],
  ["react", "React", "engineering", ["react", "react.js", "reactjs"], { nextjs: 0.9, "react-native": 0.6, angular: 0.4, vue: 0.5 }],
  ["nextjs", "Next.js", "engineering", ["next.js", "nextjs"], { react: 0.6 }],
  ["react-native", "React Native", "engineering", ["react native"], { react: 0.5, flutter: 0.4 }],
  ["flutter", "Flutter", "engineering", ["flutter"], { "react-native": 0.4 }],
  ["angular", "Angular", "engineering", ["angular", "angularjs"], { react: 0.4, typescript: 0.3 }],
  ["vue", "Vue", "engineering", ["vue", "vue.js", "vuejs"], { react: 0.5 }],
  ["nodejs", "Node.js", "engineering", ["node.js", "nodejs", "node js", "express.js", "expressjs", "nestjs"], { javascript: 0.5 }],
  ["csharp", "C# and .NET", "engineering", ["c#", ".net", "asp.net", "dotnet"], { java: 0.4 }],
  ["cpp", "C++", "engineering", ["c++"]],
  ["golang", "Go", "engineering", ["golang", "go lang"]],
  ["php", "PHP", "engineering", ["php", "laravel"]],
  ["html-css", "HTML and CSS", "engineering", ["html", "css", "html5", "css3", "tailwind", "tailwind css"], { react: 0.5 }],
  ["rest-api", "REST APIs", "engineering", ["rest api", "rest apis", "restful", "restful apis", "api development", "web services"], { "spring-boot": 0.7, fastapi: 0.7, django: 0.6, nodejs: 0.6, "api-testing": 0.4 }],
  ["microservices", "Microservices", "engineering", ["microservices", "microservice"], { "spring-boot": 0.4, kubernetes: 0.4 }],
  ["sql", "SQL", "data", ["sql", "mysql", "postgresql", "postgres", "sql server", "oracle db", "pl/sql"], { mongodb: 0.3 }],
  ["mongodb", "MongoDB", "engineering", ["mongodb", "mongo"], { sql: 0.3 }],
  ["git", "Git", "engineering", ["git", "github", "gitlab", "bitbucket"]],
  ["ci-cd", "CI/CD", "engineering", ["ci/cd", "ci cd", "continuous integration", "continuous delivery", "jenkins", "github actions", "gitlab ci", "azure devops", "circleci"], { git: 0.2 }],
  ["jenkins", "Jenkins", "engineering", ["jenkins"], { "ci-cd": 0.7 }],
  ["docker", "Docker", "engineering", ["docker", "containers", "containerisation"], { kubernetes: 0.8 }],
  ["kubernetes", "Kubernetes", "engineering", ["kubernetes", "k8s", "eks", "aks", "gke"], { docker: 0.5 }],
  ["aws", "AWS", "engineering", ["aws", "amazon web services", "ec2", "aws lambda"], { azure: 0.6, gcp: 0.6 }],
  ["azure", "Azure", "engineering", ["azure"], { aws: 0.6, gcp: 0.6 }],
  ["gcp", "Google Cloud", "engineering", ["gcp", "google cloud"], { aws: 0.6, azure: 0.6 }],
  ["terraform", "Terraform", "engineering", ["terraform"]],
  ["linux", "Linux", "engineering", ["linux", "unix", "shell scripting", "bash"]],
  // Data
  ["excel", "Excel", "data", ["ms excel", "microsoft excel", "advanced excel", "excel sheets", "google sheets", "pivot tables"], {}, ["Excel"]],
  ["power-bi", "Power BI", "data", ["power bi", "powerbi"], { tableau: 0.7 }],
  ["tableau", "Tableau", "data", ["tableau"], { "power-bi": 0.7 }],
  ["pandas", "pandas", "data", ["pandas", "numpy"], { python: 0.4 }],
  ["machine-learning", "Machine learning", "data", ["machine learning", "deep learning", "scikit-learn", "sklearn", "tensorflow", "pytorch"]],
  ["data-analysis", "Data analysis", "data", ["data analysis", "data analytics", "data analyst", "analysed data", "analyzed data"], { sql: 0.4, pandas: 0.6, excel: 0.4 }],
  ["etl", "Data pipelines", "data", ["etl", "data pipeline", "data pipelines", "airflow", "dbt"]],
  // Design
  ["figma", "Figma", "design", ["figma"], { "adobe-xd": 0.8 }],
  ["adobe-xd", "Adobe XD", "design", ["adobe xd", "sketch app"], { figma: 0.8 }],
  ["photoshop", "Photoshop", "design", ["photoshop", "adobe photoshop"], { illustrator: 0.6 }],
  ["illustrator", "Illustrator", "design", ["adobe illustrator"], { photoshop: 0.5 }, ["Illustrator"]],
  ["user-research", "User research", "design", ["user research", "usability testing", "user interviews", "usability tests"]],
  ["wireframing", "Wireframes and prototypes", "design", ["wireframes", "wireframing", "prototyping", "prototypes"], { figma: 0.6 }],
  // Sales
  ["lead-generation", "Lead generation", "sales", ["lead generation", "generating leads", "generated leads", "prospecting", "qualified leads"], { "cold-calling": 0.6 }],
  ["cold-calling", "Cold calling", "sales", ["cold calling", "cold calls", "outbound calls", "outbound calling", "telecalling", "telesales"], { "lead-generation": 0.5 }],
  ["b2b-sales", "B2B sales", "sales", ["b2b sales", "enterprise sales", "corporate sales", "saas sales", "b2b"], { "field-sales": 0.5, "inside-sales": 0.7 }],
  ["field-sales", "Field sales", "sales", ["field sales", "direct sales", "channel sales", "territory management"], { "b2b-sales": 0.5 }],
  ["inside-sales", "Inside sales", "sales", ["inside sales"], { "cold-calling": 0.6, "b2b-sales": 0.6 }],
  ["negotiation", "Negotiation", "sales", ["negotiation", "negotiated", "negotiating", "closing deals", "closed deals"]],
  ["sales-targets", "Meeting sales targets", "sales", ["sales targets", "monthly targets", "quarterly targets", "sales target", "quota"], { "b2b-sales": 0.5 }],
  ["crm", "CRM tools", "sales", ["crm", "salesforce", "hubspot", "zoho crm", "leadsquared", "freshsales"]],
  ["account-management", "Account management", "sales", ["account management", "key accounts", "client relationship", "client relationships", "renewals"], { "customer-service": 0.4 }],
  // Support
  ["customer-service", "Customer service", "support", ["customer service", "customer support", "customer care", "customer queries", "client support", "customer success"], { "ticketing": 0.6, "complaint-handling": 0.7 }],
  ["ticketing", "Support ticket tools", "support", ["zendesk", "freshdesk", "ticketing", "ticketing tool", "ticketing tools", "ticketing system", "support tickets", "intercom", "servicenow"], { "customer-service": 0.4 }],
  ["complaint-handling", "Complaint handling", "support", ["complaint handling", "complaints", "escalations", "escalation handling", "issue resolution"], { "customer-service": 0.6 }],
  ["voice-support", "Phone support", "support", ["voice process", "voice support", "inbound calls", "phone support", "call centre", "call center", "bpo"], { "customer-service": 0.6, "cold-calling": 0.4 }],
  ["chat-support", "Chat and email support", "support", ["chat support", "email support", "live chat", "chat process", "non voice process"], { "customer-service": 0.6, ticketing: 0.5 }],
  // Marketing
  ["seo", "SEO", "marketing", ["seo", "search engine optimisation", "search engine optimization"]],
  ["google-ads", "Paid advertising", "marketing", ["google ads", "adwords", "facebook ads", "meta ads", "ppc", "paid campaigns", "performance marketing"]],
  ["social-media", "Social media marketing", "marketing", ["social media", "social media marketing", "instagram", "community management"], { "content-writing": 0.4 }],
  ["content-writing", "Content writing", "marketing", ["content writing", "copywriting", "blog posts", "content creation"], { "social-media": 0.4 }],
  ["google-analytics", "Google Analytics", "marketing", ["google analytics", "ga4"]],
  ["email-marketing", "Email marketing", "marketing", ["email marketing", "mailchimp", "email campaigns"]],
  // Finance
  ["accounting", "Accounting", "finance", ["accounting", "bookkeeping", "ledger", "general ledger", "journal entries"], { tally: 0.7 }],
  ["tally", "Tally", "finance", ["tally", "tally erp", "tally prime", "tallyprime"], { accounting: 0.3, sap: 0.4 }],
  ["gst", "GST", "finance", ["gst", "gst returns", "gst filing", "indirect tax"], { tds: 0.5 }],
  ["tds", "TDS", "finance", ["tds", "tds returns"], { gst: 0.5 }],
  ["reconciliation", "Bank reconciliation", "finance", ["bank reconciliation", "reconciliation", "reconciliations", "reconciled"], { accounting: 0.5 }],
  ["accounts-payable", "Payables and receivables", "finance", ["accounts payable", "accounts receivable", "invoicing", "invoice processing", "vendor payments"], { accounting: 0.5 }],
  ["sap", "SAP", "finance", [], { tally: 0.4 }, ["SAP"]],
  ["financial-reporting", "Financial reporting", "finance", ["financial reporting", "financial statements", "balance sheet", "mis reports", "month end close"], { accounting: 0.5 }],
  // HR
  ["recruitment", "Recruitment", "hr", ["talent acquisition", "end to end recruitment", "hiring process", "sourcing candidates", "screening resumes"], {}, ["Recruitment"]],
  ["payroll", "Payroll", "hr", ["payroll", "payroll processing"]],
  ["onboarding", "Employee onboarding", "hr", ["employee onboarding", "onboarding employees", "new joiner onboarding"]],
  ["hr-compliance", "HR compliance", "hr", ["labour law", "labor law", "epf", "esic", "statutory compliance"], { payroll: 0.4 }],
  // Languages people work in
  ["english", "English", "general", ["english"]],
  ["hindi", "Hindi", "general", ["hindi"]],
  ["kannada", "Kannada", "general", ["kannada"]],
  ["tamil", "Tamil", "general", ["tamil"]],
  ["telugu", "Telugu", "general", ["telugu"]],
];

export const SKILLS: Skill[] = rows.map(([id, name, family, aliases, related, exactCase]) => ({
  id,
  name,
  family,
  aliases,
  related,
  exactCase,
}));

const byId = new Map(SKILLS.map((skill) => [skill.id, skill]));

export function getSkill(id: string): Skill {
  const skill = byId.get(id);
  if (!skill) throw new Error(`Unknown skill: ${id}`);
  return skill;
}

function pattern(aliases: string[], flags: string): RegExp | undefined {
  if (aliases.length === 0) return undefined;
  const body = [...aliases]
    .sort((a, b) => b.length - a.length)
    .map((alias) => alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "[\\s-]+"))
    .join("|");
  // A following dot is allowed only when it ends a sentence, so "Node" never matches "Node.js".
  return new RegExp(`(?<![\\p{L}\\p{N}+#.])(?:${body})(?![\\p{L}\\p{N}+#]|\\.[\\p{L}\\p{N}])`, flags);
}

const patterns = SKILLS.map((skill) => ({
  id: skill.id,
  anyCase: pattern(skill.aliases, "iu"),
  exactCase: pattern(skill.exactCase ?? [], "u"),
}));

/** Every known skill mentioned in the text. */
export function findSkills(text: string): string[] {
  // "React Native" on its own should not also count as React for the web.
  const withoutNative = text.replace(/react[\s-]+native/gi, " ");
  return patterns
    .filter(({ id, anyCase, exactCase }) => {
      const source = id === "react" ? withoutNative : text;
      return anyCase?.test(source) || exactCase?.test(source);
    })
    .map(({ id }) => id);
}

/** Where a skill is named in a line, as start and end positions. */
export function locateSkill(id: string, text: string): [number, number] | undefined {
  const entry = patterns.find((candidate) => candidate.id === id);
  const match = entry?.anyCase?.exec(text) ?? entry?.exactCase?.exec(text);
  return match ? [match.index, match.index + match[0].length] : undefined;
}
