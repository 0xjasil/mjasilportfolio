import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
  });

  it("matches a page for / instead of falling back to not found", () => {
    const matches = router.matchRoutes("/");
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    expect(matches.at(-1)?.routeId).toBe("/");
  });

  it("matches the /about route", () => {
    const matches = router.matchRoutes("/about");
    expect(matches.at(-1)?.routeId).toBe("/about");
  });

  it("matches the /work route", () => {
    const matches = router.matchRoutes("/work");
    expect(matches.at(-1)?.routeId).toBe("/work/");
  });

  it("matches the /work/moodest case study route", () => {
    const matches = router.matchRoutes("/work/moodest");
    expect(matches.at(-1)?.routeId).toBe("/work/$slug");
  });

  it("matches the /lore route", () => {
    const matches = router.matchRoutes("/lore");
    expect(matches.at(-1)?.routeId).toBe("/lore");
  });

  it("matches the /contact route", () => {
    const matches = router.matchRoutes("/contact");
    expect(matches.at(-1)?.routeId).toBe("/contact");
  });

  it("matches the /admin dashboard route", () => {
    const matches = router.matchRoutes("/admin");
    expect(matches.at(-1)?.routeId).toBe("/admin/");
  });

  it("matches the /admin/login route", () => {
    const matches = router.matchRoutes("/admin/login");
    expect(matches.at(-1)?.routeId).toBe("/admin/login");
  });

  it("matches the /admin/projects route", () => {
    const matches = router.matchRoutes("/admin/projects");
    expect(matches.at(-1)?.routeId).toBe("/admin/projects/");
  });

  it("matches the /admin/projects/$id editor route", () => {
    const matches = router.matchRoutes("/admin/projects/proj-fcbarcelona");
    expect(matches.at(-1)?.routeId).toBe("/admin/projects/$id");
  });

  it("matches the /admin/lore route", () => {
    const matches = router.matchRoutes("/admin/lore");
    expect(matches.at(-1)?.routeId).toBe("/admin/lore");
  });

  it("matches the /admin/pages route", () => {
    const matches = router.matchRoutes("/admin/pages");
    expect(matches.at(-1)?.routeId).toBe("/admin/pages");
  });

  it("matches the /admin/inquiries route", () => {
    const matches = router.matchRoutes("/admin/inquiries");
    expect(matches.at(-1)?.routeId).toBe("/admin/inquiries");
  });
});
