import type { MetadataRoute } from "next"
import { appOrigin } from "@/lib/url"

const siteUrl = appOrigin()

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/explore", "/assets/", "/logo.png", "/og-image.jpg", "/favicon.ico"],
      disallow: [
        "/api/",
        "/dashboard/",
        "/dashboard",
        "/sysa",
        "/login",
        "/change-password",
        "/forgot-password",
        "/reset-password",
        "/settings",
        "/prototype",
        "/share/",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  }
}
