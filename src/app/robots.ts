import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://travelbuddyfinder.vercel.app";
  
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/dashboard/", "/admin/", "/messages/", "/trips/*/create", "/trips/*/edit"],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
