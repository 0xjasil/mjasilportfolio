import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { TagPill, TaglineWords } from "@frontend/components/Motion";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn,
  submitInquiryFn } from "@frontend/lib/cms-api";

export function ContactPage() {
  const { data } = useSuspenseQuery({
    queryKey: cmsQueryKeys.publicBootstrap,
    queryFn: () => getPortfolioBootstrapFn(),
  });

  const { home, contact } = data.siteContent;

  const [taglineIn, setTaglineIn] = useState(false);
  const [btnIn, setBtnIn] = useState(false);
  const [noteIn, setNoteIn] = useState(false);
  const [sectionsIn, setSectionsIn] = useState(false);

  const [toolOpen, setToolOpen] = useState(false);
  const [briefOpen, setBriefOpen] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, scale: 1 });

  const [formState, setFormState] = useState({
    name: "",
    email: "",
    brand: "",
    scope: "Full-Stack Development",
    budget: "Flexible / Discuss",
    message: "",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const submitMutation = useMutation({
    mutationFn: (payload: typeof formState) =>
      submitInquiryFn({ data: payload }),
    onSuccess: (res) => {
      setFormError(null);
      setSubmittedId(res.id);
    },
    onError: (err) => {
      setFormError(
        err instanceof Error ? err.message : "Could not send brief. Check fields."
      );
    },
  });

  useEffect(() => {
    const layout = () => {
      const vw = window.innerWidth;
      const m = 24;
      const g = 24;
      const cw = (vw - 2 * m - 11 * g) / 12;
      document.documentElement.style.setProperty(
        "--col10",
        `${Math.round(m + 9 * (cw + g))}px`
      );
    };

    layout();
    window.addEventListener("resize", layout);

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setTaglineIn(true);
      setBtnIn(true);
      setNoteIn(true);
      setSectionsIn(true);
      return () => window.removeEventListener("resize", layout);
    }

    const t1 = window.setTimeout(() => setTaglineIn(true), 60);
    const t2 = window.setTimeout(() => setBtnIn(true), 520);
    const t3 = window.setTimeout(() => setNoteIn(true), 900);
    const t4 = window.setTimeout(() => setSectionsIn(true), 1200);

    return () => {
      window.removeEventListener("resize", layout);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (toolOpen) setToolOpen(false);
        if (briefOpen) setBriefOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toolOpen, briefOpen]);

  return (
    <div className="contact-page">
      <header className="contact-header">
        <div className="asa-brand">
          <Link to="/" className="asa-brand-logo-link" aria-label="Mohamed Jasil Home">
            <img src={home.logo} alt="Mohamed Jasil" />
          </Link>

          <div className="contact-brand-text">
            <TaglineWords
              lines={[
                contact.headline || "Have an idea or project in mind?",
                contact.subline || "Let's connect and build something meaningful together.",
              ]}
              revealed={taglineIn}
            />

            <div className="flex flex-wrap items-center gap-4">
              <button
                type="button"
                className={`btn-bracket btn-enter ${btnIn ? "in" : ""}`}
                aria-expanded={briefOpen}
                onClick={() => {
                  setToolOpen(false);
                  setBriefOpen((o) => !o);
                }}
              >
                <span>{briefOpen ? "Close brief" : "Let's Talk"}</span>
              </button>

              <button
                type="button"
                className={`btn-bracket btn-enter ${btnIn ? "in" : ""}`}
                aria-expanded={toolOpen}
                onClick={() => {
                  setBriefOpen(false);
                  setToolOpen((o) => !o);
                }}
              >
                <span>{toolOpen ? "Close" : "Interactive Mark"}</span>
              </button>
            </div>

            <p className={`contact-tool-note rv ${noteIn ? "in" : ""}`}>
              <span className="rv-line">
                <span>{contact.experienceSummary || "Software Developer · Willowy Infotech"}</span>
              </span>
              <span className="rv-line">
                <span style={{ "--d": "0.045s" } as React.CSSProperties}>
                  {contact.location || contact.phone}
                </span>
              </span>
            </p>
          </div>
        </div>
      </header>

      <main className="contact-main">
        <section>
          <p className={`rv ${sectionsIn ? "in" : ""}`}>
            <span className="rv-line">
              <span>
                <a href={`mailto:${contact.email}`}>{contact.email}</a>
              </span>
            </span>
            <span className="rv-line">
              <span style={{ "--d": "0.045s" } as React.CSSProperties}>
                <a
                  href={contact.githubUrl || "https://github.com/0xjasil"}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  GitHub — {contact.addressLine1}
                </a>
              </span>
            </span>
            <span className="rv-line">
              <span style={{ "--d": "0.090s" } as React.CSSProperties}>
                <a
                  href={contact.linkedinUrl || "https://linkedin.com/in/mjasil"}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  LinkedIn — {contact.addressLine2}
                </a>
              </span>
            </span>
            <span className="rv-line">
              <span style={{ "--d": "0.135s" } as React.CSSProperties}>
                <a
                  href={contact.portfolioUrl || contact.phoneHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Portfolio — {(contact.portfolioUrl || contact.phoneHref).replace(/^https?:\/\//, "")}
                </a>
              </span>
            </span>
            <span className="rv-line">
              <span style={{ "--d": "0.180s" } as React.CSSProperties}>
                {contact.phone}
              </span>
            </span>
          </p>
        </section>

        <section>
          <p className="contact-label">
            <TagPill label="Services" revealed={sectionsIn} />
          </p>
          <p className={`rv ${sectionsIn ? "in" : ""}`}>
            {contact.services.map((svc, idx) => (
              <span key={svc} className="rv-line">
                <span
                  style={{
                    "--d": `${(idx * 0.045).toFixed(3)}s`,
                  } as React.CSSProperties}
                >
                  {svc}
                </span>
              </span>
            ))}
          </p>
        </section>

        <section>
          <p className="contact-label">
            <TagPill label="Experience & Stack" revealed={sectionsIn} />
          </p>
          <p className={`rv ${sectionsIn ? "in" : ""}`}>
            {contact.team.map((member, idx) => (
              <span key={`${member.name}-${idx}`} className="rv-line">
                <span
                  style={{
                    "--d": `${(idx * 0.045).toFixed(3)}s`,
                  } as React.CSSProperties}
                >
                  <span className="contact-role">{member.role}</span>{" "}
                  {member.name}
                </span>
              </span>
            ))}
          </p>
        </section>
      </main>

      {/* Interactive Perspective Mark Canvas */}
      <div
        className={`contact-tool-overlay ${toolOpen ? "on" : ""}`}
        aria-hidden={!toolOpen}
        onPointerMove={(e) => {
          if (!toolOpen) return;
          const nx = (e.clientX / window.innerWidth - 0.5) * 2;
          const ny = (e.clientY / window.innerHeight - 0.5) * 2;
          setTilt({
            rx: -ny * 36,
            ry: nx * 42,
            scale: 1 + Math.abs(nx * ny) * 0.15,
          });
        }}
        onPointerLeave={() => setTilt({ rx: 0, ry: 0, scale: 1 })}
      >
        <div className="flex flex-col items-center gap-6" style={{ perspective: "900px" }}>
          <img
            src={home.logo}
            alt="Mohamed Jasil Perspective Mark"
            style={{
              width: "min(42vw, 380px)",
              height: "auto",
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${tilt.scale})`,
              transition: "transform 0.15s cubic-bezier(0.2, 0.8, 0.2, 1)",
            }}
          />
          <div className="flex items-center gap-6 text-xs uppercase tracking-tight text-[var(--asa-gray)]">
            <span>Move pointer to shift perspective</span>
            <button
              type="button"
              className="btn-bracket text-[var(--asa-white)]"
              onClick={() => setToolOpen(false)}
            >
              <span>Close [ESC]</span>
            </button>
          </div>
        </div>
      </div>

      {/* Portfolio Project Inquiry Overlay (writes directly to CMS Inquiries) */}
      <div
        className={`contact-tool-overlay ${briefOpen ? "on" : ""}`}
        aria-hidden={!briefOpen}
      >
        <div className="w-full max-w-lg border border-[var(--asa-dim)] bg-[var(--asa-black)] p-6">
          <div className="flex items-center justify-between border-b border-[var(--asa-dim)] pb-4">
            <span className="tag in">
              <span>Project Brief</span>
            </span>
            <button
              type="button"
              className="btn-bracket"
              onClick={() => setBriefOpen(false)}
            >
              <span>Close [ESC]</span>
            </button>
          </div>

          {submittedId ? (
            <div className="mt-6 space-y-4">
              <p className="text-sm font-bold">
                Message received by Mohamed Jasil.
              </p>
              <p className="text-xs text-[var(--asa-gray)]">
                Reference ID: {submittedId}. Thanks for reaching out — I&apos;ll get
                back to you shortly.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  className="btn-bracket"
                  onClick={() => {
                    setSubmittedId(null);
                    setFormState({
                      name: "",
                      email: "",
                      brand: "",
                      scope: "Full-Stack Development",
                      budget: "Flexible / Discuss",
                      message: "",
                    });
                  }}
                >
                  <span>Send another brief</span>
                </button>
              </div>
            </div>
          ) : (
            <form
              className="mt-6 space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                setFormError(null);
                submitMutation.mutate(formState);
              }}
            >
              {formError && (
                <p className="border border-destructive p-2 text-xs text-destructive">
                  {formError}
                </p>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
                    Name *
                  </span>
                  <input
                    required
                    value={formState.name}
                    onChange={(e) =>
                      setFormState({ ...formState, name: e.target.value })
                    }
                    placeholder="Your name"
                    className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs text-[var(--asa-white)] focus:border-[var(--asa-white)] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
                    Email *
                  </span>
                  <input
                    required
                    type="email"
                    value={formState.email}
                    onChange={(e) =>
                      setFormState({ ...formState, email: e.target.value })
                    }
                    placeholder="you@brand.com"
                    className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs text-[var(--asa-white)] focus:border-[var(--asa-white)] focus:outline-none"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <label className="block">
                  <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
                    Brand / Agency
                  </span>
                  <input
                    value={formState.brand}
                    onChange={(e) =>
                      setFormState({ ...formState, brand: e.target.value })
                    }
                    placeholder="Company"
                    className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs text-[var(--asa-white)] focus:border-[var(--asa-white)] focus:outline-none"
                  />
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
                    Scope
                  </span>
                  <select
                    value={formState.scope}
                    onChange={(e) =>
                      setFormState({ ...formState, scope: e.target.value })
                    }
                    className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs text-[var(--asa-white)] focus:border-[var(--asa-white)] focus:outline-none"
                  >
                    <option>Web Development</option>
                    <option>Full-Stack Development</option>
                    <option>API Development</option>
                    <option>E-commerce Development</option>
                    <option>AI-Powered Creative Content</option>
                  </select>
                </label>

                <label className="block">
                  <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
                    Budget
                  </span>
                  <select
                    value={formState.budget}
                    onChange={(e) =>
                      setFormState({ ...formState, budget: e.target.value })
                    }
                    className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs text-[var(--asa-white)] focus:border-[var(--asa-white)] focus:outline-none"
                  >
                    <option>Flexible / Discuss</option>
                    <option>Under $1K</option>
                    <option>$1K – $3K</option>
                    <option>$3K – $10K</option>
                    <option>$10K+</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="mb-1 block text-xs uppercase text-[var(--asa-gray)]">
                  Project brief *
                </span>
                <textarea
                  required
                  rows={4}
                  value={formState.message}
                  onChange={(e) =>
                    setFormState({ ...formState, message: e.target.value })
                  }
                  placeholder="Share timeline, deliverables, and creative intent..."
                  className="w-full resize-none border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs text-[var(--asa-white)] focus:border-[var(--asa-white)] focus:outline-none"
                />
              </label>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={submitMutation.isPending}
                  className="btn-bracket"
                >
                  <span>
                    {submitMutation.isPending ? "Sending..." : "Transmit brief"}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
