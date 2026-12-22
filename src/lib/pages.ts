/** The information pages linked from the header and the footer. */
export const PAGES = [
  { href: "/how-it-works", name: "How it works" },
  { href: "/faq", name: "FAQ" },
  { href: "/support", name: "Support" },
  { href: "/about", name: "About" },
  { href: "/privacy", name: "Privacy" },
];

/** The one place to change the public contact address. */
export const SUPPORT_EMAIL = "umangraj879@gmail.com";
export const SUPPORT_LINK = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("HireOrbit support")}`;
