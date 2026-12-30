import type { MetadataRoute } from "next";
import { SITE } from "@/lib/jobs";

/** Pages say for themselves whether they may be listed. A crawler has to open a page to read that. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` };
}
