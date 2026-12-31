import { readWorkStyle } from "@/lib/work-style";
import type { Candidate, Project, Role } from "@/lib/matching/types";

/** Every person, company and college here is invented. Contact details cannot reach anyone. */
type Draft = Omit<Candidate, "source" | "contact" | "courses" | "certificates" | "projects"> & {
  course: string;
  certificates?: string[];
  projects?: Project[];
  shares: ("email" | "phone")[];
};

const job = (title: string, company: string, years: number, ...lines: string[]): Role => ({ title, company, years, internship: false, lines });
const intern = (title: string, company: string, months: number, ...lines: string[]): Role => ({ title, company, years: months / 12, internship: true, lines });
const project = (title: string, ...lines: string[]): Project => ({ title, lines });

const drafts: Draft[] = [
  // Testing
  {
    id: "s01", name: "Meera Iyer", yearsExperience: 4.5, location: "Bengaluru", expectedSalaryLpa: 16, noticeDays: 30, course: "B.E. Computer Science", shares: ["email", "phone"],
    roles: [
      job("QA Automation Engineer", "Tidepay Systems", 2.5, "Built a Selenium and Java regression suite of 640 tests for a payments app", "Automated REST API checks in REST Assured and ran them in Jenkins on every release", "Wrote SQL queries to verify settlement data"),
      job("Test Engineer", "Bluecrate Software", 2, "Wrote test cases in TestNG and logged defects in Jira", "Tested APIs with Postman before each release"),
    ],
    skills: ["Selenium, Java, TestNG, REST Assured, Postman, SQL, Jenkins, Jira, Agile"], certificates: ["ISTQB Foundation Level"],
  },
  {
    id: "s02", name: "Arjun Shetty", yearsExperience: 5, location: "Bengaluru", expectedSalaryLpa: 20, noticeDays: 60, sooner: { how: "buyout", cut: 45 }, course: "B.Tech Information Technology", shares: ["email"],
    roles: [
      job("SDET", "Northlane Labs", 3, "Moved 400 browser tests from Selenium to Playwright with TypeScript", "Added API testing and JMeter load testing to the release pipeline"),
      job("Software Tester", "Copperleaf Tech", 2, "Ran regression testing for a lending product and tracked defects in Jira"),
    ],
    skills: ["Playwright, TypeScript, Selenium, Java, SQL, GitHub Actions, JMeter"],
  },
  {
    id: "s03", name: "Farah Khan", yearsExperience: 3, location: "Hyderabad", willingToRelocate: true, expectedSalaryLpa: 11, noticeDays: 15, course: "MCA", shares: ["email", "phone"],
    roles: [job("Manual Test Engineer", "Greenfold Health", 3, "Ran functional testing and regression testing for a hospital records app", "Wrote 900 test cases and checked data with SQL", "Tested APIs in Postman")],
    skills: ["Manual testing, Postman, SQL, Jira, basic Selenium"],
  },
  {
    id: "s04", name: "Rohan Kulkarni", yearsExperience: 9, location: "Pune", expectedSalaryLpa: 32, noticeDays: 90, sooner: { how: "agreed", cut: 30 }, course: "B.E. Electronics", shares: ["email"],
    roles: [
      job("QA Lead", "Farrow Commerce", 4, "Led eight testers and set the test strategy for an online store", "Introduced Selenium with Java and Jenkins across three teams"),
      job("Senior Test Engineer", "Marlin Info", 5, "Automated regression testing in Selenium and TestNG"),
    ],
    skills: ["Selenium, Java, TestNG, Jenkins, SQL, API testing, Agile"],
  },
  {
    id: "s05", name: "Divya Nair", yearsExperience: 0, location: "Bengaluru", expectedSalaryLpa: 5, noticeDays: 0, course: "B.E. Computer Science", shares: ["email", "phone"],
    roles: [intern("QA Intern", "Sandpiper Apps", 6, "Automated 60 login and checkout tests in Selenium with Java", "Reported defects in Jira")],
    projects: [project("Bookshop test suite", "Selenium, TestNG and REST Assured tests that run in GitHub Actions")],
    skills: ["Java, Selenium, TestNG, Postman, SQL, Git"], test: { name: "software testing", family: "testing", score: 86 },
  },
  {
    id: "s06", name: "Karthik Rao", yearsExperience: 0, location: "Chennai", willingToRelocate: true, noticeDays: 0, course: "BCA", shares: ["email"], roles: [],
    projects: [project("College portal testing", "Wrote manual test cases and tested the portal APIs in Postman")],
    skills: ["Manual testing, Java basics, SQL"], test: { name: "software testing", family: "testing", score: 58 },
  },
  // Engineering and data
  {
    id: "s07", name: "Sneha Patil", yearsExperience: 1.5, location: "Pune", expectedSalaryLpa: 6.5, noticeDays: 30, course: "B.E. Computer Engineering", shares: ["email", "phone"],
    roles: [job("Frontend Developer", "Papertrail Studio", 1.5, "Built customer pages in React and TypeScript connected to REST APIs", "Turned Figma designs into responsive HTML and CSS", "Reviewed code in Git and wrote Cypress tests")],
    skills: ["React, Next.js, TypeScript, JavaScript, HTML, CSS, Git, Figma"],
  },
  {
    id: "s08", name: "Imran Sheikh", yearsExperience: 0, location: "Pune", expectedSalaryLpa: 5, noticeDays: 0, course: "B.Sc. Computer Science", shares: ["email", "phone"], roles: [],
    projects: [
      project("Bus pass web app", "Built the site in React and JavaScript with responsive HTML and CSS", "Connected it to REST APIs and deployed it from GitHub"),
      project("Recipe finder", "Next.js pages designed first in Figma"),
    ],
    skills: ["React, JavaScript, TypeScript, HTML, CSS, Git"], test: { name: "web development", family: "engineering", score: 91 },
  },
  {
    id: "s09", name: "Ananya Das", yearsExperience: 0, location: "Kolkata", willingToRelocate: true, noticeDays: 0, course: "B.Tech Computer Science", shares: ["email"],
    roles: [intern("Web Development Intern", "Lantern Media", 3, "Updated HTML and CSS pages and fixed JavaScript bugs")],
    projects: [project("Attendance system", "PHP and MySQL site for a college department")],
    skills: ["HTML, CSS, JavaScript, PHP, MySQL"], test: { name: "web development", family: "engineering", score: 64 },
  },
  {
    id: "s10", name: "Vikram Singh", yearsExperience: 6, location: "Delhi NCR", expectedSalaryLpa: 28, noticeDays: 60, sooner: { how: "buyout", cut: 40 }, course: "B.Tech Computer Science", shares: ["email"],
    roles: [job("Backend Developer", "Quarry Logistics", 6, "Built Java and Spring Boot microservices on AWS", "Tuned PostgreSQL queries and set up Jenkins pipelines")],
    skills: ["Java, Spring Boot, Microservices, AWS, Docker, Kubernetes, SQL"],
  },
  {
    id: "s11", name: "Lakshmi Menon", yearsExperience: 3, location: "Kochi", expectedSalaryLpa: 12, noticeDays: 45, sooner: { how: "agreed", cut: 15 }, course: "M.Sc. Statistics", shares: ["email"],
    roles: [job("Data Analyst", "Harbourview Retail", 3, "Built Power BI dashboards from SQL data", "Used Python and pandas for data analysis of store sales")],
    skills: ["SQL, Power BI, Python, pandas, Excel"],
  },
  // Customer support
  {
    id: "s12", name: "Pooja Reddy", yearsExperience: 1.5, location: "Bengaluru", expectedSalaryLpa: 3.8, noticeDays: 15, course: "B.Com", shares: ["email", "phone"],
    roles: [job("Customer Support Associate", "Kettle Telecom", 1.5, "Answered 70 customer queries a day by phone, chat support and email", "Handled complaints and escalations in Freshdesk", "Kept a 4.7 out of 5 satisfaction score")],
    skills: ["Customer service, Freshdesk, Excel, English, Kannada, Hindi"],
  },
  {
    id: "s13", name: "Joseph Mathew", yearsExperience: 0, location: "Bengaluru", expectedSalaryLpa: 3, noticeDays: 0, course: "BBA", shares: ["email", "phone"],
    roles: [intern("Customer Care Intern", "Fernway Travel", 4, "Replied to customer queries on live chat and email in English", "Logged complaints in Zendesk")],
    projects: [project("College helpdesk", "Ran the admissions phone support desk for two seasons")],
    skills: ["English, Kannada, Excel, customer service"], test: { name: "customer replies", family: "support", score: 88 },
  },
  {
    id: "s14", name: "Nisha Gupta", yearsExperience: 0, location: "Bengaluru", noticeDays: 0, course: "B.A. English", shares: ["email"], roles: [],
    projects: [project("Student newsletter", "Wrote blog posts and ran the social media page")],
    skills: ["English, Hindi, content writing, Excel"], test: { name: "customer replies", family: "support", score: 72 },
  },
  {
    id: "s15", name: "Suresh Babu", yearsExperience: 4, location: "Chennai", expectedSalaryLpa: 6, noticeDays: 30, course: "B.A. Economics", shares: ["email", "phone"],
    roles: [job("Call Centre Team Lead", "Mapleline BPO", 4, "Led 12 agents on an inbound voice process", "Took escalations and coached agents on complaint handling")],
    skills: ["Voice process, customer service, Tamil, English, Excel"],
  },
  // Sales and marketing
  {
    id: "s16", name: "Rahul Deshmukh", yearsExperience: 3.5, location: "Mumbai", expectedSalaryLpa: 8, noticeDays: 30, course: "BBA", shares: ["email", "phone"],
    roles: [job("Business Development Executive", "Stackwell Software", 3.5, "Closed B2B sales of accounting software to 85 small companies", "Beat quarterly targets in 11 of 14 quarters", "Found customers through lead generation and cold calling, tracked in HubSpot")],
    skills: ["B2B sales, negotiation, CRM, account management, Hindi, English"],
  },
  {
    id: "s17", name: "Tanvi Shah", yearsExperience: 2, location: "Mumbai", expectedSalaryLpa: 6, noticeDays: 15, course: "B.Com", shares: ["email"],
    roles: [job("Telesales Executive", "Brightnest Insurance", 2, "Made 90 cold calls a day and met monthly targets", "Updated Zoho CRM after each call")],
    skills: ["Telesales, lead generation, Hindi, English"],
  },
  {
    id: "s18", name: "Aditya Verma", yearsExperience: 7, location: "Delhi NCR", willingToRelocate: true, expectedSalaryLpa: 18, noticeDays: 60, sooner: { how: "buyout", cut: 30 }, course: "MBA Marketing", shares: ["email"],
    roles: [job("Key Account Manager", "Cobalt Packaging", 7, "Managed 30 key accounts and negotiated yearly renewals", "Grew B2B sales by 40% in the north region")],
    skills: ["Account management, B2B sales, Salesforce, negotiation"],
  },
  {
    id: "s19", name: "Ritika Joshi", yearsExperience: 2.5, location: "Mumbai", expectedSalaryLpa: 7, noticeDays: 30, course: "B.A. Journalism", shares: ["email"],
    roles: [job("Digital Marketing Executive", "Saffron Kites", 2.5, "Ran Google Ads and SEO for five brands", "Wrote email campaigns in Mailchimp")],
    skills: ["SEO, Google Ads, Google Analytics, social media, content writing"],
  },
  // Finance and HR
  {
    id: "s20", name: "Hetal Mehta", yearsExperience: 3, location: "Ahmedabad", expectedSalaryLpa: 4.5, noticeDays: 30, course: "M.Com", shares: ["email", "phone"],
    roles: [job("Accounts Executive", "Riverstone Textiles", 3, "Kept the books in Tally and closed accounts each month", "Prepared GST and TDS returns for four companies", "Completed bank reconciliation and vendor payments every week")],
    skills: ["Tally, GST, TDS, Excel, invoicing"],
  },
  {
    id: "s21", name: "Manish Trivedi", yearsExperience: 1, location: "Ahmedabad", expectedSalaryLpa: 3, noticeDays: 15, course: "B.Com", shares: ["phone"],
    roles: [job("Accounts Assistant", "Lotus Ceramics", 1, "Entered invoices in Tally and helped with GST returns")],
    skills: ["Tally, Excel, accounting"],
  },
  {
    id: "s22", name: "Gayatri Pillai", yearsExperience: 0, location: "Ahmedabad", expectedSalaryLpa: 2.8, noticeDays: 0, course: "B.Com Accounting", shares: ["email"],
    roles: [intern("Accounts Intern", "Palmgrove Traders", 6, "Matched bank statements and entered bills in Tally", "Helped prepare GST returns")],
    projects: [], skills: ["Tally Prime, Excel, GST"], certificates: ["Tally Prime certificate"], test: { name: "accounting", family: "finance", score: 81 },
  },
  {
    id: "s23", name: "Sana Qureshi", yearsExperience: 4, location: "Hyderabad", expectedSalaryLpa: 8, noticeDays: 30, sooner: { how: "agreed", cut: 15 }, course: "MBA Human Resources", shares: ["email"],
    roles: [job("HR Executive", "Pinegate Services", 4, "Ran end to end recruitment for sales and support roles", "Processed payroll and employee onboarding for 200 staff")],
    skills: ["Recruitment, payroll, labour law, Excel"],
  },
  {
    id: "s24", name: "Dev Malhotra", yearsExperience: 2, location: "Bengaluru", expectedSalaryLpa: 9, noticeDays: 30, course: "B.Des. Visual Communication", shares: ["email"],
    roles: [job("UI/UX Designer", "Inkwell Digital", 2, "Designed app screens in Figma after user interviews", "Made wireframes and prototypes for a food delivery app")],
    skills: ["Figma, Adobe XD, Photoshop, user research"],
  },
  // One or two people for every other kind of work in the role list
  {
    id: "s25", name: "Kavya Bhat", yearsExperience: 2, location: "Bengaluru", expectedSalaryLpa: 12, noticeDays: 30, course: "MBA", shares: ["email", "phone"],
    roles: [job("Product Manager", "Fernway Apps", 2, "Owned the product roadmap and wrote user stories for a booking app", "Ran stakeholder management and project planning for three launches")],
    skills: ["Agile, Jira, data analysis, requirement gathering"],
  },
  {
    id: "s26", name: "Nikhil Bansal", yearsExperience: 3, location: "Delhi NCR", expectedSalaryLpa: 14, noticeDays: 30, course: "B.Tech Computer Science", shares: ["email", "phone"],
    roles: [job("DevOps Engineer", "Skyledger Cloud", 3, "Ran Docker and Kubernetes on AWS for 40 services", "Automated releases with Jenkins and Terraform on Linux")],
    skills: ["Python, computer networking, CI/CD"],
  },
  {
    id: "s27", name: "Irfan Ali", yearsExperience: 3, location: "Mumbai", expectedSalaryLpa: 5, noticeDays: 15, course: "BBA Logistics", shares: ["email", "phone"],
    roles: [job("Logistics Executive", "Portside Movers", 3, "Planned dispatch planning and freight for 60 shipments a day", "Handled inventory management and purchase orders with vendors")],
    skills: ["Excel, supply chain, warehouse management, process improvement"],
  },
  {
    id: "s28", name: "Bhavna Kaul", yearsExperience: 2.5, location: "Jaipur", expectedSalaryLpa: 4, noticeDays: 15, course: "B.Com", shares: ["email", "phone"],
    roles: [job("Office Administrator", "Marigold Offices", 2.5, "Ran office administration and the front desk for 80 people", "Did calendar management, travel bookings and data entry")],
    skills: ["MS Office, Excel, English"],
  },
  {
    id: "s29", name: "Ishaan Roy", yearsExperience: 2, location: "Kolkata", expectedSalaryLpa: 7, noticeDays: 30, course: "LL.B", shares: ["email", "phone"],
    roles: [job("Legal Executive", "Banyan Legal", 2, "Drafted contracts for software and property deals", "Did legal research and prepared court filings")],
    skills: ["Contract drafting, company law, English"],
  },
  {
    id: "s30", name: "Shalini Thomas", yearsExperience: 3, location: "Kochi", expectedSalaryLpa: 4, noticeDays: 30, course: "B.Ed. English", shares: ["email", "phone"],
    roles: [job("School Teacher", "Lotus Grove School", 3, "Taught classes of 40 students in English", "Wrote lesson plans and led exam preparation")],
    skills: ["Teaching, student assessment, counselling, English"],
  },
  {
    id: "s31", name: "Reena Joseph", yearsExperience: 2, location: "Chennai", expectedSalaryLpa: 4, noticeDays: 30, course: "B.Sc. Nursing", shares: ["email", "phone"],
    roles: [job("Staff Nurse", "Harbour Light Hospital", 2, "Gave patient care on a ward of 30 beds", "Checked vital signs and did wound care")],
    skills: ["Nursing, English, Hindi"],
  },
  {
    id: "s32", name: "Tenzin Dorji", yearsExperience: 3, location: "Goa", expectedSalaryLpa: 5, noticeDays: 15, course: "Diploma in Hotel Management", shares: ["email", "phone"],
    roles: [job("Hotel Front Desk Executive", "Coral Bay Hotel", 3, "Led guest relations at the front desk for 90 rooms", "Helped with table service and housekeeping in peak season")],
    skills: ["Guest service, food safety, MS Office, English"],
  },
  {
    id: "s33", name: "Harpreet Gill", yearsExperience: 3, location: "Chandigarh", expectedSalaryLpa: 6, noticeDays: 30, course: "B.E. Civil Engineering", shares: ["email", "phone"],
    roles: [job("Civil Site Engineer", "Ridgeline Builders", 3, "Ran site supervision for two apartment towers", "Prepared drawings in AutoCAD and BOQ sheets")],
    skills: ["Quantity estimation, structural design, workplace safety, Excel"],
  },
  {
    id: "s34", name: "Mahesh Yadav", yearsExperience: 2.5, location: "Lucknow", expectedSalaryLpa: 3, noticeDays: 7, course: "ITI Electrician", shares: ["email", "phone"],
    roles: [job("Electrician", "Brightwire Services", 2.5, "Did electrical wiring in 200 homes", "Handled preventive maintenance of pumps and panels")],
    skills: ["Electrical work, safety audits, Hindi"],
  },
  {
    id: "s35", name: "Santosh More", yearsExperience: 2, location: "Pune", expectedSalaryLpa: 4, noticeDays: 15, course: "B.Sc. Hotel Management", shares: ["email", "phone"],
    roles: [job("Chef", "Copper Pot Kitchen", 2, "Led food preparation for 150 meals a day", "Kept hygiene standards and kitchen inventory")],
    skills: ["Cooking, menu planning, food safety"],
  },
  {
    id: "s36", name: "Sofia Pereira", yearsExperience: 3, location: "Mumbai", expectedSalaryLpa: 9, noticeDays: 30, sooner: { how: "buyout", cut: 20 }, course: "MBA Finance", shares: ["email", "phone"],
    roles: [job("Financial Analyst", "Oakfield Capital", 3, "Built budgeting and forecasting models in Excel", "Prepared balance sheet reports and Power BI dashboards")],
    skills: ["Financial modelling, financial reporting, SQL"],
  },
  {
    id: "s37", name: "Zoya Ansari", yearsExperience: 2, location: "Hyderabad", expectedSalaryLpa: 12, noticeDays: 30, course: "M.Sc. Statistics", shares: ["email", "phone"],
    roles: [job("Data Scientist", "Kitefin Analytics", 2, "Built machine learning models in Python that predict late payments", "Used SQL and hypothesis testing to explain results")],
    skills: ["pandas, statistics, generative AI, Docker"],
  },
];

