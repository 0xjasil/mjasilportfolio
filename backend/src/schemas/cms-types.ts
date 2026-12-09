import { z } from "zod";

export const vimeoVideoSchema = z.object({
  id: z.string().min(1),
  url: z.string().min(1),
  thumb: z.string().default(""),
  vertical: z.boolean().optional(),
  start: z.number().min(0).optional(),
  title: z.string().optional(),
});

export const projectSlideSchema = z.object({
  type: z.enum(["horizontal", "verticals", "stills"]),
  videos: z.array(vimeoVideoSchema).optional(),
  images: z
    .array(
      z.object({
        src: z.string().min(1),
        alt: z.string().default(""),
      })
    )
    .optional(),
});

export const projectDetailsSchema = z.object({
  relevance: z.string().default(""),
  categories: z.array(z.string().min(1)).default([]),
  services: z.array(z.array(z.string())).default([]),
  credits: z.array(z.array(z.string())).default([]),
  slides: z.array(projectSlideSchema).default([]),
  stills: z.array(z.string()).optional(),
  links: z
    .array(
      z.object({
        label: z.string().min(1),
        url: z.string().min(1),
      })
    )
    .default([]),
});

export const cmsProjectSchema = z.object({
  id: z.string().min(1),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-zA-Z0-9_-]+$/, "Slug can only contain letters, numbers, - and _"),
  client: z.string().min(1, "Client name is required"),
  project: z.string().min(1, "Project title is required"),
  extra: z.string().optional(),
  image: z.string().min(1, "Cover image URL is required"),
  thumb: z.string().default(""),
  cat: z.array(z.enum(["production", "creative"])).default(["production"]),
  highlight: z.boolean().default(false),
  published: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
  vimeo: vimeoVideoSchema.nullable().default(null),
  details: projectDetailsSchema,
  updatedAt: z.string().default(() => new Date().toISOString()),
});

export const cmsLoreCardSchema = z.object({
  id: z.string().min(1),
  n: z.number().int().min(1),
  title: z.string().min(1, "Caption is required"),
  src: z.string().min(1, "Image URL is required"),
  w: z.number().int().min(1).default(1000),
  h: z.number().int().min(1).default(1000),
  published: z.boolean().default(true),
  sortOrder: z.number().int().min(0).default(0),
});

export const aboutTextPartSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("text"),
    value: z.string(),
  }),
  z.object({
    type: z.literal("note"),
    line1: z.string(),
    line2: z.string(),
  }),
]);

export const aboutPillarSchema = z.object({
  num: z.string(),
  title: z.string(),
  text: z.string(),
});

export const aboutSectionSchema = z.object({
  label: z.string(),
  parts: z.array(aboutTextPartSchema),
  items: z.array(aboutPillarSchema).nullable(),
});

export const skillGroupSchema = z.object({
  category: z.string(),
  technologies: z.string(),
});

export const DEFAULT_SKILLS = [
  {
    category: "Frontend",
    technologies: "React, Next.js, Vite, JavaScript, TypeScript",
  },
  {
    category: "Backend",
    technologies: "Node.js, Express.js, REST APIs",
  },
  {
    category: "Database",
    technologies: "MongoDB, MySQL, PostgreSQL",
  },
  {
    category: "Styling",
    technologies: "Tailwind CSS, Material UI",
  },
  {
    category: "Tools",
    technologies: "Git, GitHub, Postman",
  },
  {
    category: "Other",
    technologies: "AI Tools, AI Video Creation",
  },
];

export const cmsSiteContentSchema = z.object({
  home: z.object({
    name: z.string().min(1).default("Mohamed Jasil"),
    logo: z.string().min(1),
    taglineLine1: z.string().min(1),
    taglineLine2: z.string().min(1),
  }),
  seo: z.object({
    title: z.string().min(1),
    description: z.string().min(1),
  }),
  aboutSections: z.array(aboutSectionSchema),
  skills: z.array(skillGroupSchema).default(DEFAULT_SKILLS),
  contact: z.object({
    headline: z.string().default("Have an idea or project in mind?"),
    subline: z
      .string()
      .default("Let's connect and build something meaningful together."),
    experienceSummary: z
      .string()
      .default("Software Developer · Willowy Infotech"),
    location: z.string().default("Calicut, Kerala, India"),
    githubUrl: z.string().default("https://github.com/0xjasil"),
    linkedinUrl: z.string().default("https://linkedin.com/in/mjasil"),
    portfolioUrl: z.string().default("https://mjasilof.vercel.app"),
    email: z.string().email(),
    phone: z.string().min(1),
    phoneHref: z.string().min(1),
    addressLine1: z.string().min(1),
    addressLine2: z.string().default(""),
    instagram: z.string().min(1),
    services: z.array(z.string()),
    team: z.array(
      z.object({
        role: z.string(),
        name: z.string(),
      })
    ),
  }),
});

export const inquiryInputSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(120),
  email: z.string().trim().email("Valid email is required"),
  brand: z.string().trim().max(120).optional().default(""),
  scope: z.string().trim().min(1).max(120),
  budget: z.string().trim().min(1).max(80),
  message: z.string().trim().min(10, "Tell us a little more about the brief").max(3000),
});

export const cmsInquirySchema = inquiryInputSchema.extend({
  id: z.string().min(1),
  status: z.enum(["new", "reviewed", "archived"]).default("new"),
  createdAt: z.string(),
});

export const cloudinaryUploadSchema = z.object({
  dataUrl: z
    .string()
    .min(20)
    .regex(
      /^data:image\/(png|jpe?g|webp|gif|svg\+xml|avif);base64,[A-Za-z0-9+/=]+$/i,
      "Upload must be a base64 encoded image file"
    ),
  fileName: z.string().trim().min(1).max(160).optional(),
  folder: z.string().trim().min(1).max(80).optional().default("portfolio"),
  width: z.number().int().min(1).max(10000).optional(),
  height: z.number().int().min(1).max(10000).optional(),
});

export type CloudinaryUploadInput = z.infer<typeof cloudinaryUploadSchema>;

export const cmsDatabaseSchema = z.object({
  projects: z.array(cmsProjectSchema),
  loreCards: z.array(cmsLoreCardSchema),
  siteContent: cmsSiteContentSchema,
  inquiries: z.array(cmsInquirySchema),
});

export type CmsProject = z.infer<typeof cmsProjectSchema>;
export type CmsLoreCard = z.infer<typeof cmsLoreCardSchema>;
export type CmsAboutSection = z.infer<typeof aboutSectionSchema>;
export type CmsSiteContent = z.infer<typeof cmsSiteContentSchema>;
export type CmsInquiry = z.infer<typeof cmsInquirySchema>;
export type InquiryInput = z.infer<typeof inquiryInputSchema>;
export type CmsDatabase = z.infer<typeof cmsDatabaseSchema>;

export function parseVimeoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  if (/^\d{5,}$/.test(trimmed)) return trimmed;
  const match = trimmed.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  return match?.[1] ?? null;
}
