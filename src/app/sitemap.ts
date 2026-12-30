import type { MetadataRoute } from "next";
import { openJobs, SITE } from "@/lib/jobs";

export const dynamic = "force-dynamic";

/** Only the job pages are open to search engines, so only they are listed. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const jobs = await openJobs();
  return [{ url: `${SITE}/jobs` }, ...jobs.map(({ id, postedAt }) => ({ url: `${SITE}/jobs/${id}`, lastModified: postedAt }))];
}