/** Where each sample person likes to work, from calm to rush and from crowd to alone, and their three words. */
const AURAS: Record<string, [x: number, y: number, words: string]> = {
  s01: [0.47, 0.4, "Warm Steady Stubborn"],
  s02: [0.37, 0.47, "Quick Patient Kind"],
  s03: [0.54, 0.59, "Warm Steady Bold"],
  s04: [0.66, 0.46, "Steady Bold Kind"],
  s05: [0.29, 0.19, "Quick Curious Kind"],
  s06: [0.72, 0.41, "Quick Exact Funny"],
  s07: [0.64, 0.68, "Quick Funny Bold"],
  s08: [0.83, 0.42, "Warm Exact Patient"],
  s09: [0.67, 0.1, "Warm Bold Stubborn"],
  s10: [0.78, 0.21, "Quick Exact Bold"],
  s11: [0.87, 0.1, "Exact Kind Stubborn"],
  s12: [0.36, 0.81, "Warm Steady Curious"],
  s13: [0.5, 0.56, "Exact Bold Curious"],
  s14: [0.16, 0.25, "Quick Steady Kind"],
  s15: [0.24, 0.59, "Warm Funny Stubborn"],
  s16: [0.54, 0.59, "Warm Steady Funny"],
  s17: [0.2, 0.66, "Steady Exact Curious"],
  s18: [0.13, 0.39, "Quick Curious Stubborn"],
  s19: [0.79, 0.19, "Patient Tidy Kind"],
  s20: [0.27, 0.26, "Warm Bold Kind"],
  s21: [0.74, 0.36, "Quick Exact Bold"],
  s22: [0.28, 0.32, "Quick Funny Kind"],
  s23: [0.18, 0.73, "Warm Bold Curious"],
  s24: [0.75, 0.5, "Quick Exact Kind"],
  s25: [0.44, 0.28, "Patient Bold Curious"],
  s26: [0.86, 0.55, "Steady Funny Stubborn"],
  s27: [0.65, 0.8, "Warm Steady Stubborn"],
  s28: [0.31, 0.23, "Quick Steady Kind"],
  s29: [0.11, 0.15, "Exact Funny Bold"],
  s30: [0.59, 0.87, "Steady Funny Patient"],
  s31: [0.48, 0.32, "Quick Funny Curious"],
  s32: [0.66, 0.15, "Steady Tidy Curious"],
  s33: [0.71, 0.41, "Steady Funny Tidy"],
  s34: [0.38, 0.84, "Steady Funny Curious"],
  s35: [0.24, 0.6, "Quick Steady Exact"],
  s36: [0.79, 0.26, "Tidy Curious Stubborn"],
  s37: [0.54, 0.17, "Funny Tidy Curious"],
};

function auraOf(id: string) {
  const [x, y, words] = AURAS[id];
  return readWorkStyle({ light: { x, y }, words: words.split(" ") });
}

export const SAMPLE_CANDIDATES: Candidate[] = drafts.map(({ course, shares, certificates = [], projects = [], ...rest }) => ({
  ...rest,
  source: "sample",
  aura: auraOf(rest.id),
  certificates,
  projects,
  courses: [{ name: course }],
  contact: {
    // The LinkedIn home page, because a made up profile link could belong to a real person.
    linkedin: "https://www.linkedin.com/",
    ...(shares.includes("email") && { email: `${rest.name.toLowerCase().replace(/\s+/g, ".")}@example.com` }),
    ...(shares.includes("phone") && { phone: `+91 00000 000${rest.id.slice(1)}` }),
  },
}));
