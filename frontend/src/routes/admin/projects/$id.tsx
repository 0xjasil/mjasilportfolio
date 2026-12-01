import { createFileRoute } from "@tanstack/react-router";
import { AdminProjectEditorPage } from "@frontend/admin/pages/AdminProjectEditorPage";
import { cmsQueryKeys, getAdminCmsFn } from "@frontend/lib/cms-api";

export const Route = createFileRoute("/admin/projects/$id")({
  loader: async ({ context }) => {
    return context.queryClient.ensureQueryData({
      queryKey: cmsQueryKeys.adminDashboard,
      queryFn: () => getAdminCmsFn(),
    });
  },
  component: AdminProjectEditorRouteComponent,
});

function AdminProjectEditorRouteComponent() {
  const { id } = Route.useParams();
  return <AdminProjectEditorPage key={id} id={id} />;
}
