import type { MetadataRoute } from "next"

const siteUrl = "https://vaakya.ai"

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
        "/share/",
      ],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  }
}
