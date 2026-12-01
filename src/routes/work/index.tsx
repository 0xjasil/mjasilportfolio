import { createFileRoute, useSearch } from "@tanstack/react-router";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn,
} from "@/backend/api/cms-server-fns";
import { buildPageHead } from "@/frontend/lib/seo";
import { WorkPage } from "@/frontend/pages/WorkPage";

type WorkSearch = {
  cat?: "production" | "creative";
};

export const Route = createFileRoute("/work/")({
  validateSearch: (search: Record<string, unknown>): WorkSearch => {
    const c = search["cat"];
    if (c === "production" || c === "creative") return { cat: c };
    return {};
  },
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.publicBootstrap,
      queryFn: () => getPortfolioBootstrapFn(),
    });
  },
  component: WorkRouteComponent,
  head: ({ loaderData }) =>
    buildPageHead({
      title: "Work — Mohamed Jasil",
      description:
        "Featured full-stack platforms, e-commerce systems, LMS, marathon portals, and corporate web builds by Mohamed Jasil.",
      path: "/work",
      image: loaderData?.projects[0]?.image,
      type: "website",
    }),
});

function WorkRouteComponent() {
  const { cat } = useSearch({ from: "/work/" });
  return <WorkPage cat={cat} />;
}
