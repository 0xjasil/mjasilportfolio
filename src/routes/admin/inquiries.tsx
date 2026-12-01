import { createFileRoute } from "@tanstack/react-router";
import { AdminInquiriesPage } from "@frontend/admin/pages/AdminInquiriesPage";
import { cmsQueryKeys, getAdminCmsFn } from "@frontend/lib/cms-api";

export const Route = createFileRoute("/admin/inquiries")({
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.adminDashboard,
      queryFn: () => getAdminCmsFn(),
    });
  },
  component: AdminInquiriesPage,
});
