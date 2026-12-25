export type OutreachEmail = { to: string; subject: string; body: string };

export function writeOutreach(to: string, name: string, jobTitle: string, skills: string[]): OutreachEmail {
  const role = jobTitle || "a role";
  const reason = skills.length ? ` Your experience with ${skills.join(" and ")} stood out.` : "";
  return {
    to,
    subject: `${role}: are you open to a chat?`,
    body: `Hi ${name.split(" ")[0]},\n\nI am hiring for ${role} and your profile looks like a good fit.${reason}\n\nWould you be open to a short call this week?\n`,
  };
}

/** Opens a filled in Gmail draft. The recruiter still presses Send. */
export function gmailLink({ to, subject, body }: OutreachEmail): string {
  return `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export function mailLink({ to, subject, body }: OutreachEmail): string {
  return `mailto:${encodeURIComponent(to).replace("%40", "@")}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

/** WhatsApp needs the country code. A plain ten digit number is taken as Indian. */
export function whatsappLink(phone: string, message: string): string {
  const digits = phone.replace(/\D/g, "").replace(/^0+/, "");
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(message)}`;
}

export function callLink(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}
