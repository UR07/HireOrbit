import type { NextConfig } from "next";

const OLD_ADDRESSES = ["hire-orbit-jobs.vercel.app", "hireorbitapp.vercel.app"];

export default {
  // The model is 34 MB and its folder names the version, so a browser should download it only once.
  headers: async () => [{ source: "/ai/gte-small/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }],
  // Links shared before the move keep working. Not permanent, so browsers never hold on to it.
  redirects: async () => OLD_ADDRESSES.map((host) => ({
    source: "/:path*",
    has: [{ type: "host" as const, value: host.replaceAll(".", "\\.") }],
    destination: "https://hireorbit.space/:path*",
    permanent: false,
  })),
} satisfies NextConfig;
