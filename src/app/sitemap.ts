import type { MetadataRoute } from "next";

const BASE_URL = "https://chalkup.online";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: BASE_URL,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${BASE_URL}/tutors`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${BASE_URL}/post-requirement`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
  ];
}
