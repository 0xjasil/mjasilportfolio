import type { CmsProject } from "@frontend/types/cms-types";

/**
 * Domains the portfolio shows instead of client and project names.
 * Admin pages can add more; the list here is only the starting set.
 */
export const DEFAULT_PROJECT_CATEGORIES = [
  "E-commerce Platforms",
  "Admin Panels & Dashboards",
  "Learning Management Systems (LMS)",
  "Static & Dynamic Websites",
  "Content Management Systems (CMS)",
  "CRM & Business Management Systems",
  "Event Management Platforms",
  "Inventory & Product Management Systems",
  "Full-Stack Web Applications",
  "REST API Development & Integration",
];

export function projectCategories(project: {
  details: Pick<CmsProject["details"], "categories">;
}): string[] {
  return (project.details.categories ?? [])
    .map((name) => name.trim())
    .filter(Boolean);
}

/** Label used in place of a client name. */
export function primaryCategory(project: {
  details: Pick<CmsProject["details"], "categories">;
}): string {
  return projectCategories(project)[0] || "Selected Work";
}

/** Second line of the label: the other categories, joined. */
export function secondaryCategory(project: {
  details: Pick<CmsProject["details"], "categories">;
}): string {
  return projectCategories(project).slice(1).join(" · ");
}

export function caseLabel(index: number): string {
  return `Case ${String(Math.max(0, index) + 1).padStart(2, "0")}`;
}
