import { createFileRoute, useSearch } from "@tanstack/react-router";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn,
  getProjectBySlugFn,
} from "@frontend/lib/cms-api";
import { buildPageHead } from "@frontend/lib/seo";
import { primaryCategory } from "@frontend/lib/case-labels";
import { WorkDetailPage } from "@frontend/pages/WorkDetailPage";

export const Route = createFileRoute("/work/$slug")({
  validateSearch: (search: Record<string, unknown>): { preview?: boolean } => {
    const p = search["preview"];
    return p === true || p === "1" || p === "true" ? { preview: true } : {};
  },
  loaderDeps: ({ search }) => ({ preview: search.preview }),
  loader: async ({ context, params, deps }) => {
    const [bootstrap, res] = await Promise.all([
      context.queryClient.ensureQueryData({
        queryKey: cmsQueryKeys.publicBootstrap,
        queryFn: () => getPortfolioBootstrapFn(),
      }),
      context.queryClient.ensureQueryData({
        queryKey: cmsQueryKeys.projectBySlug(params.slug, !!deps.preview),
        queryFn: () =>
          getProjectBySlugFn({
            data: { slug: params.slug, preview: !!deps.preview },
          }),
      }),
    ]);
    return {
      logo: bootstrap.siteContent.home.logo,
      project: res.project,
      nextProject: res.nextProject,
    };
  },
  component: WorkDetailRouteComponent,
  head: ({ loaderData, params }) => {
    const proj = loaderData?.project;
    if (!proj) {
      return buildPageHead({
        title: "Case Study — Mohamed Jasil",
        path: `/work/${params.slug}`,
        noindex: true,
      });
    }
    return buildPageHead({
      title: `Mohamed Jasil — ${primaryCategory(proj)}`,
      description: proj.details.relevance,
      path: `/work/${proj.slug}`,
      image: proj.image,
      type: "article",
      noindex: !proj.published,
    });
  },
});

function WorkDetailRouteComponent() {
  const { slug } = Route.useParams();
  const { preview } = useSearch({ from: "/work/$slug" });
  return <WorkDetailPage slug={slug} preview={preview} />;
}
