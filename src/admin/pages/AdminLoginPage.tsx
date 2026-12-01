import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminLoginFn,
  cmsQueryKeys,
  getAdminSessionFn } from "@/backend/api/cms-server-fns";

export function AdminLoginPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: sessionInfo } = useQuery({
    queryKey: cmsQueryKeys.adminSession,
    queryFn: () => getAdminSessionFn(),
  });

  const [email, setEmail] = useState("contact@mjasil.vercel.app");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const loginMutation = useMutation({
    mutationFn: () => adminLoginFn({ data: { email, password } }),
    onSuccess: async (res) => {
      if (!res.ok) {
        setError(res.error || "Sign in failed.");
        return;
      }
      setError(null);
      await queryClient.invalidateQueries({ queryKey: cmsQueryKeys.adminSession });
      navigate({ to: "/admin" });
    },
    onError: (err) => {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    },
  });

  const isPasswordRequired = sessionInfo?.authMode === "password";

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[var(--asa-black)] p-6 text-[var(--asa-white)]">
      <header className="flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3" aria-label="Back to site">
          <img src="/jasil-logo.svg" alt="Mohamed Jasil" className="h-7 w-auto" />
        </Link>
        <Link to="/" className="btn-bracket">
          <span>Back to portfolio</span>
        </Link>
      </header>

      <main className="mx-auto w-full max-w-md border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-8">
        <div className="mb-6">
          <span className="tag in">
            <span>CMS Access</span>
          </span>
          <h1 className="mt-4 text-base font-bold uppercase tracking-tight">
            Mohamed Jasil — Content Management
          </h1>
          <p className="mt-2 text-xs text-[var(--asa-gray)]">
            {isPasswordRequired
              ? "Enter your studio credentials to manage projects, archive lore, editorial pages, and inquiries."
              : "Running in Local Studio Mode (ASA_ADMIN_PASSWORD not set). Sign in with your studio email to test the CMS."}
          </p>
        </div>

        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setError(null);
            loginMutation.mutate();
          }}
        >
          {error && (
            <p className="border border-destructive p-2 text-xs text-destructive">
              {error}
            </p>
          )}

          <label className="block">
            <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
              Studio email
            </span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs text-[var(--asa-white)] focus:border-[var(--asa-white)] focus:outline-none"
            />
          </label>

          {isPasswordRequired && (
            <label className="block">
              <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
                Password
              </span>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs text-[var(--asa-white)] focus:border-[var(--asa-white)] focus:outline-none"
              />
            </label>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loginMutation.isPending}
              className="btn-bracket"
            >
              <span>
                {loginMutation.isPending
                  ? "Signing in..."
                  : isPasswordRequired
                    ? "Enter studio"
                    : "Enter local studio"}
              </span>
            </button>
          </div>
        </form>
      </main>

      <footer className="text-[10px] uppercase text-[var(--asa-gray)]">
        Mohamed Jasil — Software Developer · Calicut, Kerala
      </footer>
    </div>
  );
}
