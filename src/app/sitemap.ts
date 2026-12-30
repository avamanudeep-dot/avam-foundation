import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";

const PAGES = ["", "/about", "/membership", "/clubs", "/support", "/our-work", "/gallery", "/helping-hands", "/merit", "/contact", "/register"];

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((path) => ({ url: SITE + path, changeFrequency: "weekly", priority: path ? 0.7 : 1 }));
}
