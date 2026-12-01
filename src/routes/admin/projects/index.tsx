import { createFileRoute } from "@tanstack/react-router";
import { AdminProjectsPage } from "@frontend/admin/pages/AdminProjectsPage";
import { cmsQueryKeys, getAdminCmsFn } from "@backend/api/cms-server-fns";

export const Route = createFileRoute("/admin/projects/")({
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.adminDashboard,
      queryFn: () => getAdminCmsFn(),
    });
  },
  component: AdminProjectsPage,
});
