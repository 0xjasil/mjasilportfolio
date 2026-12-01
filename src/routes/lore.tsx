import { createFileRoute } from "@tanstack/react-router";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn,
} from "@/backend/api/cms-server-fns";
import { buildPageHead } from "@/frontend/lib/seo";
import { GalleryPage } from "@/frontend/pages/GalleryPage";

export const Route = createFileRoute("/lore")({
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.publicBootstrap,
      queryFn: () => getPortfolioBootstrapFn(),
    });
  },
  component: GalleryPage,
  head: ({ loaderData }) =>
    buildPageHead({
      title: "Gallery — Mohamed Jasil",
      description:
        "Gallery — visual showcase of full-stack web builds, software systems, and AI-powered creative content by Mohamed Jasil.",
      path: "/lore",
      image: loaderData?.loreCards[0]?.src,
      type: "website",
    }),
});
