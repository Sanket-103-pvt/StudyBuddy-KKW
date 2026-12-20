import type { MetadataRoute } from "next";
import indexData from "@/content/index.json";

const BASE = "https://www.studybuddykkw.dev";

interface IndexItem {
  id: string;
  lastUpdated: string;
  indexable?: boolean;
}

export default function sitemap(): MetadataRoute.Sitemap {
  // Only real content pages. Tool/navigation screens (analytics, countdown,
  // pyq, contribute) and noindex subjects stay out of the sitemap.
  const staticPages = ["", "/calculator", "/about", "/contact", "/support", "/privacy", "/terms"];
  const entries: MetadataRoute.Sitemap = staticPages.map((p) => ({ url: `${BASE}${p}` }));

  for (const [year, subjects] of Object.entries(indexData as Record<string, IndexItem[]>)) {
    entries.push({ url: `${BASE}/${year}` });
    for (const s of subjects) {
      if (s.indexable === false) continue;
      entries.push({ url: `${BASE}/${year}/${s.id}`, lastModified: s.lastUpdated });
    }
  }
  return entries;
}
