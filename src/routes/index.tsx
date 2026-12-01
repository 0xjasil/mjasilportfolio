import { createFileRoute } from "@tanstack/react-router";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn,
} from "@/backend/api/cms-server-fns";
import { SITE_META, buildPageHead } from "@/frontend/lib/seo";
import { HomePage } from "@/frontend/pages/HomePage";

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.publicBootstrap,
      queryFn: () => getPortfolioBootstrapFn(),
    });
  },
  component: HomePage,
  head: ({ loaderData }) =>
    buildPageHead({
      title: loaderData?.siteContent.seo.title || SITE_META.defaultTitle,
      description:
        loaderData?.siteContent.seo.description || SITE_META.defaultDescription,
      path: "/",
      image:
        loaderData?.highlightProjects[0]?.image || SITE_META.defaultImage,
      type: "website",
    }),
});
