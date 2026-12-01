import { createFileRoute } from "@tanstack/react-router";
import { AdminPagesEditorPage } from "@frontend/admin/pages/AdminPagesEditorPage";
import { cmsQueryKeys, getAdminCmsFn } from "@backend/api/cms-server-fns";

export const Route = createFileRoute("/admin/pages")({
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.adminDashboard,
      queryFn: () => getAdminCmsFn(),
    });
  },
  component: AdminPagesEditorPage,
});
