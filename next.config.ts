import type { NextConfig } from "next";

export default {
  // The model is 34 MB and its folder names the version, so a browser should download it only once.
  headers: async () => [{ source: "/ai/gte-small/:file*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }],
} satisfies NextConfig;
