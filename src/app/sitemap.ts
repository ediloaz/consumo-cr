import {
  appliancePagePath,
  APPLIANCE_PAGES,
} from "@/data/content/appliance-pages";
import type { MetadataRoute } from "next";
import { contentLastModified } from "./_seo/last-modified";
import { absoluteUrl } from "./_seo/metadata";

/** The home page and every appliance page, with their last real change. */
export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = contentLastModified();
  return [
    { url: absoluteUrl("/"), lastModified },
    ...APPLIANCE_PAGES.map((page) => ({
      url: absoluteUrl(appliancePagePath(page)),
      lastModified,
    })),
  ];
}
