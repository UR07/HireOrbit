import type { Family } from "./types";

const CITIES: Record<string, string[]> = {
  Bengaluru: ["bengaluru", "bangalore"],
  Hyderabad: ["hyderabad", "secunderabad"],
  Chennai: ["chennai", "madras"],
  Pune: ["pune"],
  Mumbai: ["mumbai", "navi mumbai", "thane", "bombay"],
  "Delhi NCR": ["delhi", "new delhi", "noida", "greater noida", "gurugram", "gurgaon", "ghaziabad", "faridabad", "ncr"],
  Kolkata: ["kolkata", "calcutta"],
  Ahmedabad: ["ahmedabad", "gandhinagar"],
  Jaipur: ["jaipur"],
  Kochi: ["kochi", "cochin", "ernakulam"],
  Indore: ["indore"],
  Chandigarh: ["chandigarh", "mohali", "panchkula"],
  Lucknow: ["lucknow"],
  Patna: ["patna"],
  Bhubaneswar: ["bhubaneswar"],
  Coimbatore: ["coimbatore"],
  Mysuru: ["mysuru", "mysore"],
  // Anand, Gaya and Kota are also names of people, so they count only next to their state.
  Agartala: ["agartala"],
  Agra: ["agra"],
  Aizawl: ["aizawl"],
  Ajmer: ["ajmer"],
  Aligarh: ["aligarh"],
  Ambala: ["ambala"],
  Amritsar: ["amritsar"],
  Anand: ["anand, gujarat"],
  Asansol: ["asansol"],
  Aurangabad: ["aurangabad", "chhatrapati sambhajinagar", "sambhajinagar"],
  Bareilly: ["bareilly"],
  Belagavi: ["belagavi", "belgaum"],
  Bhagalpur: ["bhagalpur"],
  Bhavnagar: ["bhavnagar"],
  Bhilai: ["bhilai", "durg"],
  Bhopal: ["bhopal"],
  Bikaner: ["bikaner"],
  Bilaspur: ["bilaspur"],
  Bokaro: ["bokaro"],
  Cuttack: ["cuttack"],
  Dehradun: ["dehradun"],
  Dhanbad: ["dhanbad"],
  Dharamshala: ["dharamshala", "dharamsala"],
  Dimapur: ["dimapur"],
  Durgapur: ["durgapur"],
  Erode: ["erode"],
  Gangtok: ["gangtok"],
  Gaya: ["gaya, bihar", "bodh gaya"],
  Goa: ["goa", "panaji", "panjim", "margao"],
  Gorakhpur: ["gorakhpur"],
  Guntur: ["guntur"],
  Guwahati: ["guwahati", "gauhati"],
  Gwalior: ["gwalior"],
  Haridwar: ["haridwar"],
  Hisar: ["hisar"],
  "Hubballi Dharwad": ["hubballi", "hubli", "dharwad"],
  Imphal: ["imphal"],
  Itanagar: ["itanagar"],
  Jabalpur: ["jabalpur"],
  Jalandhar: ["jalandhar"],
  Jammu: ["jammu"],
  Jamnagar: ["jamnagar"],
  Jamshedpur: ["jamshedpur"],
  Jhansi: ["jhansi"],
  Jodhpur: ["jodhpur"],
  Kannur: ["kannur"],
  Kanpur: ["kanpur"],
  Karnal: ["karnal"],
  Kohima: ["kohima"],
  Kolhapur: ["kolhapur"],
  Kollam: ["kollam"],
  Kota: ["kota, rajasthan"],
  Kozhikode: ["kozhikode", "calicut"],
  Leh: ["leh"],
  Ludhiana: ["ludhiana"],
  Madurai: ["madurai"],
  Mangaluru: ["mangaluru", "mangalore"],
  Meerut: ["meerut"],
  Moradabad: ["moradabad"],
  Muzaffarpur: ["muzaffarpur"],
  Nagpur: ["nagpur"],
  Nashik: ["nashik", "nasik"],
  Nellore: ["nellore"],
  Panipat: ["panipat"],
  Patiala: ["patiala"],
  "Port Blair": ["port blair", "sri vijaya puram"],
  Prayagraj: ["prayagraj", "allahabad"],
  Puducherry: ["puducherry", "pondicherry"],
  Raipur: ["raipur"],
  Rajkot: ["rajkot"],
  Ranchi: ["ranchi"],
  Rohtak: ["rohtak"],
  Roorkee: ["roorkee"],
  Rourkela: ["rourkela"],
  Salem: ["salem"],
  Shillong: ["shillong"],
  Shimla: ["shimla"],
  Siliguri: ["siliguri"],
  Silvassa: ["silvassa"],
  Solapur: ["solapur"],
  Srinagar: ["srinagar"],
  Surat: ["surat"],
  Thiruvananthapuram: ["thiruvananthapuram", "trivandrum"],
  Thrissur: ["thrissur", "trichur"],
  Tiruchirappalli: ["tiruchirappalli", "trichy"],
  Tirunelveli: ["tirunelveli"],
  Tirupati: ["tirupati"],
  Tiruppur: ["tiruppur", "tirupur"],
  Udaipur: ["udaipur"],
  Ujjain: ["ujjain"],
  Vadodara: ["vadodara", "baroda"],
  Varanasi: ["varanasi", "banaras", "benares"],
  Vellore: ["vellore"],
  Vijayawada: ["vijayawada"],
  Visakhapatnam: ["visakhapatnam", "vizag"],
  Warangal: ["warangal"],
};

