import type { MetadataRoute } from "next";
import { resolveSiteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = resolveSiteUrl();
  const lastModified = new Date("2026-12-20");
  return [
    {
      url: new URL("/", base).toString(),
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: new URL("/about", base).toString(),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: new URL("/onboarding", base).toString(),
      lastModified,
      changeFrequency: "monthly",
      priority: 0.6,
    },
  ];
}
