/** Rebuilds the link from the profile name, so nothing else in the text can become a link. */
export function linkedinProfile(value: string): string | undefined {
  const match = value.trim().match(/^(?:https?:\/\/)?(?:[a-z]{2,3}\.)?linkedin\.com\/in\/([\w%-]+)\/?(?:\?.*)?$/i);
  return match ? `https://www.linkedin.com/in/${match[1]}` : undefined;
}
