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
  ["golang", "Golang", "engineering", ["golang", "go lang"]],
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
  ["ticketing", "Support ticket tools", "support", ["support ticket tools", "zendesk", "freshdesk", "ticketing", "ticketing tool", "ticketing tools", "ticketing system", "support tickets", "intercom", "servicenow"], { "customer-service": 0.4 }],
  ["complaint-handling", "Complaint handling", "support", ["complaint handling", "complaints", "escalations", "escalation handling", "issue resolution"], { "customer-service": 0.6 }],
  ["voice-support", "Phone support", "support", ["voice process", "voice support", "inbound calls", "phone support", "call centre", "call center", "bpo"], { "customer-service": 0.6, "cold-calling": 0.4 }],
  ["chat-support", "Chat and email support", "support", ["chat support", "email support", "live chat", "chat process", "non voice process"], { "customer-service": 0.6, ticketing: 0.5 }],
  // Marketing
  ["seo", "SEO", "marketing", ["seo", "search engine optimisation", "search engine optimization"]],
  ["google-ads", "Paid advertising", "marketing", ["paid advertising", "google ads", "adwords", "facebook ads", "meta ads", "ppc", "paid campaigns", "performance marketing"]],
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
  ["accounts-payable", "Payables and receivables", "finance", ["payables", "receivables", "accounts payable", "accounts receivable", "invoicing", "invoice processing", "vendor payments"], { accounting: 0.5 }],
  ["sap", "SAP", "finance", [], { tally: 0.4 }, ["SAP"]],
  ["financial-reporting", "Financial reporting", "finance", ["financial reporting", "financial statements", "balance sheet", "mis reports", "month end close"], { accounting: 0.5 }],
  // HR
  ["recruitment", "Recruitment", "hr", ["talent acquisition", "end to end recruitment", "hiring process", "sourcing candidates", "screening resumes"], {}, ["Recruitment"]],
  ["payroll", "Payroll", "hr", ["payroll", "payroll processing"]],
  ["onboarding", "Employee onboarding", "hr", ["employee onboarding", "onboarding employees", "new joiner onboarding"]],
  ["hr-compliance", "HR compliance", "hr", ["hr compliance", "labour law", "labor law", "epf", "esic", "statutory compliance"], { payroll: 0.4 }],
  // More engineering
  ["android", "Android development", "engineering", ["android development", "android sdk", "jetpack compose", "android app", "android apps"], { kotlin: 0.6 }],
  ["ios", "iOS development", "engineering", ["ios development", "swiftui", "ios app", "ios apps", "xcode"], { android: 0.4 }],
  ["networking", "Computer networking", "engineering", ["computer networking", "computer networks", "ccna", "tcp/ip", "routing and switching", "firewalls", "network troubleshooting"]],
  ["cybersecurity", "Cyber security", "engineering", ["cyber security", "cybersecurity", "information security", "vulnerability assessment", "penetration testing", "siem"], { networking: 0.4 }],
  ["database-admin", "Database administration", "engineering", ["database administration", "database tuning", "database backups", "query optimisation", "query optimization"], { sql: 0.5 }],
  ["salesforce-development", "Salesforce development", "engineering", ["salesforce development", "salesforce apex", "lightning components"]],
  ["abap", "SAP ABAP", "engineering", ["sap abap", "abap"]],
  ["it-support", "IT support", "engineering", ["it support", "desktop support", "hardware troubleshooting", "active directory"], { networking: 0.4 }],
  ["embedded", "Embedded systems", "engineering", ["embedded systems", "embedded c", "microcontrollers", "firmware"], { cpp: 0.4 }],
  ["game-development", "Game development", "engineering", ["game development", "unity3d", "unreal engine"]],
  // More data
  ["generative-ai", "Generative AI", "data", ["generative ai", "gen ai", "genai", "llms", "llm based", "llm apps", "large language models", "prompt engineering", "langchain"], { "machine-learning": 0.5 }],
  ["spark", "Spark and Hadoop", "data", ["spark and hadoop", "apache spark", "pyspark", "hadoop"], { etl: 0.5 }],
  ["statistics", "Statistics", "data", ["statistics", "statistical analysis", "hypothesis testing"], { "data-analysis": 0.4 }],
  ["data-warehousing", "Data warehousing", "data", ["data warehousing", "data warehouse", "snowflake", "redshift", "bigquery"], { etl: 0.5 }],
  // Product and projects
  ["product-roadmap", "Product roadmap", "product", ["product roadmap", "product strategy", "user stories", "product backlog"]],
  ["requirement-gathering", "Requirement gathering", "product", ["requirement gathering", "requirements gathering", "business requirements"], { "stakeholder-management": 0.4 }],
  ["project-planning", "Project planning", "product", ["project planning", "project management", "project plans", "project delivery"]],
  ["stakeholder-management", "Stakeholder management", "product", ["stakeholder management", "managing stakeholders", "managed stakeholders"]],
  // More design
  ["video-editing", "Video editing", "design", ["video editing", "premiere pro", "after effects", "final cut pro"]],
  ["interior-design", "Interior design", "design", ["interior design", "space planning", "sketchup"]],
  // More marketing
  ["brand-management", "Brand management", "marketing", ["brand management", "brand campaigns", "brand strategy"]],
  ["public-relations", "Public relations", "marketing", ["public relations", "press releases", "media relations"]],
  ["event-management", "Event management", "marketing", ["event management", "event planning", "organised events"]],
  // More sales
  ["retail-sales", "Retail sales", "sales", ["retail sales", "store sales", "showroom sales", "upselling"], { "customer-service": 0.4 }],
  ["property-sales", "Property sales", "sales", ["property sales", "real estate sales"]],
  ["insurance-sales", "Insurance sales", "sales", ["insurance sales", "selling insurance", "sold insurance"]],
  ["medical-sales", "Medical sales", "sales", ["medical sales", "pharma sales", "doctor visits"], { "field-sales": 0.6 }],
  // More finance
  ["auditing", "Auditing", "finance", ["auditing", "internal audit", "statutory audit", "audit reports"], { accounting: 0.5 }],
  ["income-tax", "Income tax", "finance", ["income tax", "direct tax", "tax returns"], { tds: 0.6, gst: 0.4 }],
  ["banking", "Banking operations", "finance", ["banking operations", "branch banking", "retail banking", "cash handling"]],
  ["credit-analysis", "Credit analysis", "finance", ["credit analysis", "loan processing", "credit appraisal", "underwriting"], { banking: 0.4 }],
  ["financial-modelling", "Financial modelling", "finance", ["financial modelling", "financial modeling", "budgeting and forecasting"], { excel: 0.3 }],
  // More HR
  ["employee-relations", "Employee relations", "hr", ["employee relations", "employee engagement", "grievance handling"]],
  ["training", "Training and development", "hr", ["training and development", "learning and development", "training sessions", "training programmes", "training programs"]],
  // Operations
  ["inventory", "Inventory management", "operations", ["inventory management", "stock management", "stock audits"]],
  ["logistics", "Logistics", "operations", ["logistics", "dispatch planning", "freight", "shipments"], { "supply-chain": 0.6 }],
  ["procurement", "Procurement", "operations", ["procurement", "vendor management", "purchase orders"]],
  ["warehouse-operations", "Warehouse operations", "operations", ["warehouse operations", "warehouse management", "picking and packing"], { inventory: 0.6 }],
  ["process-improvement", "Process improvement", "operations", ["process improvement", "lean manufacturing", "six sigma", "kaizen"]],
  ["supply-chain", "Supply chain", "operations", ["supply chain", "demand planning"], { logistics: 0.6 }],
  ["quality-control", "Quality control", "operations", ["quality control", "quality inspection", "iso 9001"]],
  ["safety", "Safety procedures", "operations", ["safety procedures", "workplace safety", "safety audits"]],
  ["driving", "Driving licence", "operations", ["driving licence", "driving license", "commercial licence"]],
  // Office
  ["office-admin", "Office administration", "admin", ["office administration", "office management", "facility management"]],
  ["data-entry", "Data entry", "admin", ["data entry", "typing speed"]],
  ["calendar-travel", "Calendar and travel", "admin", ["calendar and travel", "calendar management", "travel bookings", "scheduling meetings"]],
  ["front-desk", "Front desk", "admin", ["front desk", "front office", "reception", "visitor management"], { "guest-service": 0.6 }],
  ["ms-office", "MS Office", "admin", ["ms office", "microsoft office", "ms word", "powerpoint"], { excel: 0.6 }],
  // Legal
  ["contract-drafting", "Contract drafting", "legal", ["contract drafting", "drafting contracts", "legal drafting", "drafted contracts"]],
  ["legal-research", "Legal research", "legal", ["legal research", "case law"]],
  ["litigation", "Litigation", "legal", ["litigation", "court filings", "court hearings"]],
  ["company-law", "Company law", "legal", ["company law", "companies act", "secretarial compliance", "regulatory compliance"]],
  // Education
  ["teaching", "Teaching", "education", ["teaching", "taught classes", "taught students"]],
  ["lesson-planning", "Lesson planning", "education", ["lesson planning", "lesson plans", "curriculum"], { teaching: 0.6 }],
  ["student-assessment", "Student assessment", "education", ["student assessment", "exam preparation", "graded papers"], { teaching: 0.5 }],
  ["counselling", "Counselling", "education", ["counselling", "counseling"]],
  ["early-childhood", "Early childhood care", "education", ["early childhood care", "early childhood", "montessori"]],
  // Healthcare
  ["patient-care", "Patient care", "healthcare", ["patient care", "caring for patients", "cared for patients"]],
  ["nursing", "Nursing", "healthcare", ["nursing", "wound care", "vital signs"], { "patient-care": 0.4 }],
  ["pharmacy", "Pharmacy", "healthcare", ["pharmacy", "dispensing medicines", "dispensed medicines"]],
  ["lab-testing", "Lab testing", "healthcare", ["lab testing", "laboratory testing", "blood samples", "pathology"]],
  ["medical-coding", "Medical coding", "healthcare", ["medical coding", "icd-10", "cpt codes"]],
  ["physiotherapy", "Physiotherapy", "healthcare", ["physiotherapy", "rehabilitation exercises"], { "patient-care": 0.4 }],
  // Hospitality
  ["cooking", "Cooking", "hospitality", ["cooking", "food preparation", "menu planning", "kitchen operations"]],
  ["food-safety", "Food safety", "hospitality", ["food safety", "fssai", "hygiene standards"]],
  ["guest-service", "Guest service", "hospitality", ["guest service", "guest services", "guest relations"], { "customer-service": 0.6, "front-desk": 0.6 }],
  ["housekeeping", "Housekeeping", "hospitality", ["housekeeping", "room cleaning"]],
  ["table-service", "Table service", "hospitality", ["table service", "food service"], { "guest-service": 0.6 }],
  ["tour-planning", "Tour planning", "hospitality", ["tour planning", "tour packages", "travel packages", "itineraries"]],
  // Civil, mechanical and electrical
  ["autocad", "AutoCAD", "core", ["autocad", "auto cad"], { solidworks: 0.5 }],
  ["solidworks", "SolidWorks", "core", ["solidworks", "catia", "creo"], { autocad: 0.5 }],
  ["site-supervision", "Site supervision", "core", ["site supervision", "site execution", "construction site"]],
  ["quantity-estimation", "Quantity estimation", "core", ["quantity estimation", "quantity surveying", "boq"]],
  ["structural-design", "Structural design", "core", ["structural design", "staad pro", "etabs"], { autocad: 0.4 }],
  ["machine-maintenance", "Machine maintenance", "core", ["machine maintenance", "preventive maintenance", "breakdown maintenance"]],
  ["plc", "PLC and SCADA", "core", ["plc and scada", "plc", "scada"]],
  ["electrical-work", "Electrical work", "core", ["electrical work", "electrical wiring", "electrical maintenance", "electrical installation"]],
  ["production-planning", "Production planning", "core", ["production planning", "shop floor", "production line"]],
  // Trades and services
  ["security-duty", "Security duty", "trades", ["security duty", "security patrol", "gate security", "cctv monitoring"]],
  ["beauty-services", "Beauty services", "trades", ["beauty services", "hair styling", "salon services", "makeup services"]],
  ["tailoring", "Tailoring", "trades", ["tailoring", "stitching", "pattern making"]],
  ["plumbing", "Plumbing", "trades", ["plumbing", "pipe fitting"]],
  ["welding", "Welding", "trades", ["welding", "welded"]],
  // Added with the longer list of roles
  ["blockchain", "Blockchain", "engineering", ["blockchain", "solidity", "smart contracts", "web3"]],
  ["wordpress", "WordPress", "engineering", ["wordpress", "shopify", "woocommerce", "elementor"], { php: 0.4, "html-css": 0.4 }],
  ["ruby", "Ruby on Rails", "engineering", ["ruby on rails", "ruby"]],
  ["rpa", "RPA tools", "engineering", ["rpa tools", "rpa", "uipath", "automation anywhere", "power automate"]],
  ["mainframe", "Mainframe", "engineering", ["mainframe", "cobol", "jcl", "as400"]],
  ["vlsi", "VLSI design", "engineering", ["vlsi design", "vlsi", "verilog", "systemverilog", "vhdl", "fpga", "asic design"], { embedded: 0.3 }],
  ["robotics", "Robotics", "engineering", ["robotics", "robot programming"], { embedded: 0.4, plc: 0.3 }],
  ["technical-writing", "Technical writing", "product", ["technical writing", "user guides", "user manuals", "api documentation"], { "content-writing": 0.5 }],
  ["strategy", "Business strategy", "product", ["business strategy", "market research", "competitor analysis", "business planning"]],
  ["animation", "Animation", "design", ["animation", "motion graphics", "3d animation", "3d modelling", "autodesk maya"], { "video-editing": 0.4 }],
  ["photography", "Photography", "design", ["photography", "photo shoots", "adobe lightroom"], { photoshop: 0.4 }],
  ["fashion-design", "Fashion design", "design", ["fashion design", "apparel design", "garment design", "textile design"], { tailoring: 0.4 }],
  ["sound-editing", "Sound editing", "design", ["sound editing", "audio editing", "sound mixing", "pro tools"]],
  ["billing", "Billing and cash counter", "sales", ["billing and cash counter", "cash counter", "billing counter", "pos billing"], { "retail-sales": 0.5 }],
  ["journalism", "News reporting", "marketing", ["news reporting", "journalism", "news writing"], { "content-writing": 0.5 }],
  ["translation", "Translation", "marketing", ["translation", "translated documents", "transcription", "subtitling"]],
  ["wealth-management", "Investments and wealth", "finance", ["investments and wealth", "wealth management", "mutual funds", "portfolio management", "stock trading"], { banking: 0.4 }],
  ["risk-management", "Risk and fraud checks", "finance", ["risk and fraud checks", "risk management", "fraud detection", "anti money laundering", "kyc"], { "credit-analysis": 0.5 }],
  ["debt-collection", "Loan recovery", "finance", ["loan recovery", "debt collection", "payment collection", "overdue payments"]],
  ["claims", "Insurance claims", "finance", ["insurance claims", "claims processing", "claim settlement"]],
  ["merchandising", "Merchandising", "operations", ["merchandising", "visual merchandising", "product displays"], { "retail-sales": 0.4 }],
  ["import-export", "Import and export papers", "operations", ["import and export papers", "export documentation", "import documentation", "customs clearance"], { logistics: 0.5 }],
  ["sustainability", "Sustainability", "operations", ["sustainability", "sustainability reporting", "esg", "waste management"]],
  ["school-leadership", "School leadership", "education", ["school leadership", "school administration", "academic planning"], { teaching: 0.4 }],
  ["music-dance", "Music, dance and art", "education", ["music, dance and art", "music lessons", "dance lessons", "art classes"]],
  ["sports-coaching", "Sports coaching", "education", ["sports coaching", "physical education", "coached players"], { fitness: 0.5 }],
  ["library", "Library management", "education", ["library management", "library cataloguing"]],
  ["community-work", "Community work", "education", ["community work", "social work", "community outreach", "ngo projects"]],
  ["diagnosis", "Diagnosis and treatment", "healthcare", ["diagnosis and treatment", "patient diagnosis", "clinical examination", "opd"], { "patient-care": 0.4 }],
  ["dental-care", "Dental care", "healthcare", ["dental care", "dentistry", "root canal"]],
  ["medical-imaging", "Medical imaging", "healthcare", ["medical imaging", "x-ray", "radiology", "ct scan", "mri", "ultrasound"]],
  ["nutrition", "Diet planning", "healthcare", ["diet planning", "diet plans", "nutrition"]],
  ["eye-care", "Eye testing", "healthcare", ["eye testing", "optometry", "refraction"]],
  ["animal-health", "Animal health", "healthcare", ["animal health", "veterinary"]],
  ["first-aid", "First aid and emergency care", "healthcare", ["first aid and emergency care", "first aid", "emergency care", "basic life support"], { "patient-care": 0.4 }],
  ["clinical-research", "Clinical research", "healthcare", ["clinical research", "clinical trials", "pharmacovigilance", "regulatory affairs"]],
  ["chemistry", "Chemical testing", "healthcare", ["chemical testing", "chemical analysis", "hplc", "titration"], { "lab-testing": 0.4 }],
  ["baking", "Baking", "hospitality", ["baking", "pastry", "cake decoration"], { cooking: 0.5 }],
  ["beverages", "Coffee and drinks", "hospitality", ["coffee and drinks", "bartending", "coffee making", "cocktails", "mixology"], { "table-service": 0.4 }],
  ["building-design", "Building design", "core", ["building design", "architectural design", "architectural drawings", "revit"], { autocad: 0.5 }],
  ["machine-operation", "Machine operation", "core", ["machine operation", "cnc", "vmc", "lathe", "milling machine"], { "machine-maintenance": 0.4 }],
  ["hvac", "AC and refrigeration", "trades", ["ac and refrigeration", "hvac", "air conditioning", "ac repair", "refrigeration"]],
  ["carpentry", "Carpentry", "trades", ["carpentry", "furniture making", "furniture fitting", "woodwork"]],
  ["painting", "Wall and spray painting", "trades", ["wall and spray painting", "wall painting", "spray painting", "house painting", "powder coating"]],
  ["masonry", "Masonry and tiling", "trades", ["masonry and tiling", "masonry", "tiling", "brickwork", "plastering"]],
  ["vehicle-repair", "Vehicle repair", "trades", ["vehicle repair", "car repair", "bike repair", "vehicle servicing", "engine repair"]],
  ["electronics-repair", "Electronics repair", "trades", ["electronics repair", "mobile repair", "laptop repair", "soldering", "circuit boards"]],
  ["solar", "Solar installation", "trades", ["solar installation", "solar panels", "solar pv", "solar systems"], { "electrical-work": 0.4 }],
  ["cabling", "Fibre and cabling", "trades", ["fibre and cabling", "optical fibre", "fibre splicing", "structured cabling", "cctv installation"], { networking: 0.4 }],
  ["heavy-equipment", "Forklift and crane operation", "trades", ["forklift and crane operation", "forklift", "crane operation", "excavator", "jcb"]],
  ["fitness", "Fitness training", "trades", ["fitness training", "personal training", "gym training", "yoga classes", "workout plans"]],
  ["gardening", "Gardening", "trades", ["gardening", "landscaping", "lawn care"], { farming: 0.4 }],
  ["farming", "Farming", "trades", ["farming", "crop management", "irrigation", "agronomy"], { gardening: 0.4 }],
  ["jewellery", "Jewellery making", "trades", ["jewellery making", "stone setting", "gold work"]],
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
