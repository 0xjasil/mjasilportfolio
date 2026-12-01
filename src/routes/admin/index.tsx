import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboardPage } from "@frontend/admin/pages/AdminDashboardPage";
import { cmsQueryKeys, getAdminCmsFn } from "@frontend/lib/cms-api";

export const Route = createFileRoute("/admin/")({
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.adminDashboard,
      queryFn: () => getAdminCmsFn(),
    });
  },
  component: AdminDashboardPage,
});
