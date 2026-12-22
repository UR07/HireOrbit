import type { Candidate } from "@/lib/matching/types";

/**
 * Invented jobs and people for comparing ways of matching. Each job has five people:
 * two who use the job's own words, two who did the same work but describe it in
 * other words, and one who shares words with the job but does different work.
 */
export type Wording = "same words" | "other words" | "lookalike";
export type Group = "first" | "final";
export type Case = { id: string; group: Group; track: "experienced" | "fresher"; text: string; people: Candidate[] };

type Work = [title: string, lines: string[], skills: string];

function people(id: string, fresher: boolean, sameWords: [Work, Work], otherWords: [Work, Work], lookalike: Work): Candidate[] {
  const all: [Wording, Work][] = [
    ["same words", sameWords[0]],
    ["same words", sameWords[1]],
    ["other words", otherWords[0]],
    ["other words", otherWords[1]],
    ["lookalike", lookalike],
  ];
  return all.map(([wording, [title, lines, skills]], index) => ({
    id: `${id}:${wording}:${index + 1}`,
    source: "sample",
    name: `Sample ${id} ${index + 1}`,
    // Everyone has the same amount of experience, so only the work itself can separate them.
    yearsExperience: fresher ? 0 : 4,
    roles: fresher ? [] : [{ title, years: 4, internship: false, lines }],
    projects: fresher ? [{ title, lines }] : [],
    skills: [skills],
    courses: [],
    certificates: [],
    contact: {},
  }));
}

export const wordingOf = (candidateId: string) => candidateId.split(":")[1] as Wording;
export const isRightPerson = (caseId: string, candidateId: string) =>
  candidateId.startsWith(`${caseId}:`) && wordingOf(candidateId) !== "lookalike";

