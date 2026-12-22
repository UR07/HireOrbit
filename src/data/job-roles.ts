import { getSkill } from "@/lib/matching/skills";

export type JobKind = "tech" | "nontech";
/** Title, main work, must have skills, nice to have skills, and years when they differ from 0 to 3. */
export type JobRole = [title: string, work: string, must: string, nice: string, years?: string];

export const KIND_NAMES: Record<JobKind, string> = { tech: "Tech", nontech: "Non tech" };

/** Skills are the ids from skills.ts, separated by spaces. */
export const JOB_ROLES: Record<JobKind, { group: string; roles: JobRole[] }[]> = {
  tech: [
    { group: "Testing", roles: [
      ["QA automation engineer", "Build and maintain automated tests for every release", "selenium java api-testing test-automation sql", "playwright jenkins"],
      ["Manual tester", "Write test cases, run them and report defects clearly", "manual-testing test-design regression-testing jira", "sql postman"],
      ["SDET", "Write test frameworks in code and run them in the release pipeline", "java selenium api-testing ci-cd", "playwright docker", "2 to 6"],
      ["API tester", "Test services and check data before each release", "api-testing postman sql", "rest-assured java"],
      ["Mobile app tester", "Test Android and iPhone apps on real devices", "mobile-testing manual-testing test-design", "appium"],
      ["Performance test engineer", "Find slow parts of the product under heavy load", "performance-testing jmeter sql", "linux aws", "2 to 6"],
      ["QA lead", "Plan testing, guide the team and decide when a release is ready", "test-automation test-design regression-testing agile", "selenium api-testing", "6 to 10"],
    ] },
    { group: "Software development", roles: [
      ["Frontend developer", "Build fast web pages that work on every screen", "react javascript html-css git", "typescript nextjs"],
      ["Backend developer", "Build and run the services behind the product", "nodejs rest-api sql git", "docker aws"],
      ["Full stack developer", "Build features from the database to the screen", "react nodejs sql git", "typescript docker"],
      ["Java developer", "Build services used by thousands of people a day", "java spring-boot sql rest-api", "microservices docker"],
      ["Python developer", "Build web services and tools", "python django sql rest-api", "docker aws"],
      ["Dot net developer", "Build and maintain business applications", "csharp sql rest-api git", "azure angular"],
      ["PHP developer", "Build and maintain websites", "php sql javascript html-css", "git"],
      ["Golang developer", "Build fast services that handle many requests", "golang rest-api sql docker", "kubernetes"],
      ["Angular developer", "Build web applications for business users", "angular typescript html-css git", "rest-api"],
      ["Android developer", "Build and publish our Android app", "android kotlin rest-api git", "java"],
      ["iOS developer", "Build and publish our iPhone app", "ios rest-api git", "react-native"],
      ["Flutter developer", "Build one app for Android and iPhone", "flutter rest-api git", "android ios"],
      ["React Native developer", "Build one app for Android and iPhone", "react-native javascript rest-api git", "typescript"],
      ["Game developer", "Build and polish mobile games", "game-development csharp git", "cpp"],
      ["Embedded software engineer", "Write software that runs on our devices", "embedded cpp linux", "python"],
      ["Salesforce developer", "Build and maintain our Salesforce setup", "salesforce-development crm sql", "javascript"],
      ["SAP ABAP developer", "Build reports and changes in SAP", "abap sap sql", "financial-reporting"],
    ] },
    { group: "Data and AI", roles: [
      ["Data analyst", "Turn data into answers the business can use", "sql excel power-bi data-analysis", "python tableau"],
      ["Business analyst", "Find out what the business needs and write it down clearly", "requirement-gathering stakeholder-management excel sql", "power-bi jira"],
      ["Data engineer", "Build the pipelines that bring data together", "python sql etl spark", "aws data-warehousing"],
      ["Data scientist", "Build models that predict and explain", "python machine-learning statistics sql", "pandas generative-ai"],
      ["Machine learning engineer", "Train models and run them in production", "python machine-learning docker", "aws generative-ai"],
      ["AI engineer", "Build features on top of large language models", "python generative-ai rest-api", "machine-learning docker"],
      ["BI developer", "Build dashboards people use every day", "power-bi sql data-warehousing", "tableau etl"],
      ["MIS executive", "Prepare daily and monthly reports", "excel data-analysis ms-office", "sql power-bi"],
    ] },
    { group: "Cloud, networks and security", roles: [
      ["DevOps engineer", "Automate releases and keep systems running", "aws docker kubernetes ci-cd linux", "terraform python"],
      ["Cloud engineer", "Set up and look after our cloud systems", "aws linux terraform", "azure docker"],
      ["Site reliability engineer", "Keep the product fast and available", "linux kubernetes aws python", "terraform", "2 to 6"],
      ["Network administrator", "Keep office and data centre networks running", "networking linux", "cybersecurity"],
      ["System administrator", "Look after servers, users and backups", "linux it-support networking", "aws"],
      ["Cyber security analyst", "Watch for attacks and close weak points", "cybersecurity networking linux", "python"],
      ["Database administrator", "Keep databases fast, safe and backed up", "database-admin sql linux", "aws"],
      ["IT support engineer", "Solve hardware, software and login problems for staff", "it-support networking ticketing", "linux"],
    ] },
    { group: "Product and design", roles: [
      ["UI UX designer", "Design screens that are easy to use", "figma wireframing user-research", "photoshop"],
      ["Product manager", "Decide what to build next and why", "product-roadmap stakeholder-management data-analysis", "agile user-research", "3 to 8"],
      ["Project manager", "Deliver projects on time and within budget", "project-planning stakeholder-management agile", "jira", "4 to 10"],
      ["Scrum master", "Help the team plan and deliver every sprint", "agile jira stakeholder-management", "project-planning", "3 to 8"],
    ] },
  ],
  nontech: [
    { group: "Sales", roles: [
      ["Business development executive", "Find new customers and close deals", "lead-generation cold-calling negotiation crm", "b2b-sales"],
      ["Field sales executive", "Meet customers in your area and close sales", "field-sales sales-targets negotiation", "driving"],
      ["Inside sales executive", "Sell over the phone and by video call", "inside-sales cold-calling crm", "english"],
      ["Telecaller", "Call customers, explain the offer and note the result", "cold-calling english", "hindi crm"],
      ["Retail sales associate", "Help customers in the store and handle billing", "retail-sales customer-service", "inventory"],
      ["Key account manager", "Look after our biggest customers", "account-management negotiation sales-targets", "crm", "3 to 7"],
      ["Property consultant", "Show homes to buyers and close sales", "property-sales negotiation lead-generation", "crm"],
      ["Insurance advisor", "Explain insurance plans and help people choose", "insurance-sales lead-generation", "customer-service"],
      ["Medical representative", "Meet doctors and chemists and explain our medicines", "medical-sales sales-targets", "field-sales"],
      ["Sales manager", "Lead the sales team to its targets", "sales-targets b2b-sales crm negotiation", "account-management", "5 to 10"],
    ] },
    { group: "Customer support", roles: [
      ["Customer support executive", "Answer customers by phone, chat and email", "customer-service chat-support english", "ticketing hindi"],
      ["Customer support executive, phone", "Answer customer calls and solve problems", "voice-support customer-service english", "hindi"],
      ["Customer success executive", "Help customers get value and renew", "customer-service account-management crm", "excel"],
      ["Customer support team lead", "Guide the team and handle difficult cases", "customer-service complaint-handling ticketing", "training", "3 to 7"],
    ] },
    { group: "Marketing and media", roles: [
      ["Digital marketing executive", "Run campaigns that bring in customers", "seo google-ads social-media google-analytics", "email-marketing"],
      ["SEO executive", "Bring more visitors from search", "seo google-analytics content-writing", "excel"],
      ["Social media executive", "Plan and publish posts and reply to followers", "social-media content-writing", "photoshop video-editing"],
      ["Content writer", "Write clear articles, pages and posts", "content-writing english", "seo"],
      ["Graphic designer", "Design posts, banners and brochures", "photoshop illustrator", "figma video-editing"],
      ["Video editor", "Edit videos for social media and adverts", "video-editing", "photoshop social-media"],
      ["Brand manager", "Plan how people see and remember our brand", "brand-management social-media", "google-ads public-relations", "4 to 8"],
      ["Public relations executive", "Work with the press and prepare announcements", "public-relations content-writing english", "event-management"],
      ["Event coordinator", "Plan events and run them on the day", "event-management procurement", "public-relations"],
    ] },
    { group: "Finance and banking", roles: [
      ["Accountant", "Keep the books and close each month", "accounting tally gst reconciliation", "tds excel"],
      ["Accounts executive", "Prepare invoices, payments and tax returns", "tally gst tds excel", "accounts-payable"],
      ["Tax executive", "Prepare and file tax returns", "income-tax gst tds", "auditing"],
      ["Audit executive", "Check accounts and write audit reports", "auditing accounting excel", "income-tax"],
      ["Financial analyst", "Build budgets, forecasts and reports", "financial-modelling excel financial-reporting", "power-bi"],
      ["Bank relationship officer", "Help customers with accounts and loans", "banking customer-service sales-targets", "english"],
      ["Loan officer", "Check loan applications and documents", "credit-analysis banking", "excel"],
      ["Finance manager", "Lead accounts, budgets and reporting", "financial-reporting accounting gst", "financial-modelling sap", "6 to 12"],
    ] },
    { group: "Human resources", roles: [
      ["HR executive", "Look after joining, records and staff questions", "onboarding payroll employee-relations", "hr-compliance excel"],
      ["Recruiter", "Find, screen and hire people", "recruitment excel", "onboarding"],
      ["Payroll executive", "Pay everyone correctly and on time", "payroll hr-compliance excel", "tds"],
      ["Training coordinator", "Plan and run training for staff", "training ms-office", "employee-relations"],
      ["HR manager", "Lead hiring, policy and staff relations", "employee-relations recruitment hr-compliance", "payroll training", "6 to 12"],
    ] },
    { group: "Operations and logistics", roles: [
      ["Operations executive", "Keep daily work on time and fix delays", "process-improvement excel", "procurement inventory"],
      ["Operations manager", "Run daily operations and improve them", "process-improvement inventory procurement", "project-planning", "5 to 10"],
      ["Logistics executive", "Plan dispatch and track every delivery", "logistics excel", "supply-chain"],
      ["Supply chain executive", "Balance demand, stock and deliveries", "supply-chain inventory logistics", "sap excel"],
      ["Purchase executive", "Compare suppliers and place orders", "procurement negotiation excel", "sap"],
      ["Warehouse supervisor", "Run receiving, storage and dispatch", "warehouse-operations inventory", "safety"],
      ["Store manager", "Run the shop, the stock and the team", "retail-sales inventory customer-service", "sales-targets", "3 to 8"],
      ["Quality control inspector", "Check products and record defects", "quality-control", "process-improvement"],
      ["Safety officer", "Keep the site safe and train staff", "safety training", "quality-control"],
      ["Delivery executive", "Deliver orders safely and on time", "driving", "customer-service"],
      ["Driver", "Drive safely and look after the vehicle", "driving", "hindi"],
    ] },
    { group: "Office and administration", roles: [
      ["Office administrator", "Keep the office running every day", "office-admin ms-office", "procurement"],
      ["Receptionist", "Welcome visitors and answer calls", "front-desk english ms-office", "calendar-travel"],
      ["Executive assistant", "Manage meetings, travel and follow up", "calendar-travel ms-office english", "office-admin"],
      ["Data entry operator", "Enter and check records accurately", "data-entry excel", "ms-office"],
      ["Back office executive", "Process documents and update records", "data-entry ms-office excel", "english"],
    ] },
    { group: "Legal", roles: [
      ["Legal executive", "Draft and review contracts", "contract-drafting legal-research", "company-law"],
      ["Advocate", "Prepare cases and appear in court", "litigation legal-research contract-drafting", "english"],
      ["Company secretary", "Handle board meetings and company filings", "company-law contract-drafting", "legal-research"],
      ["Compliance officer", "Make sure the company follows the rules", "company-law auditing", "legal-research", "3 to 8"],
    ] },
    { group: "Education", roles: [
      ["School teacher", "Teach classes and help each student improve", "teaching lesson-planning student-assessment", "english"],
      ["Nursery teacher", "Care for and teach young children", "early-childhood teaching", "lesson-planning"],
      ["Online tutor", "Teach live classes on the internet", "teaching student-assessment", "english"],
      ["College lecturer", "Teach and guide degree students", "teaching lesson-planning student-assessment", "english", "2 to 8"],
      ["Academic counsellor", "Help students choose the right course", "counselling english", "crm"],
    ] },
    { group: "Healthcare", roles: [
      ["Staff nurse", "Care for patients on the ward", "nursing patient-care", "english"],
      ["Pharmacist", "Give out medicines and explain how to take them", "pharmacy", "inventory"],
      ["Lab technician", "Collect samples and run tests", "lab-testing", "data-entry"],
      ["Physiotherapist", "Help patients move and recover", "physiotherapy patient-care", "english"],
      ["Medical coder", "Turn medical records into billing codes", "medical-coding english", "excel"],
      ["Hospital administrator", "Run daily hospital services", "office-admin patient-care", "front-desk", "3 to 8"],
    ] },
    { group: "Hotels, food and travel", roles: [
      ["Chef", "Prepare dishes and run the kitchen", "cooking food-safety", "inventory"],
      ["Restaurant server", "Take orders and look after guests", "table-service guest-service", "english"],
      ["Hotel front desk executive", "Check guests in and solve their problems", "guest-service front-desk english", "ms-office"],
      ["Housekeeping supervisor", "Keep rooms and public areas clean", "housekeeping", "training inventory"],
      ["Restaurant manager", "Run the restaurant and its team", "guest-service food-safety inventory", "table-service", "4 to 8"],
      ["Travel consultant", "Plan and book trips for customers", "tour-planning customer-service", "english"],
    ] },
    { group: "Civil, mechanical and electrical", roles: [
      ["Civil site engineer", "Supervise work on site and check quality", "site-supervision autocad quantity-estimation", "safety"],
      ["Structural engineer", "Design safe structures", "structural-design autocad", "quantity-estimation"],
      ["Quantity surveyor", "Measure work and prepare cost estimates", "quantity-estimation excel", "autocad"],
      ["Mechanical design engineer", "Design parts and prepare drawings", "solidworks autocad", "production-planning"],
      ["Maintenance engineer", "Keep machines running and prevent breakdowns", "machine-maintenance safety", "plc"],
      ["Production engineer", "Keep the line on target and improve it", "production-planning quality-control", "process-improvement"],
      ["Electrical engineer", "Design and look after electrical systems", "electrical-work autocad", "plc"],
    ] },
    { group: "Skilled trades and services", roles: [
      ["Electrician", "Install and repair wiring and equipment", "electrical-work", "safety"],
      ["Plumber", "Install and repair pipes and fittings", "plumbing", "safety"],
      ["Welder", "Join and repair metal parts", "welding", "safety"],
      ["Tailor", "Cut, stitch and alter clothes", "tailoring", "customer-service"],
      ["Beautician", "Give beauty and hair services", "beauty-services", "customer-service"],
      ["Security guard", "Watch the premises and record visitors", "security-duty", "hindi"],
    ] },
  ],
};

const names = (ids: string) => ids.split(" ").map((id) => getSkill(id).name).join("\n");

/** A short job description to start from. City and salary are left for the recruiter to add. */
export function describeRole([title, work, must, nice, years = "0 to 3"]: JobRole): string {
  const freshers = years.startsWith("0") ? "\nFreshers can apply" : "";
  return `${title}\n\nWhat you will do:\n${work}\n\nWhat you need:\n${years} years of experience${freshers}\n${names(must)}\n\nNice to have:\n${names(nice)}`;
}
