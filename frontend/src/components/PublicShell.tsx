import { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";

export function NotFoundView() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="max-w-md text-center">
        <h1 className="text-5xl font-bold tracking-tight">404</h1>
        <p className="mt-3 text-xs uppercase tracking-wider text-muted-foreground">
          Page not found
        </p>
        <div className="mt-6">
          <Link to="/" className="btn-bracket">
            <span>Go home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function RootErrorView({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-6 text-foreground">
      <div className="max-w-md text-center">
        <h1 className="text-base font-bold uppercase tracking-tight">
          This page didn&apos;t load
        </h1>
        <p className="mt-2 text-xs text-muted-foreground">
          Something went wrong. You can try refreshing or return home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <button
            type="button"
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="btn-bracket"
          >
            <span>Try again</span>
          </button>
          <Link to="/" className="btn-bracket">
            <span>Go home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function PublicNav() {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  if (location.pathname.startsWith("/admin")) {
    return null;
  }

  return (
    <nav
      className={`asa-nav ${menuOpen ? "open" : ""}`}
      aria-label="Main navigation"
    >
      <div className="asa-nav-links">
        <Link
          to="/"
          activeOptions={{ exact: true }}
          activeProps={{ "data-status": "active" }}
        >
          Home
        </Link>
        <Link to="/work" activeProps={{ "data-status": "active" }}>
          Work
        </Link>
        <Link to="/about" activeProps={{ "data-status": "active" }}>
          About
        </Link>
        <Link to="/lore" activeProps={{ "data-status": "active" }}>
          Gallery
        </Link>
        <Link to="/contact" activeProps={{ "data-status": "active" }}>
          Contact
        </Link>
      </div>
      <button
        type="button"
        className="asa-nav-toggle"
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen((prev) => !prev)}
      >
        {menuOpen ? "Close" : "Menu"}
      </button>
    </nav>
  );
}

export function PublicFooter() {
  return (
    <footer className="asa-site-footer">
      <span>© Mohamed Jasil. All rights reserved.</span>
      <a
        href="https://github.com/0xjasil"
        target="_blank"
        rel="noopener noreferrer"
      >
        GitHub
      </a>
      <a
        href="https://linkedin.com/in/mjasil"
        target="_blank"
        rel="noopener noreferrer"
      >
        LinkedIn
      </a>
      <a
        href="https://mjasilof.vercel.app"
        target="_blank"
        rel="noopener noreferrer"
      >
        mjasilof.vercel.app
      </a>
      <Link to="/admin">CMS Admin</Link>
    </footer>
  );
}