export const CASES: Case[] = [
  {
    id: "qa",
    group: "first",
    track: "experienced",
    text: `QA Automation Engineer
3 to 6 years of experience in software testing
Build automated tests for our web application
API testing for our payment services
Run the regression suite before every release
Track defects and work with developers to close them`,
    people: people(
      "qa",
      false,
      [
        ["QA Automation Engineer", ["Built automated tests for a web store in Selenium", "Did API testing with Postman for payment services", "Ran the regression suite before each release"], "Selenium, Java, Postman, Jira"],
        ["Software Tester", ["Wrote automated regression tests in Playwright", "Covered API testing for a wallet app and tracked defects in Jira"], "Playwright, TypeScript, API testing"],
      ],
      [
        ["Quality Analyst", ["Scripted browser checks that click through the checkout every night", "Verified REST service responses and status codes for money transfers", "Raised bugs with the coding team and confirmed the fixes"], "Scripting, browser checks, web services"],
        ["Associate Consultant", ["Looked after release sign off by re running all old scenarios with scripts", "Sent sample requests to backend endpoints and compared the replies with expected values", "Reported faults to programmers and followed them until solved"], "Release checks, scripts, bug reports"],
      ],
      ["Quality Inspector", ["Inspected machined parts and recorded defects on the shop floor", "Released finished batches after testing hardness and size", "Trained operators on inspection gauges"], "Quality inspection, defects, testing instruments"],
    ),
  },
  {
    id: "java",
    group: "first",
    track: "experienced",
    text: `Backend Developer
2 to 5 years of experience
Build microservices in Java and Spring Boot
Design REST APIs used by our mobile app
Write SQL queries and tune slow ones
Deploy with Docker on AWS`,
    people: people(
      "java",
      false,
      [
        ["Backend Developer", ["Built microservices in Java and Spring Boot for bookings", "Designed REST APIs for a mobile app", "Tuned slow SQL queries"], "Java, Spring Boot, SQL, Docker, AWS"],
        ["Java Developer", ["Developed REST APIs in Spring Boot with PostgreSQL", "Deployed services with Docker on AWS"], "Java, Spring Boot, Docker"],
      ],
      [
        ["Software Engineer", ["Wrote the server side of a ticket booking product as small independent services on the JVM with Hibernate", "Exposed JSON endpoints that the Android and iOS teams call", "Cut database response time by adding indexes"], "Hibernate, Maven, JVM, relational databases"],
        ["Member of Technical Staff", ["Owned the order and payment server programs written with Quarkus", "Packaged them as images and released them to cloud servers", "Reworked table joins that were taking many seconds"], "Quarkus, JPA, cloud hosting, database design"],
      ],
      ["Backend Operations Executive", ["Handled backend data entry for mobile app orders", "Prepared daily reports of service requests", "Coordinated deployment of field staff"], "Backend operations, MIS, data entry"],
    ),
  },
  {
    id: "accounts",
    group: "first",
    track: "experienced",
    text: `Accounts Executive
1 to 5 years of experience in accounting
Maintain books in Tally
File GST and TDS returns
Do bank reconciliation every month
Process vendor payments and invoices`,
    people: people(
      "accounts",
      false,
      [
        ["Accounts Executive", ["Maintained books in Tally for a trading firm", "Filed GST and TDS returns", "Completed bank reconciliation each month"], "Tally, GST, TDS, Excel"],
        ["Accountant", ["Processed vendor payments and invoices", "Prepared GST returns and bank reconciliation"], "Tally, GST, invoicing"],
      ],
      [
        ["Finance Assistant", ["Recorded daily purchases, receipts and journal vouchers in the ledger software", "Matched the passbook with our own records and chased differences", "Prepared indirect tax papers for the consultant every quarter"], "Ledgers, vouchers, month end closing"],
        ["Office Executive", ["Cleared supplier bills after checking them against purchase orders", "Deducted tax at source and issued certificates to contractors", "Closed monthly books and gave the trial balance to the owner"], "Supplier bills, trial balance, bookkeeping"],
      ],
      ["Key Accounts Executive", ["Managed key accounts for a beverage brand", "Followed up invoices with retail stores", "Met monthly sales targets"], "Key accounts, retail sales, order booking"],
    ),
  },
  {
    id: "nurse",
    group: "first",
    track: "experienced",
    text: `Staff Nurse, ICU
2 or more years of experience
Patient care for critical patients in the ICU
Administer medicines and injections as prescribed
Monitor vital signs and ventilators
Keep nursing records`,
    people: people(
      "nurse",
      false,
      [
        ["Staff Nurse", ["Gave patient care in a 12 bed ICU", "Administered medicines and injections", "Monitored vital signs and ventilators"], "ICU, patient care, BLS"],
        ["ICU Nurse", ["Cared for critical patients after surgery", "Kept nursing records and gave prescribed medicines"], "Critical care nursing, IV lines"],
      ],
      [
        ["Sister in charge, night shift", ["Looked after very sick people on breathing support", "Checked pulse, pressure and oxygen every hour and called the doctor when they dropped", "Gave IV drips and doses as written on the chart"], "GNM, bedside care, emergency response"],
        ["Ward Sister", ["Handled post operative cases in the high dependency unit", "Set up cannulas and infusion pumps", "Wrote shift handover notes for each bed"], "BSc Nursing, infusion pumps, high dependency"],
      ],
      ["Medical Records Executive", ["Maintained patient records for the ICU block", "Recorded medicine bills and discharge papers", "Monitored file movement between departments"], "Medical records, hospital billing"],
    ),
  },
  {
    id: "teacher",
    group: "first",
    track: "experienced",
    text: `Mathematics Teacher
2 to 8 years of teaching experience
Teach maths to classes 9 and 10
Prepare lesson plans and question papers
Check answer sheets and share progress with parents
Classroom management`,
    people: people(
      "teacher",
      false,
      [
        ["Mathematics Teacher", ["Taught maths to classes 9 and 10", "Prepared lesson plans and question papers", "Shared progress with parents"], "Teaching, lesson planning, classroom management"],
        ["Maths Tutor", ["Taught mathematics to high school students", "Checked answer sheets and set question papers"], "Maths, teaching, B.Ed"],
      ],
      [
        ["Faculty, coaching centre", ["Took daily algebra and geometry batches for board exam students", "Made weekly worksheets and corrected them", "Called families when a child was falling behind"], "Algebra, trigonometry, board exam coaching"],
        ["Academic Mentor", ["Helped secondary students clear doubts in calculus and statistics", "Planned the term syllabus chapter by chapter", "Raised the pass rate of my section from 71 to 94 percent"], "Doubt solving, syllabus planning, secondary school"],
      ],
      ["School Transport Coordinator", ["Planned bus routes for classes 1 to 10", "Shared delays with parents", "Prepared duty plans for drivers"], "School administration, parent communication"],
    ),
  },
  {
    id: "frontend-fresher",
    group: "first",
    track: "fresher",
    text: `Junior Frontend Developer
Freshers with good projects are welcome
Build web pages in React and JavaScript
Connect pages to REST APIs
Turn Figma designs into responsive HTML and CSS`,
    people: people(
      "frontend-fresher",
      true,
      [
        ["Recipe finder", ["Built a React app that connects to a REST API", "Made responsive pages with HTML and CSS"], "React, JavaScript, HTML, CSS"],
        ["College event site", ["Turned Figma designs into web pages with JavaScript", "Used React for the registration form"], "React, Figma, CSS"],
      ],
      [
        ["Expense tracker", ["Made a single page site with reusable components and hooks", "Fetched JSON from an open data service and drew it on screen", "Layout adjusts to phones and laptops"], "Svelte, Vite, flexbox"],
        ["Quiz website", ["Coded the screens that visitors see, including animations and dark mode", "Copied the look exactly from mockups my friend drew", "Saved scores through a small web service"], "Web pages, browser scripting, bootstrap"],
      ],
      ["Beam bending test", ["Studied how frames react to load in a lab project", "Designed the test frame and prepared pages of the report", "Connected strain gauges to a recorder"], "AutoCAD, structural design"],
    ),
  },
  {
    id: "support-fresher",
    group: "first",
    track: "fresher",
    text: `Customer Support Executive
Freshers welcome
Answer customer queries by phone, chat and email
Handle complaints and log tickets
Good spoken English and communication skills`,
    people: people(
      "support-fresher",
      true,
      [
        ["College helpdesk volunteer", ["Answered customer queries by phone and email during admissions", "Logged tickets and handled complaints"], "Customer service, communication skills, English"],
        ["Festival support team", ["Handled customer complaints on chat", "Gave customer support to 400 visitors"], "Customer support, spoken English"],
      ],
      [
        ["Reception desk at a relative's clinic", ["Picked up calls and calmed people who were upset about waiting", "Wrote down each problem and told them when it was fixed"], "Polite on calls, patient listener, Hindi and English"],
        ["Hostel committee", ["First person students messaged when something went wrong", "Replied to every WhatsApp message the same day and passed issues to the right staff"], "Talking to people, problem solving, typing"],
      ],
      ["Customer churn prediction", ["Trained a model on customer support tickets and complaints data", "Cleaned email and chat logs in Python"], "Python, machine learning, pandas"],
    ),
  },
  {
    id: "analyst",
    group: "first",
    track: "experienced",
    text: `Data Analyst
2 to 5 years of experience
Write SQL queries to answer business questions
Build dashboards in Power BI
Data analysis of sales and customer trends
Present findings to managers`,
    people: people(
      "analyst",
      false,
      [
        ["Data Analyst", ["Wrote SQL queries for the sales team", "Built dashboards in Power BI", "Presented customer trends to managers"], "SQL, Power BI, Excel"],
        ["Business Analyst", ["Did data analysis of sales trends in SQL", "Built Tableau dashboards for managers"], "SQL, Tableau, Excel"],
      ],
      [
        ["Insights Associate", ["Pulled numbers from the warehouse to explain why orders fell in the south zone", "Made interactive charts that leadership opens every Monday", "Found that repeat buyers bring 60 percent of revenue"], "BigQuery, Looker, reporting"],
        ["MIS Executive", ["Turned raw order records into weekly summaries with charts", "Studied which shoppers stop buying and why", "Explained the results to department heads"], "Pivot summaries, charts, number crunching"],
      ],
      ["Data Entry Operator", ["Entered sales and customer data in the system", "Answered business calls from managers", "Built a filing index for old records"], "Data entry, typing, customer records"],
    ),
  },
  {
    id: "recruiter",
    group: "first",
    track: "experienced",
    text: `HR Recruiter
1 to 5 years of experience in recruitment
Source candidates from job portals
Screen resumes and schedule interviews
Coordinate offers and onboarding
Keep hiring reports up to date`,
    people: people(
      "recruiter",
      false,
      [
        ["HR Recruiter", ["Sourced candidates from job portals", "Screened resumes and scheduled interviews", "Handled onboarding"], "Recruitment, sourcing, onboarding"],
        ["Talent Acquisition Executive", ["Managed end to end recruitment for sales roles", "Coordinated offers and hiring reports"], "Talent acquisition, screening, Naukri"],
      ],
      [
        ["Staffing Associate", ["Found people for 40 open positions through LinkedIn and referrals", "Spoke to applicants first to check fit before the manager met them", "Stayed in touch until their first day"], "Headhunting, applicant calls, referrals"],
        ["People Operations Associate", ["Filled engineering vacancies in under 30 days", "Read CVs, fixed meeting slots with panels and gave feedback to applicants", "Negotiated pay and issued joining letters"], "Vacancies, CV review, joining formalities"],
      ],
      ["HR Payroll Executive", ["Processed payroll and leave reports", "Scheduled salary payments", "Kept employee files up to date"], "Payroll, PF and ESI, HR reports"],
    ),
  },
  {
    id: "sales",
    group: "first",
    track: "experienced",
    text: `Business Development Executive
2 to 5 years of experience in B2B sales
Lead generation and cold calling
Give product demos to companies
Negotiate and close deals
Meet monthly sales targets`,
    people: people(
      "sales",
      false,
      [
        ["Business Development Executive", ["Did lead generation and cold calling for B2B software", "Closed deals and met sales targets"], "B2B sales, lead generation, CRM"],
        ["Sales Executive", ["Gave product demos to companies", "Negotiated prices and met monthly targets"], "B2B sales, negotiation, demos"],
      ],
      [
        ["Growth Associate", ["Reached out to factory owners who had never heard of us and booked meetings", "Showed them the software and answered doubts", "Signed 35 new clients worth 1.2 crore in a year"], "Client acquisition, pitching, follow up"],
        ["Relationship Officer", ["Opened new business with offices and institutions in the city", "Agreed on price and terms and got contracts signed", "Crossed my quota in 10 of 12 months"], "Corporate clients, contracts, quota"],
      ],
      ["Sales Accountant", ["Recorded monthly sales and deal papers", "Made cold storage stock statements for companies", "Closed the sales ledger"], "Sales ledger, Excel, statements"],
    ),
  },
  {
    id: "warehouse",
    group: "first",
    track: "experienced",
    text: `Warehouse Supervisor
3 to 7 years of experience
Manage inventory and stock counts
Supervise picking, packing and dispatch
Plan shifts for warehouse staff
Follow safety rules on the floor`,
    people: people(
      "warehouse",
      false,
      [
        ["Warehouse Supervisor", ["Managed inventory and stock counts", "Supervised picking, packing and dispatch", "Planned shifts for 30 staff"], "Inventory management, warehouse, dispatch"],
        ["Store Supervisor", ["Handled warehouse stock and dispatch for an online seller", "Followed safety rules on the floor"], "Warehouse operations, inventory"],
      ],
      [
        ["Godown In charge", ["Kept count of 9000 items and explained every mismatch", "Made sure trucks were loaded with the right cartons on time", "Gave daily duties to loaders and helpers"], "Godown, loading, material register"],
        ["Fulfilment Centre Team Lead", ["Ran the evening team that prepares parcels for delivery vans", "Reduced wrong shipments from 3 percent to under 1 percent", "Did toolbox talks on lifting and forklift movement"], "Parcels, shipment accuracy, forklift"],
      ],
      ["Data Warehouse Engineer", ["Managed data warehouse tables and stock price feeds", "Planned nightly loads and shipped pipelines", "Followed security rules for customer data"], "Data warehouse, ETL, SQL"],
    ),
  },
  {
    id: "electrician",
    group: "first",
    track: "experienced",
    text: `Electrician
2 or more years of experience
Electrical maintenance of a factory building
Wiring, panels and motors
Find faults and repair them quickly
Read electrical drawings`,
    people: people(
      "electrician",
      false,
      [
        ["Electrician", ["Did electrical maintenance in a textile factory", "Repaired motors, panels and wiring"], "Electrical wiring, motors, ITI"],
        ["Maintenance Electrician", ["Found electrical faults and repaired them", "Read electrical drawings for new panels"], "Electrical maintenance, panels"],
      ],
      [
        ["Wireman", ["Laid cables and fixed switchboards in a plant", "Traced short circuits and got machines running again the same shift", "Changed burnt starters and contactors"], "Switchboards, cabling, multimeter"],
        ["Plant Technician", ["Kept the power supply, generators and transformers of a cement unit running", "Attended breakdown calls at night", "Followed single line diagrams to isolate feeders"], "Transformers, generators, breakdowns"],
      ],
      ["Electrical Goods Salesman", ["Sold wiring, motors and panels at a shop", "Repaired customer relations after late delivery", "Read price lists for factory buyers"], "Electrical goods, counter sales"],
    ),
  },
  {
    id: "marketing-fresher",
    group: "first",
    track: "fresher",
    text: `Digital Marketing Trainee
Freshers welcome
Social media posts and content writing
Help with SEO and Google Ads
Track results in Google Analytics`,
    people: people(
      "marketing-fresher",
      true,
      [
        ["College fest promotion", ["Wrote social media posts and ran content writing for the blog", "Tracked visits in Google Analytics"], "Social media, content writing, SEO"],
        ["Bakery online page", ["Ran a small Google Ads campaign", "Improved SEO of the website"], "Digital marketing, Google Ads"],
      ],
      [
        ["My food page", ["Grew an Instagram page to 12000 followers with daily reels and captions", "Compared which posts brought the most visitors and repeated them"], "Reels, captions, Canva"],
        ["NGO awareness drive", ["Rewrote web articles so they show up first when people search", "Boosted posts with a budget of 3000 rupees and reported cost per sign up"], "Blogging, paid promotion, audience growth"],
      ],
      ["Social network graph", ["Wrote a program to analyse social media friend links", "Tracked results of graph search in C++"], "C++, algorithms, analytics"],
    ),
  },
  {
    id: "designer-fresher",
    group: "first",
    track: "fresher",
    text: `UI UX Design Intern
Freshers welcome
Design app screens in Figma
Make wireframes and prototypes
Do user research and usability testing`,
    people: people(
      "designer-fresher",
      true,
      [
        ["Metro ticket app concept", ["Designed app screens in Figma", "Made wireframes and prototypes", "Did user research with 10 riders"], "Figma, wireframes, user research"],
        ["Library app redesign", ["Built a Figma prototype", "Ran usability testing with students"], "Figma, prototyping, UI design"],
      ],
      [
        ["Medicine reminder for grandparents", ["Sat with six elderly people to see where they got stuck on their phones", "Sketched the flow on paper, then drew each step with bigger buttons", "Changed the layout after watching them try it"], "Sketching, interaction flows, colour and type"],
        ["Farmer market idea", ["Interviewed vegetable sellers about how they take orders", "Drew clickable mockups for a phone and improved them over three rounds"], "Mockups, interviews, visual layout"],
      ],
      ["Screen printing unit", ["Designed screens for printing T shirts", "Tested prototypes of ink frames", "Researched ink prices with users of the machine"], "Screen printing, frames, ink"],
    ),
  },
  {
    id: "chef",
    group: "final",
    track: "experienced",
    text: `Commis Chef
2 to 5 years of experience in a restaurant kitchen
Prepare North Indian and Chinese dishes
Keep the kitchen clean and follow food safety rules
Manage kitchen stock and reduce waste`,
    people: people(
      "chef",
      false,
      [
        ["Commis Chef", ["Prepared North Indian dishes for a 90 seat restaurant", "Followed food safety rules and kept the kitchen clean"], "Cooking, food safety, kitchen stock"],
        ["Chef", ["Cooked Chinese and North Indian food in a hotel kitchen", "Managed kitchen stock"], "Cooking, menu planning, hygiene"],
      ],
      [
        ["Cook", ["Ran the tandoor and curry section during dinner rush", "Marked and dated every container in the cold room", "Used leftovers for staff meals so less was thrown away"], "Gravies, tandoor, noodles, plating"],
        ["Halwai and tiffin service", ["Made lunch for 200 office workers every day", "Bought vegetables each morning and tracked what was left", "Taught two helpers knife work"], "Bulk meals, sweets, buying vegetables"],
      ],
      ["Kitchen Sales Consultant", ["Sold modular kitchens and chimneys", "Prepared quotations for kitchen designs", "Managed showroom stock"], "Kitchen design, sales, quotations"],
    ),
  },
  {
    id: "civil",
    group: "final",
    track: "experienced",
    text: `Civil Site Engineer
2 to 6 years of experience in construction
Supervise work at the building site
Read structural drawings and check quality
Estimate quantities and prepare bills
Coordinate with contractors`,
    people: people(
      "civil",
      false,
      [
        ["Civil Site Engineer", ["Supervised site work for an apartment building", "Checked quality against structural drawings", "Prepared contractor bills"], "Site supervision, AutoCAD, quantity estimation"],
        ["Site Engineer", ["Estimated quantities for a school building", "Coordinated with contractors at the construction site"], "Civil engineering, estimation, billing"],
      ],
      [
        ["Junior Engineer, roads and bridges", ["Watched concrete pours and tested cubes for strength", "Measured finished work each week so the subcontractors could be paid", "Marked levels and columns from the plans"], "Total station, bar bending schedule, concrete"],
        ["Project Executive, housing", ["Took three towers from footing to handover", "Worked out how much steel and cement each floor needed", "Got masons and shuttering gangs to finish on time"], "Slab casting, material planning, labour gangs"],
      ],
      ["Site Reliability Engineer", ["Supervised site uptime and incident work", "Built structural checks for web site quality", "Coordinated with cloud contractors"], "Monitoring, Linux, cloud"],
    ),
  },
  {
    id: "devops",
    group: "final",
    track: "experienced",
    text: `DevOps Engineer
3 to 6 years of experience
Build CI/CD pipelines
Run Kubernetes clusters on AWS
Manage infrastructure with Terraform
Monitor systems and handle incidents`,
    people: people(
      "devops",
      false,
      [
        ["DevOps Engineer", ["Built CI/CD pipelines in Jenkins", "Ran Kubernetes clusters on AWS", "Managed infrastructure with Terraform"], "AWS, Kubernetes, Terraform, Docker"],
        ["Cloud Engineer", ["Monitored systems with Grafana and handled incidents", "Automated deployments on AWS with Docker"], "AWS, Docker, CI/CD, Linux"],
      ],
      [
        ["Systems Administrator", ["Scripted server setup so a new environment is ready in ten minutes", "Moved releases from manual copying to one button", "Took night calls when the site went down and wrote the follow up notes"], "Ansible, Linux servers, alerts, shell"],
        ["Platform Associate", ["Kept 60 containers healthy and scaled them during sales", "Wrote code that creates networks and machines in Google's cloud", "Cut release time from two days to one hour"], "Helm, Pulumi, containers, uptime"],
      ],
      ["Pipeline Engineer", ["Built gas pipelines and cluster stations", "Monitored pipeline pressure and handled incidents", "Managed site infrastructure"], "Pipelines, pressure testing, welding inspection"],
    ),
  },
  {
    id: "pharmacist",
    group: "final",
    track: "experienced",
    text: `Pharmacist
1 to 5 years of experience in a retail or hospital pharmacy
Dispense medicines against prescriptions
Advise customers on dosage and side effects
Check stock and expiry dates
Keep drug licence records`,
    people: people(
      "pharmacist",
      false,
      [
        ["Pharmacist", ["Dispensed medicines against prescriptions in a hospital pharmacy", "Checked stock and expiry dates"], "Pharmacy, dispensing, B.Pharm"],
        ["Retail Pharmacist", ["Advised customers on dosage and side effects", "Kept drug licence records"], "Pharmacy, medicines, billing"],
      ],
      [
        ["Medical store in charge", ["Read the doctor's slip, handed over the right tablets and explained when to take them", "Pulled out old strips before they went bad", "Kept the register that the inspector checks"], "D.Pharm, tablets and syrups, chemist shop"],
        ["Chemist, night counter", ["Served patients who came with a doctor's note after hours", "Warned people about taking two drugs together", "Ordered insulin and vaccines and stored them cold"], "Drug interactions, counter service, cold storage"],
      ],
      ["Medical Representative", ["Promoted medicines to doctors and pharmacies", "Checked chemist stock and took orders", "Kept records of prescriptions by area"], "Pharma sales, doctor visits, targets"],
    ),
  },
  {
    id: "frontoffice",
    group: "final",
    track: "experienced",
    text: `Hotel Front Office Executive
1 to 4 years of experience in hotels
Handle guest check in and check out
Take room reservations by phone and email
Resolve guest complaints
Coordinate with housekeeping`,
    people: people(
      "frontoffice",
      false,
      [
        ["Front Office Executive", ["Handled guest check in and check out at a 120 room hotel", "Took room reservations", "Resolved guest complaints"], "Front office, guest service, reservations"],
        ["Hotel Receptionist", ["Welcomed guests and managed reservations by phone", "Coordinated with housekeeping"], "Hotel reception, front desk, Opera"],
      ],
      [
        ["Guest Relations Associate", ["Gave keys to arriving travellers and settled their bills when they left", "Moved families to better rooms when something was wrong", "Told the cleaning team which floors to do first"], "Arrivals, billing, hospitality"],
        ["Resort Desk Assistant", ["Answered calls about vacancies and blocked dates for groups", "Met visitors at the lobby and arranged taxis and tours", "Calmed people whose bookings had gone missing"], "Bookings, lobby, tours, languages"],
      ],
      ["Front End Office Assistant", ["Checked in office files and checked out stationery", "Took meeting room requests by email", "Coordinated with housekeeping vendors for payments"], "Office assistance, filing, stationery"],
    ),
  },
  {
    id: "writer-fresher",
    group: "final",
    track: "fresher",
    text: `Content Writer
Freshers can apply
Write blog posts and website content
Research topics before writing
Edit and proofread articles
Good English grammar`,
    people: people(
      "writer-fresher",
      true,
      [
        ["College blog", ["Wrote blog posts and website content", "Edited and proofread articles by classmates"], "Content writing, proofreading, English"],
        ["Travel articles", ["Researched and wrote 20 articles", "Did content writing for a travel website"], "Content writing, research, blogging"],
      ],
      [
        ["Campus newspaper", ["Interviewed shopkeepers and turned it into a full page story", "Fixed spelling and rewrote clumsy sentences before print"], "Reporting, storytelling, copy desk"],
        ["Explainers on personal finance", ["Put difficult tax rules into simple words for first time earners", "Checked every fact against two sources", "One piece was read 40000 times"], "Medium, simple language, fact checking"],
      ],
      ["Handwriting recognition", ["Wrote code that reads written text and website images", "Researched network topics", "Edited training data"], "Python, neural networks, image processing"],
    ),
  },
  {
    id: "python-fresher",
    group: "final",
    track: "fresher",
    text: `Junior Python Developer
Freshers with projects are welcome
Write Python programs and APIs
Work with databases using SQL
Test and debug code
Use Git with the team`,
    people: people(
      "python-fresher",
      true,
      [
        ["Library management system", ["Wrote a Python program with an SQL database", "Tested and debugged the code"], "Python, SQL, Git"],
        ["Weather API", ["Built an API in Python with Flask", "Used Git with three classmates"], "Python, Flask, Git"],
      ],
      [
        ["Attendance system for my department", ["Made the server part in Django and saved records in tables", "Hunted down why it slowed with 500 students and fixed it", "Shared the source with two friends and merged our changes"], "Django, pandas, version control"],
        ["Price tracker", ["A script visits shopping pages every hour and stores the prices", "Sends a message when something gets cheaper", "Wrote checks so it does not break when a page changes"], "Scraping, BeautifulSoup, automation, SQLite"],
      ],
      ["Snake conservation study", ["Wrote a report on python habitats in the Western Ghats", "Worked with a database of sightings", "Tested soil and used maps with the team"], "Field study, zoology, report writing"],
    ),
  },
];
