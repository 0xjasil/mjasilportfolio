export const SITE_META = {
  name: "Mohamed Jasil",
  role: "Software Developer",
  url: "https://mjasilof.vercel.app",
  email: "contact@mjasil.vercel.app",
  location: "Calicut, Kerala, India",
  github: "https://github.com/0xjasil",
  linkedin: "https://linkedin.com/in/mjasil",
  defaultTitle: "Mohamed Jasil — Software Developer",
  defaultDescription:
    "Mohamed Jasil is a software developer based in Kerala, India, building modern websites, scalable full-stack applications, REST APIs, and AI-powered digital experiences.",
  defaultImage: "https://mjasilof.vercel.app/projects/moodest.svg",
  keywords:
    "Mohamed Jasil, Software Developer, Full-Stack Developer, React, Next.js, Vite, TypeScript, Node.js, Express, PostgreSQL, MongoDB, Kerala, India",
} as const;

import { optimizeCdnImage } from "./cdn";

export function resolveAbsoluteUrl(srcOrPath: string): string {
  if (!srcOrPath) return SITE_META.defaultImage;
  if (srcOrPath.startsWith("http://") || srcOrPath.startsWith("https://")) {
    return srcOrPath;
  }
  const normalized = srcOrPath.startsWith("/") ? srcOrPath : `/${srcOrPath}`;
  return `${SITE_META.url}${normalized}`;
}

export interface PageMetaInput {
  title: string;
  description?: string | undefined;
  path?: string | undefined;
  image?: string | undefined;
  type?: "website" | "article" | "profile" | undefined;
  noindex?: boolean | undefined;
}

export function buildPageHead({
  title,
  description = SITE_META.defaultDescription,
  path = "/",
  image = SITE_META.defaultImage,
  type = "website",
  noindex = false,
}: PageMetaInput) {
  const canonical = resolveAbsoluteUrl(path);
  // Social previews get the same automatic format/quality as in-page images.
  const ogImage = optimizeCdnImage(resolveAbsoluteUrl(image), 1200);

  return {
    meta: [
      { title },
      { name: "description", content: description },
      {
        name: "robots",
        content: noindex ? "noindex, nofollow" : "index, follow",
      },
      { property: "og:site_name", content: SITE_META.name },
      { property: "og:type", content: type },
      { property: "og:url", content: canonical },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:image", content: ogImage },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: description },
      { name: "twitter:image", content: ogImage },
    ],
    links: [{ rel: "canonical", href: canonical }],
  };
}

export function buildPortfolioJsonLd(): string {
  return JSON.stringify({
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        name: SITE_META.name,
        jobTitle: SITE_META.role,
        url: SITE_META.url,
        email: SITE_META.email,
        address: {
          "@type": "PostalAddress",
          addressLocality: "Calicut",
          addressRegion: "Kerala",
          addressCountry: "IN",
        },
        worksFor: {
          "@type": "Organization",
          name: "Willowy Infotech",
        },
        sameAs: [SITE_META.github, SITE_META.linkedin, SITE_META.url],
        knowsAbout: [
          "React",
          "Next.js",
          "TypeScript",
          "Node.js",
          "Express.js",
          "PostgreSQL",
          "MongoDB",
          "REST APIs",
          "AI Tools",
        ],
      },
      {
        "@type": "WebSite",
        name: `${SITE_META.name} — Portfolio`,
        url: SITE_META.url,
        description: SITE_META.defaultDescription,
      },
    ],
  });
}
