import type { MetadataRoute } from "next";
import { POLICY_LINKS, SITE } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE.url}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${SITE.url}/seva-trust`, changeFrequency: "monthly", priority: 0.9 },
    ...POLICY_LINKS.map((l) => ({ url: `${SITE.url}${l.href}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}
