/** The job someone wanted to answer before they had a profile. Kept on this device until they answer or sign out. */
export type WantedJob = { id: string; title: string; company: string };

const KEY = "hireorbit-wanted-job";

export function wantedJob(): WantedJob | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null");
    return ["id", "title", "company"].every((part) => typeof saved?.[part] === "string") ? saved : undefined;
  } catch {
    return undefined;
  }
}

export function keepWantedJob(job: WantedJob | undefined) {
  try {
    if (job) localStorage.setItem(KEY, JSON.stringify({ id: job.id, title: job.title, company: job.company }));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage can be blocked. They can open the job again after signing in.
  }
}