export const CITY_NAMES = Object.keys(CITIES).sort();

/** The first known city in the text, under one standard name. */
export function findCity(text: string): string | undefined {
  let found: { city: string; at: number } | undefined;
  for (const [city, names] of Object.entries(CITIES)) {
    const at = text.search(new RegExp(`\\b(?:${names.join("|")})\\b`, "i"));
    if (at >= 0 && (!found || at < found.at)) found = { city, at };
  }
  return found?.city;
}

const TITLE_FAMILIES: [Family, RegExp][] = [
  ["testing", /\b(qa|sdet|tester|test (?:engineer|analyst|lead|automation)|quality (?:engineer|analyst|assurance)|automation engineer|testing)\b/i],
  ["data", /\b(data (?:analyst|scientist|engineer)|business analyst|bi (?:analyst|developer)|machine learning|analytics)\b/i],
  ["design", /\b(designer|ux|ui\/ux|product design)\b/i],
  ["support", /\b(customer (?:support|service|care|success)|support (?:executive|associate|specialist|agent|representative)|call cent(?:re|er)|bpo|helpdesk|help desk)\b/i],
  ["sales", /\b(sales|business development|account (?:executive|manager)|telecaller|inside sales)\b/i],
  ["marketing", /\b(marketing|seo|content writer|copywriter|social media)\b/i],
  ["finance", /\b(accountant|accounts (?:executive|assistant|manager)|finance|financial|audit|auditor|tax)\b/i],
  ["hr", /\b(hr|human resources|recruiter|talent acquisition)\b/i],
  ["engineering", /\b(developer|software engineer|programmer|full ?stack|back ?end|front ?end|devops|sre|web development|software development|engineer)\b/i],
];

export function titleFamily(title: string): Family | undefined {
  return TITLE_FAMILIES.find(([, pattern]) => pattern.test(title))?.[0];
}

const TECH: Family[] = ["testing", "engineering", "data"];
const CUSTOMER_FACING: Family[] = ["sales", "support", "marketing"];

/** How far experience in one kind of role carries over to another, 0 to 1. */
export function familyTransfer(from: Family | undefined, to: Family | undefined): number {
  if (!from || !to) return 0;
  if (from === to) return 1;
  if (TECH.includes(from) && TECH.includes(to)) return 0.4;
  if (CUSTOMER_FACING.includes(from) && CUSTOMER_FACING.includes(to)) return 0.4;
  return 0;
}

const COURSES: Partial<Record<Family, RegExp>> = {
  testing: /computer|software|information (?:technology|science)|\bbca\b|\bmca\b|electronics|testing/i,
  engineering: /computer|software|information (?:technology|science)|\bbca\b|\bmca\b|electronics|web development/i,
  data: /computer|information (?:technology|science)|\bbca\b|\bmca\b|statistics|mathematics|data|economics/i,
  design: /design|fine arts|visual|human computer/i,
  sales: /business|management|commerce|\bbba\b|\bmba\b|marketing|sales/i,
  support: /business|commerce|\bbba\b|\bb\.?com\b|english|communication|hospitality|arts/i,
  marketing: /marketing|business|\bbba\b|\bmba\b|communication|journalism|english/i,
  finance: /commerce|account|finance|\bb\.?com\b|\bm\.?com\b|tally|taxation|chartered/i,
  hr: /human resource|psychology|management|\bbba\b|\bmba\b|social work/i,
};

export function courseFits(course: string, family: Family): boolean {
  return COURSES[family]?.test(course) ?? false;
}
