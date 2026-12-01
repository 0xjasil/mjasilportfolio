import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboardPage } from "@frontend/admin/pages/AdminDashboardPage";
import { cmsQueryKeys, getAdminCmsFn } from "@backend/api/cms-server-fns";

export const Route = createFileRoute("/admin/")({
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.adminDashboard,
      queryFn: () => getAdminCmsFn(),
    });
  },
  component: AdminDashboardPage,
});
