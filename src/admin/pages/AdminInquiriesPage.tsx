import { useMemo, useState } from "react";
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery } from "@tanstack/react-query";
import {
  cmsQueryKeys,
  deleteInquiryFn,
  getAdminCmsFn,
  updateInquiryStatusFn } from "@/backend/api/cms-server-fns";

export function AdminInquiriesPage() {
  const queryClient = useQueryClient();
  const { data } = useSuspenseQuery({
    queryKey: cmsQueryKeys.adminDashboard,
    queryFn: () => getAdminCmsFn(),
  });

  const [filter, setFilter] = useState<"all" | "new" | "reviewed" | "archived">(
    "all"
  );

  const invalidateAll = () =>
    queryClient.invalidateQueries({ queryKey: ["cms"] });

  const statusMutation = useMutation({
    mutationFn: (payload: {
      id: string;
      status: "new" | "reviewed" | "archived";
    }) => updateInquiryStatusFn({ data: payload }),
    onSuccess: invalidateAll,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteInquiryFn({ data: { id } }),
    onSuccess: invalidateAll,
  });

  const filtered = useMemo(() => {
    if (filter === "all") return data.inquiries;
    return data.inquiries.filter((inq) => inq.status === filter);
  }, [data.inquiries, filter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--asa-dim)] pb-4">
        <div>
          <span className="tag in">
            <span>Client Briefs</span>
          </span>
          <h1 className="mt-3 text-base font-bold uppercase">
            Inquiries ({data.inquiries.length})
          </h1>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {(["all", "new", "reviewed", "archived"] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            className={`btn-bracket ${filter === tab ? "is-active" : ""}`}
            onClick={() => setFilter(tab)}
          >
            <span>{tab}</span>
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="border border-[var(--asa-dim)] p-10 text-center text-xs text-[var(--asa-gray)]">
          No inquiries in this view. Client briefs submitted on /contact appear
          here.
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((inq) => (
            <article
              key={inq.id}
              className="border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--asa-dim)] pb-3">
                <div>
                  <h2 className="text-sm font-bold uppercase">
                    {inq.name}{" "}
                    {inq.brand && (
                      <span className="font-normal text-[var(--asa-gray)]">
                        — {inq.brand}
                      </span>
                    )}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--asa-gray)]">
                    <a
                      href={`mailto:${inq.email}`}
                      className="underline hover:text-[var(--asa-white)]"
                    >
                      {inq.email}
                    </a>{" "}
                    · {inq.scope} · {inq.budget}
                  </p>
                </div>

                <span className="border border-[var(--asa-dim)] px-2 py-0.5 text-[10px] uppercase text-[var(--asa-white)]">
                  {inq.status}
                </span>
              </div>

              <p className="mt-4 text-xs leading-relaxed text-[var(--asa-white)]">
                {inq.message}
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
                <span className="font-mono text-[10px] text-[var(--asa-gray)]">
                  {new Date(inq.createdAt).toLocaleString()}
                </span>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    className={`btn-bracket ${inq.status === "new" ? "is-active" : ""}`}
                    onClick={() =>
                      statusMutation.mutate({ id: inq.id, status: "new" })
                    }
                  >
                    <span>New</span>
                  </button>
                  <button
                    type="button"
                    className={`btn-bracket ${inq.status === "reviewed" ? "is-active" : ""}`}
                    onClick={() =>
                      statusMutation.mutate({ id: inq.id, status: "reviewed" })
                    }
                  >
                    <span>Reviewed</span>
                  </button>
                  <button
                    type="button"
                    className={`btn-bracket ${inq.status === "archived" ? "is-active" : ""}`}
                    onClick={() =>
                      statusMutation.mutate({ id: inq.id, status: "archived" })
                    }
                  >
                    <span>Archive</span>
                  </button>
                  <button
                    type="button"
                    className="btn-bracket"
                    onClick={() => {
                      if (window.confirm("Delete this inquiry permanently?")) {
                        deleteMutation.mutate(inq.id);
                      }
                    }}
                  >
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
