import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  adminLoginFn,
  cmsQueryKeys,
  getAdminSessionFn,
  type AdminAuthMode,
} from "@backend/api/cms-server-fns";

export interface AdminLoginSessionInfo {
  authenticated: boolean;
  email: string | null;
  defaultEmail?: string;
  authMode: AdminAuthMode;
}

export function AdminLoginPage({
  initialSession,
}: {
  initialSession?: AdminLoginSessionInfo;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: sessionInfo } = useQuery({
    queryKey: cmsQueryKeys.adminSession,
    queryFn: () => getAdminSessionFn(),
    initialData: initialSession,
  });

  const [email, setEmail] = useState(
    initialSession?.defaultEmail || "contact@mjasil.vercel.app"
  );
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
  const isUnconfiguredProd = sessionInfo?.authMode === "unconfigured";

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
            {isUnconfiguredProd
              ? "Production authentication is locked until ASA_ADMIN_PASSWORD and ASA_SESSION_SECRET are configured in your production environment."
              : isPasswordRequired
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
          {(error || isUnconfiguredProd) && (
            <p className="border border-destructive p-2 text-xs text-destructive">
              {error ||
                "Missing ASA_ADMIN_PASSWORD in .env.production or hosting environment settings."}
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

          {(isPasswordRequired || isUnconfiguredProd) && (
            <label className="block">
              <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
                Password
              </span>
              <input
                type="password"
                required={isPasswordRequired}
                disabled={isUnconfiguredProd}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs text-[var(--asa-white)] focus:border-[var(--asa-white)] focus:outline-none disabled:opacity-40"
              />
            </label>
          )}

          <div className="pt-2">
            <button
              type="submit"
              disabled={loginMutation.isPending || isUnconfiguredProd}
              className="btn-bracket"
            >
              <span>
                {loginMutation.isPending
                  ? "Signing in..."
                  : isUnconfiguredProd
                    ? "Env config required"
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
