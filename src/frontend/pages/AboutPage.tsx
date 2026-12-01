import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { TagPill, TaglineWords } from "@/frontend/components/Motion";
import { PORTFOLIO_PROFILE } from "@/frontend/data/portfolio-data";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn } from "@/backend/api/cms-server-fns";

export function AboutPage() {
  const { data } = useSuspenseQuery({
    queryKey: cmsQueryKeys.publicBootstrap,
    queryFn: () => getPortfolioBootstrapFn(),
  });

  const { home, aboutSections } = data.siteContent;

  const taglineRef = useRef<HTMLDivElement>(null);
  const [taglineIn, setTaglineIn] = useState(false);
  const [visibleSections, setVisibleSections] = useState<Record<string, boolean>>({
    "sec-0": true,
    "sec-1": true,
  });

  useEffect(() => {
    const updateLayout = () => {
      const root = document.documentElement;
      const vw = window.innerWidth;
      const m = 24;
      const g = 24;
      const cw = (vw - 2 * m - 11 * g) / 12;
      const tag = taglineRef.current?.getBoundingClientRect();
      if (tag && tag.left > 0) {
        root.style.setProperty("--text-x", `${Math.round(tag.left)}px`);
      }
      root.style.setProperty("--text-r", `${Math.round(m + 9 * cw + 8 * g)}px`);
    };

    updateLayout();
    window.addEventListener("resize", updateLayout);

    const t = window.setTimeout(() => setTaglineIn(true), 60);

    const targets = document.querySelectorAll("[data-about-reveal]");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) {
            const key = en.target.getAttribute("data-about-reveal");
            if (key) {
              setVisibleSections((prev) => ({ ...prev, [key]: true }));
            }
            io.unobserve(en.target);
          }
        });
      },
      { threshold: 0.15 }
    );

    targets.forEach((el) => io.observe(el));

    return () => {
      window.removeEventListener("resize", updateLayout);
      window.clearTimeout(t);
      io.disconnect();
    };
  }, [aboutSections.length]);

  return (
    <div className="about-page">
      <header className="about-header">
        <div className="asa-brand">
          <Link to="/" className="asa-brand-logo-link" aria-label="Mohamed Jasil Home">
            <img src={home.logo} alt="Mohamed Jasil" />
          </Link>
          <div ref={taglineRef} className="asa-hero-stack">
            <span className="asa-hero-name">{PORTFOLIO_PROFILE.name}</span>
            <TaglineWords
              lines={[home.taglineLine1, home.taglineLine2]}
              revealed={taglineIn}
            />
          </div>
        </div>
      </header>

      <main className="about-main">
        {aboutSections.map((sec, sIdx) => {
          const key = `sec-${sIdx}`;
          const isIn = !!visibleSections[key];
          return (
            <section key={`${sec.label}-${sIdx}`} data-about-reveal={key}>
              <p className="about-label">
                <TagPill label={sec.label} revealed={isIn} />
              </p>

              <p className={`about-big rv ${isIn ? "in" : ""}`}>
                {sec.parts.map((part, pi) => {
                  if (part.type === "note") {
                    return (
                      <span key={pi} className="about-note">
                        {part.line1}
                        <br />
                        {part.line2}
                      </span>
                    );
                  }
                  const chunks = splitTextChunks(part.value, 36);
                  return chunks.map((chunk, ci) => (
                    <span key={`${pi}-${ci}`} className="rv-line">
                      <span
                        style={{
                          "--d": `${(ci * 0.045).toFixed(3)}s`,
                        } as React.CSSProperties}
                      >
                        {chunk}
                      </span>
                    </span>
                  ));
                })}
              </p>

              {sec.items && (
                <div className="about-pillars">
                  {sec.items.map((item, pIdx) => {
                    const pKey = `pillar-${pIdx}`;
                    const pIn = !!visibleSections[pKey];
                    const titleLines = splitTextChunks(item.title, 18);
                    const descLines = splitTextChunks(item.text, 62);
                    return (
                      <div
                        key={item.num}
                        className="about-pillar"
                        data-about-reveal={pKey}
                      >
                        <p className="num">
                          <TagPill label={item.num} revealed={pIn} />
                        </p>

                        <p className={`about-big rv ${pIn ? "in" : ""}`}>
                          {titleLines.map((line, li) => (
                            <span key={li} className="rv-line">
                              <span
                                style={{
                                  "--d": `${(li * 0.045).toFixed(3)}s`,
                                } as React.CSSProperties}
                              >
                                {line}
                              </span>
                            </span>
                          ))}
                        </p>

                        <p className={`desc rv ${pIn ? "in" : ""}`}>
                          {descLines.map((line, li) => (
                            <span key={li} className="rv-line">
                              <span
                                style={{
                                  "--d": `${(li * 0.045).toFixed(3)}s`,
                                } as React.CSSProperties}
                              >
                                {line}
                              </span>
                            </span>
                          ))}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
        <section data-about-reveal="sec-skills">
          <p className="about-label">
            <TagPill
              label="Skills"
              revealed={!!visibleSections["sec-skills"]}
            />
          </p>

          <div className="border-t border-[var(--asa-dim)]">
            {PORTFOLIO_PROFILE.skills.map((row) => (
              <div
                key={row.category}
                className="grid grid-cols-1 gap-2 border-b border-[var(--asa-dim)] py-4 sm:grid-cols-[180px_1fr]"
              >
                <span className="text-xs font-bold uppercase tracking-tight text-[var(--asa-gray)]">
                  {row.category}
                </span>
                <span className="text-sm font-bold tracking-tight text-[var(--asa-white)]">
                  {row.technologies}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

function splitTextChunks(text: string, maxLen: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let cur: string[] = [];
  for (const w of words) {
    cur.push(w);
    if (cur.join(" ").length >= maxLen) {
      lines.push(cur.join(" "));
      cur = [];
    }
  }
  if (cur.length) lines.push(cur.join(" "));
  return lines;
}
