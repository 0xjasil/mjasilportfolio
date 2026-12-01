import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  HeadContent,
  Outlet,
  Scripts,
  createRootRouteWithContext,
  useLocation,
} from "@tanstack/react-router";
import {
  NotFoundView,
  PublicFooter,
  PublicNav,
  RootErrorView,
} from "@frontend/components/PublicShell";
import { SITE_META, buildPortfolioJsonLd } from "@frontend/lib/seo";
import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "color-scheme", content: "dark" },
      { name: "theme-color", content: "#000000" },
      { name: "author", content: SITE_META.name },
      { name: "keywords", content: SITE_META.keywords },
      { property: "og:locale", content: "en_US" },
      { property: "og:site_name", content: SITE_META.name },
      { title: SITE_META.defaultTitle },
      { name: "description", content: SITE_META.defaultDescription },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE_META.url },
      { property: "og:title", content: SITE_META.defaultTitle },
      { property: "og:description", content: SITE_META.defaultDescription },
      { property: "og:image", content: SITE_META.defaultImage },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: SITE_META.defaultTitle },
      { name: "twitter:description", content: SITE_META.defaultDescription },
      { name: "twitter:image", content: SITE_META.defaultImage },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.png", type: "image/png" },
      { rel: "icon", href: "/favicon.ico", sizes: "any" },
      { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
    ],
    scripts: [
      {
        type: "application/ld+json",
        children: buildPortfolioJsonLd(),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundView,
  errorComponent: RootErrorView,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const location = useLocation();
  const showFooter = location.pathname === "/about";

  return (
    <QueryClientProvider client={queryClient}>
      <PublicNav />
      {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
      <Outlet />
      {showFooter && <PublicFooter />}
    </QueryClientProvider>
  );
}
