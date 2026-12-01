import { createFileRoute } from "@tanstack/react-router";
import { AdminGalleryPage } from "@frontend/admin/pages/AdminGalleryPage";
import { cmsQueryKeys, getAdminCmsFn } from "@backend/api/cms-server-fns";

export const Route = createFileRoute("/admin/lore")({
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.adminDashboard,
      queryFn: () => getAdminCmsFn(),
    });
  },
  component: AdminGalleryPage,
});
