import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { LazyImage, RevealWords, TagPill, VimeoBackdrop } from "@/frontend/components/Motion";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn,
  getProjectBySlugFn } from "@/backend/api/cms-server-fns";

type CaseStudySearch = {
  preview?: number;
};

type OpenPanel = "relevance" | "services" | "credits" | "stills" | null;

function fmtTime(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function WorkDetailPage({ slug, preview }: { slug: string; preview?: boolean | undefined }) {

  const { data: bootstrap } = useSuspenseQuery({
    queryKey: cmsQueryKeys.publicBootstrap,
    queryFn: () => getPortfolioBootstrapFn(),
  });

  const { data: caseData } = useSuspenseQuery({
    queryKey: cmsQueryKeys.projectBySlug(slug, !!preview),
    queryFn: () =>
      getProjectBySlugFn({ data: { slug, preview: !!preview } }),
  });

  const proj = caseData.project;
  const nextProj = caseData.nextProject ?? proj;

  const [revealed, setRevealed] = useState(false);
  const [tagsRevealed, setTagsRevealed] = useState(false);
  const [openPanel, setOpenPanel] = useState<OpenPanel>(null);
  const [textLinesIn, setTextLinesIn] = useState(false);

  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(true);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(60);
  const [activeStillOverlay, setActiveStillOverlay] = useState<string | null>(
    null
  );

  const playerIframeRef = useRef<HTMLIFrameElement | null>(null);
  const slidesRef = useRef<HTMLElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const stillsTrackRef = useRef<HTMLDivElement>(null);

  const stills = proj?.details.stills || [];
  const hasStills = stills.length > 0;

  const projSlug = proj?.slug;

  useEffect(() => {
    if (!projSlug) return;
    setRevealed(false);
    setTagsRevealed(false);
    setOpenPanel(null);
    setTextLinesIn(false);
    setElapsed(0);
    setPlaying(true);
    setActiveStillOverlay(null);

    if (slidesRef.current) {
      slidesRef.current.scrollTop = 0;
    }

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setRevealed(true);
      setTagsRevealed(true);
      setOpenPanel("relevance");
      setTextLinesIn(true);
      return;
    }

    const t1 = window.setTimeout(() => setRevealed(true), 80);
    const t2 = window.setTimeout(() => setTagsRevealed(true), 220);
    const t3 = window.setTimeout(() => {
      setOpenPanel("relevance");
      window.setTimeout(() => setTextLinesIn(true), 250);
    }, 950);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [projSlug]);

  useEffect(() => {
    let last = performance.now();
    let rafId = 0;
    let vimeoActive = false;

    const onMessage = (e: MessageEvent) => {
      if (typeof e.data !== "string") return;
      try {
        const msg = JSON.parse(e.data);
        if (msg.event === "timeupdate" && msg.data) {
          vimeoActive = true;
          if (typeof msg.data.seconds === "number")
            setElapsed(msg.data.seconds);
          if (typeof msg.data.duration === "number" && msg.data.duration > 0) {
            setDuration(msg.data.duration);
          }
        }
      } catch {
        // ignore non-JSON messages
      }
    };
    window.addEventListener("message", onMessage);

    const tick = (now: number) => {
      const dt = (now - last) / 1000;
      last = now;
      if (!vimeoActive && playing) {
        setElapsed((prev) => (prev + dt) % duration);
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("message", onMessage);
      cancelAnimationFrame(rafId);
    };
  }, [playing, duration]);

  useEffect(() => {
    if (openPanel !== "stills" || !hasStills) return;
    let offset = 0;
    let last = performance.now();
    let rafId = 0;

    const drift = (now: number) => {
      const track = stillsTrackRef.current;
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (track && track.firstElementChild) {
        const slot = track.firstElementChild.getBoundingClientRect().width;
        const loop = slot * stills.length;
        if (loop > 0) {
          offset = (offset + (slot / 4) * dt) % loop;
          track.style.transform = `translate3d(${-offset}px, 0, 0)`;
        }
      }
      rafId = requestAnimationFrame(drift);
    };
    rafId = requestAnimationFrame(drift);
    return () => cancelAnimationFrame(rafId);
  }, [openPanel, hasStills, stills.length]);

  const togglePanel = useCallback(
    (panel: OpenPanel) => {
      if (openPanel === panel) {
        setTextLinesIn(false);
        setOpenPanel(null);
        setActiveStillOverlay(null);
        return;
      }
      const hadOther = openPanel !== null;
      setTextLinesIn(false);
      if (hadOther) {
        setOpenPanel(null);
        window.setTimeout(() => {
          setOpenPanel(panel);
          window.setTimeout(() => setTextLinesIn(true), 250);
        }, 350);
      } else {
        setOpenPanel(panel);
        window.setTimeout(() => setTextLinesIn(true), 250);
      }
    },
    [openPanel]
  );

  const relevanceLines = useMemo(() => {
    if (!proj) return [];
    const words = proj.details.relevance.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let cur: string[] = [];
    for (const w of words) {
      cur.push(w);
      if (cur.join(" ").length >= 46) {
        lines.push(cur.join(" "));
        cur = [];
      }
    }
    if (cur.length) lines.push(cur.join(" "));
    return lines;
  }, [proj]);

  if (!proj || !nextProj) {
    return (
      <div className="case-page flex items-center justify-center">
        <div className="text-center">
          <p className="text-xs uppercase text-[var(--asa-gray)]">
            Project not found.
          </p>
          <div className="mt-4">
            <Link to="/work" className="btn-bracket">
              <span>Back to Work</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const colWidth = (cols: number) => {
    if (typeof window === "undefined") return cols === 6 ? "482px" : "150px";
    const m = 24;
    const g = 24;
    const cw = (window.innerWidth - 2 * m - 11 * g) / 12;
    return `${Math.round(cols * cw + (cols - 1) * g)}px`;
  };

  const progressPct = Math.min(100, Math.max(0, (elapsed / duration) * 100));

  return (
    <div className="case-page">
      <main ref={slidesRef} className="case-slides">
        <section className="case-slide" id="slide-main">
          <div className={`case-media ${proj.vimeo?.vertical ? "vertical" : ""}`}>
            <LazyImage src={proj.image} alt={proj.client} widthHint={1920} priority />
            {proj.vimeo && (
              <VimeoBackdrop
                key={proj.vimeo.id}
                video={proj.vimeo}
                active
                muted={muted}
                playing={playing}
                onReadyPlayer={(iframe) => {
                  playerIframeRef.current = iframe;
                }}
              />
            )}
            {activeStillOverlay && (
              <LazyImage
                className="still on"
                src={activeStillOverlay}
                alt=""
                widthHint={1920}
                priority
              />
            )}
          </div>
        </section>

        {proj.details.slides.map((sl, idx) => (
          <section key={idx} className="case-slide">
            {sl.type === "horizontal" && sl.videos?.[0] && (
              <div className="case-hvideo">
                <VimeoBackdrop video={sl.videos[0]} active muted playing />
              </div>
            )}
            {sl.type === "verticals" && sl.videos && (
              <div className="case-verticals">
                {sl.videos.map((v, vi) => (
                  <div key={vi} className="v">
                    <VimeoBackdrop video={v} active muted playing />
                  </div>
                ))}
              </div>
            )}
            {sl.type === "stills" && sl.images && (
              <div className="case-carousel-slide">
                <div className="track">
                  {sl.images.map((im, ii) => (
                    <LazyImage key={ii} src={im.src} alt={im.alt} widthHint={1280} />
                  ))}
                </div>
              </div>
            )}
          </section>
        ))}
      </main>

      <div className="case-shade" aria-hidden="true" />
      <div className="case-shade-bottom" aria-hidden="true" />

      <Link className="case-lockup" to="/">
        <img src={bootstrap.siteContent.home.logo} alt="Mohamed Jasil" />
        <span className="x">/</span>
        <span className="who">
          <RevealWords text={proj.client} revealed={revealed} />
          <RevealWords text={`[${proj.project}]`} revealed={revealed} />
        </span>
      </Link>

      {!proj.published && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-30 border border-[var(--asa-white)] bg-[var(--asa-black)] px-3 py-1 text-[10px] uppercase tracking-wider">
          Draft Preview
        </div>
      )}

      <div className="case-controls">
        {proj.vimeo && (
          <>
            <button
              className="btn-bracket"
              type="button"
              onClick={() => setPlaying((p) => !p)}
            >
              <span>{playing ? "Pause" : "Play"}</span>
            </button>

            <span className="time" aria-label="Elapsed time">
              {fmtTime(elapsed)}
            </span>

            <button
              className="btn-bracket"
              type="button"
              onClick={() => setMuted((m) => !m)}
            >
              <span>{muted ? "Unmute" : "Mute"}</span>
            </button>
          </>
        )}

        <Link
          className="btn-bracket next"
          to="/work/$slug"
          params={{ slug: nextProj.slug }}
        >
          <span>
            Next project
            <span className="nc">
              {" "}
              | <b>{nextProj.client}</b>
            </span>
          </span>
        </Link>
      </div>

      {hasStills && (
        <div
          className={`case-stills ${openPanel === "stills" ? "on" : ""}`}
          onMouseLeave={() => setActiveStillOverlay(null)}
        >
          <div ref={stillsTrackRef} className="track">
            {[...stills, ...stills, ...stills].map((src, idx) => (
              <LazyImage
                key={idx}
                src={src}
                alt={`Still ${idx + 1}`}
                widthHint={480}
                onMouseEnter={() => setActiveStillOverlay(src)}
              />
            ))}
          </div>
        </div>
      )}

      <div className="case-info">
        {hasStills && (
          <section className={`case-col ${openPanel === "stills" ? "open" : ""}`}>
            <TagPill
              label="Stills"
              asButton
              revealed={tagsRevealed}
              expanded={openPanel === "stills"}
              onClick={() => togglePanel("stills")}
            />
          </section>
        )}

        <section
          className={`case-col case-relevance ${openPanel === "relevance" ? "open" : ""}`}
          style={{
            "--w": colWidth(6),
            width: openPanel === "relevance" ? colWidth(6) : "auto",
          } as React.CSSProperties}
        >
          <TagPill
            label="Overview"
            asButton
            revealed={tagsRevealed}
            expanded={openPanel === "relevance"}
            onClick={() => togglePanel("relevance")}
          />
          <div className="case-col-body">
            <div>
              <div>
                <p
                  lang="en"
                  className={`rv ${openPanel === "relevance" && textLinesIn ? "in" : ""}`}
                >
                  {relevanceLines.map((line, li) => (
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
            </div>
          </div>
        </section>

        <section
          className={`case-col case-services ${openPanel === "services" ? "open" : ""}`}
          style={{
            "--w": colWidth(2),
            width: openPanel === "services" ? colWidth(2) : "auto",
          } as React.CSSProperties}
        >
          <TagPill
            label="Services"
            asButton
            revealed={tagsRevealed}
            expanded={openPanel === "services"}
            onClick={() => togglePanel("services")}
          />
          <div className="case-col-body">
            <div>
              <div>
                {proj.details.services.map((group, gi) => (
                  <p
                    key={gi}
                    className={`rv ${openPanel === "services" && textLinesIn ? "in" : ""}`}
                  >
                    {group.map((line, li) => (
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
                ))}
              </div>
            </div>
          </div>
        </section>

        <section
          className={`case-col case-credits ${openPanel === "credits" ? "open" : ""}`}
          style={{
            "--w": colWidth(2),
            width: openPanel === "credits" ? colWidth(2) : "auto",
          } as React.CSSProperties}
        >
          <TagPill
            label="Stack & Details"
            asButton
            revealed={tagsRevealed}
            expanded={openPanel === "credits"}
            onClick={() => togglePanel("credits")}
          />
          <div className="case-col-body">
            <div>
              <div>
                {proj.details.credits.map((group, gi) => (
                  <p
                    key={gi}
                    className={`rv ${openPanel === "credits" && textLinesIn ? "in" : ""}`}
                  >
                    {group.map((line, li) => (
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
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>

      <div
        ref={progressRef}
        className="case-progress"
        role="slider"
        aria-label="Video playback progress"
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(elapsed)}
        tabIndex={0}
        onClick={(e) => {
          const rect = progressRef.current?.getBoundingClientRect();
          if (!rect) return;
          const frac = Math.max(
            0,
            Math.min(1, (e.clientX - rect.left) / rect.width)
          );
          const targetSec = frac * duration;
          setElapsed(targetSec);
          try {
            playerIframeRef.current?.contentWindow?.postMessage(
              JSON.stringify({ method: "setCurrentTime", value: targetSec }),
              "*"
            );
          } catch {
            // ignore
          }
        }}
      >
        <i style={{ width: `${progressPct}%` }} />
      </div>
    </div>
  );
}
