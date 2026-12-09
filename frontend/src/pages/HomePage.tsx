import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { LazyImage, TaglineWords, VimeoBackdrop } from "@frontend/components/Motion";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn } from "@frontend/lib/cms-api";
import {
  caseLabel,
  primaryCategory,
  secondaryCategory,
} from "@frontend/lib/case-labels";

const HOLD_SECONDS = 6;
const COPIES = 3;

function expoInOut(x: number): number {
  const f = (t: number, a: number, b: number) =>
    3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  let lo = 0;
  let hi = 1;
  let t = x;
  for (let i = 0; i < 24; i++) {
    t = (lo + hi) / 2;
    if (f(t, 0.83, 0.17) < x) lo = t;
    else hi = t;
  }
  return f(t, 0, 1);
}

export function HomePage() {
  const { data } = useSuspenseQuery({
    queryKey: cmsQueryKeys.publicBootstrap,
    queryFn: () => getPortfolioBootstrapFn(),
  });

  const projects = data.highlightProjects;
  const homeContent = data.siteContent.home;
  const N = Math.max(1, projects.length);

  const rootRef = useRef<HTMLDivElement>(null);
  const carouselRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const playheadRef = useRef<HTMLElement>(null);
  const flickRef = useRef<HTMLDivElement>(null);

  const [activeIndex, setActiveIndex] = useState(0);
  const [taglineRevealed, setTaglineRevealed] = useState(false);
  const [flickCovers, setFlickCovers] = useState<string[]>([]);
  const [flickActiveIdx, setFlickActiveIdx] = useState(0);
  const [flickVisible, setFlickVisible] = useState(true);

  const stateRef = useRef({
    slotW: 0,
    loopW: 0,
    offset: 0,
    target: 0,
    last: 0,
    pin: null as number | null,
    hovered: null as number | null,
    scrubX: null as number | null,
    loading: true,
    drag: null as { x: number; v: number; t: number; moved: number } | null,
    dragged: false,
    touchX: null as number | null,
  });

  const activeProject = projects[activeIndex] ?? projects[0];
  const nextIndex = (activeIndex + 1) % N;

  const copiesList = useMemo(() => {
    const out: { project: (typeof projects)[number]; idx: number; copy: number }[] = [];
    for (let c = 0; c < COPIES; c++) {
      projects.forEach((p, idx) => {
        out.push({ project: p, idx, copy: c });
      });
    }
    return out;
  }, [projects]);

  const measure = useCallback(() => {
    const track = trackRef.current;
    if (!track || !track.firstElementChild) return;
    const slotW = track.firstElementChild.getBoundingClientRect().width;
    if (slotW > 0) {
      stateRef.current.slotW = slotW;
      stateRef.current.loopW = slotW * N;
    }
  }, [N]);

  useEffect(() => {
    let cancelled = false;
    const rootEl = rootRef.current;
    const carousel = carouselRef.current;
    const track = trackRef.current;
    const htmlEl = document.documentElement;
    if (!rootEl || !carousel || !track || projects.length === 0) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        const id = window.setTimeout(resolve, ms);
        if (cancelled) window.clearTimeout(id);
      });

    const cleanupHtmlClasses = () => {
      htmlEl.classList.remove(
        "asa-loader-hide-nav",
        "asa-loader-nav-anim",
        "asa-loader-nav-in"
      );
    };

    measure();
    const s = stateRef.current;
    s.offset = s.target = s.loopW - s.slotW;
    s.last = performance.now();

    let rafId = 0;
    const frame = (now: number) => {
      if (cancelled) return;
      const dt = Math.min(0.1, (now - s.last) / 1000);
      s.last = now;
      if (!s.slotW) {
        measure();
        rafId = requestAnimationFrame(frame);
        return;
      }
      if (s.hovered === null && s.scrubX === null && !s.loading && !reducedMotion) {
        s.target += (s.slotW / HOLD_SECONDS) * dt;
      }
      s.offset += (s.target - s.offset) * 0.1;
      if (s.offset > s.loopW * 1.5) {
        s.offset -= s.loopW;
        s.target -= s.loopW;
      }
      if (s.offset < s.loopW * 0.5) {
        s.offset += s.loopW;
        s.target += s.loopW;
      }
      if (s.pin === null) {
        track.style.transform = `translate3d(${-s.offset}px, 0, 0)`;
      }
      if (s.hovered === null) {
        const playhead = s.offset + s.slotW * 1.5;
        const idx = ((Math.floor(playhead / s.slotW) % N) + N) % N;
        setActiveIndex((prev) => (prev === idx ? prev : idx));
      }
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    if (reducedMotion) {
      s.loading = false;
      setFlickVisible(false);
      setTaglineRevealed(true);
      cleanupHtmlClasses();
      return () => {
        cancelled = true;
        cancelAnimationFrame(rafId);
      };
    }

    async function runLoader() {
      htmlEl.classList.add("asa-loader-hide-nav", "asa-loader-nav-anim");
      rootEl!.classList.add("asa-loader-active");

      const cs = getComputedStyle(htmlEl);
      const m = parseFloat(cs.getPropertyValue("--m")) || 24;
      const bottom = parseFloat(cs.getPropertyValue("--carousel-bottom")) || 24;
      const h = parseFloat(cs.getPropertyValue("--thumb-h")) || 72;
      const thumbAr = parseFloat(cs.getPropertyValue("--thumb-ar")) || 1.4907;
      const loaderAr = parseFloat(cs.getPropertyValue("--loader-ar")) || 1.4907;
      const w = h * thumbAr;
      const w0 = h * loaderAr;
      const easeDrop = "cubic-bezier(.76, 0, .24, 1)";

      const place = (styles: Partial<CSSStyleDeclaration>) => {
        Object.assign(carousel!.style, styles);
      };

      place({
        transition: "none",
        left: `${(window.innerWidth - w0) / 2}px`,
        right: `${(window.innerWidth - w0) / 2}px`,
        bottom: `${(window.innerHeight - h) / 2}px`,
        height: `${h}px`,
      });

      measure();
      const F = (window.innerWidth - w) / 2;
      const slots = Math.round((F - m) / (s.slotW || w));
      const d = m + slots * (s.slotW || w) - F;
      const endIdx = (((slots - 1) % N) + N) % N;

      const targetEnd = projects[endIdx];
      const baseSlice = projects.slice(0, 8);
      const pick =
        targetEnd && baseSlice.includes(targetEnd)
          ? baseSlice
          : targetEnd
            ? [...projects.slice(0, 7), targetEnd]
            : baseSlice;
      const coverUrls = pick.map((p) => p.thumb || p.image);
      const endCover = targetEnd ? pick.indexOf(targetEnd) : 0;

      setFlickCovers(coverUrls);
      setFlickVisible(true);
      rootEl!.classList.add("l-strip");

      await Promise.race([
        Promise.all(
          coverUrls.map((url) => {
            const img = new Image();
            img.src = url;
            return img.decode().catch(() => {});
          })
        ),
        wait(1000),
      ]);
      if (cancelled) return;

      await wait(220);
      if (cancelled) return;

      let k = 0;
      let gap = 110;
      let flickRunning = true;
      const tick = () => {
        if (!flickRunning || cancelled) return;
        const shown = k % coverUrls.length;
        setFlickActiveIdx(shown);
        k++;
        window.setTimeout(tick, gap);
        gap = Math.min(260, gap * 1.09);
      };
      tick();

      await wait(560);
      if (cancelled) return;

      place({
        transition: ["bottom", "height", "left", "right"]
          .map((prop) => `${prop} 1.1s ${easeDrop}`)
          .join(", "),
        bottom: `${bottom}px`,
        height: `${h / 2}px`,
        left: `${F}px`,
        right: `${F}px`,
      });

      await wait(950);
      if (cancelled) return;

      flickRunning = false;
      setFlickActiveIdx(endCover >= 0 ? endCover : 0);
      measure();

      const start = s.loopW - s.slotW + d;
      s.pin = m - start;
      track!.style.transform = `translate3d(${s.pin - (window.innerWidth - w) / 2}px, 0, 0)`;

      rootEl!.classList.add("l-stage");
      if (flickRef.current) {
        flickRef.current.style.opacity = "0";
      }

      place({
        transition: `bottom 1.1s ${easeDrop}, height 1.1s ${easeDrop}`,
      });

      const from = (window.innerWidth - w) / 2;
      const t0 = performance.now();
      const OPEN = 850;

      await new Promise<void>((done) => {
        const step = (now: number) => {
          if (cancelled) {
            done();
            return;
          }
          const p = Math.min(1, (now - t0) / OPEN);
          const x = from + (m - from) * expoInOut(p);
          place({ left: `${x}px`, right: `${x}px` });
          track!.style.transform = `translate3d(${s.pin! - x}px, 0, 0)`;
          if (p < 1) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });
      if (cancelled) return;

      await wait(60);
      if (cancelled) return;

      carousel!.style.cssText = "";
      setFlickVisible(false);
      s.offset = s.target = start;
      s.pin = null;
      s.loading = false;

      rootEl!.classList.add("l-logo");
      await wait(180);
      if (cancelled) return;

      rootEl!.classList.add("l-title");
      await wait(180);
      if (cancelled) return;

      rootEl!.classList.add("l-tag");
      setTaglineRevealed(true);
      await wait(500);
      if (cancelled) return;

      htmlEl.classList.remove("asa-loader-hide-nav");
      htmlEl.classList.add("asa-loader-nav-in");
      await wait(900);
      if (cancelled) return;

      rootEl!.classList.remove(
        "asa-loader-active",
        "l-strip",
        "l-stage",
        "l-logo",
        "l-title",
        "l-tag"
      );
      cleanupHtmlClasses();
    }

    runLoader();

    window.addEventListener("resize", measure);
    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", measure);
      cleanupHtmlClasses();
    };
  }, [N, measure, projects]);

  useEffect(() => {
    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      const s = stateRef.current;
      if (s.loading) return;
      const d = Math.abs(ev.deltaY) >= Math.abs(ev.deltaX) ? ev.deltaY : ev.deltaX;
      s.target += d * 0.8;
    };

    const onTouchStart = (ev: TouchEvent) => {
      const touch = ev.touches[0];
      if (touch) stateRef.current.touchX = touch.clientX;
    };

    const onTouchMove = (ev: TouchEvent) => {
      const s = stateRef.current;
      const touch = ev.touches[0];
      if (!touch) return;
      const x = touch.clientX;
      if (s.touchX !== null && !s.loading) {
        s.target += (s.touchX - x) * 1.2;
      }
      s.touchX = x;
    };

    const onTouchEnd = () => {
      stateRef.current.touchX = null;
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd);

    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, []);

  const handleCarouselKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    const s = stateRef.current;
    if (s.loading || !s.slotW) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      s.target += s.slotW;
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      s.target -= s.slotW;
    }
  };

  if (!activeProject) {
    return (
      <div className="asa-home-root flex items-center justify-center">
        <p className="text-xs uppercase text-[var(--asa-gray)]">
          No featured projects published yet.
        </p>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="asa-home-root">
      <Link
        to="/work/$slug"
        params={{ slug: activeProject.slug }}
        className="asa-home-stage"
        aria-label={`Open project ${primaryCategory(activeProject)}`}
      >
        {projects.map((p, idx) => (
          <LazyImage
            key={p.id}
            src={p.image}
            alt=""
            widthHint={1920}
            priority={idx === activeIndex || idx === nextIndex}
            className={`asa-home-media ${idx === activeIndex ? "on" : ""}`}
          />
        ))}
        {projects.map((p, idx) => {
          const isRelevant = idx === activeIndex || idx === nextIndex;
          if (!isRelevant || !p.vimeo) return null;
          return (
            <VimeoBackdrop
              key={`${p.id}-${p.vimeo.id}`}
              video={p.vimeo}
              active={idx === activeIndex}
              muted
              playing={idx === activeIndex}
            />
          );
        })}
      </Link>

      <div className="asa-home-shade" aria-hidden="true" />
      <div className="asa-home-shade-bottom" aria-hidden="true" />

      <header className="asa-home-header">
        <div className="asa-brand">
          <Link to="/" className="asa-brand-logo-link" aria-label="Mohamed Jasil Home">
            <img src={homeContent.logo} alt="Mohamed Jasil" />
          </Link>
          <div className="asa-hero-stack">
            <span className="asa-hero-name">{homeContent.name || "Mohamed Jasil"}</span>
            <TaglineWords
              lines={[homeContent.taglineLine1, homeContent.taglineLine2]}
              revealed={taglineRevealed}
            />
          </div>
        </div>
      </header>

      <div className="asa-home-title" aria-live="polite">
        <b>{primaryCategory(activeProject)}</b>
        <small>
          [{secondaryCategory(activeProject) ||
            caseLabel(
              projects.findIndex((p) => p.id === activeProject.id)
            )}]
        </small>
      </div>

      <nav
        ref={carouselRef}
        className="asa-carousel"
        aria-label="Featured projects carousel"
        tabIndex={0}
        onKeyDown={handleCarouselKeyDown}
        onPointerEnter={(e) => {
          const carousel = carouselRef.current;
          const playhead = playheadRef.current;
          if (!carousel || !playhead) return;
          stateRef.current.scrubX = e.clientX;
          playhead.style.transform = `translateX(${e.clientX - carousel.getBoundingClientRect().left}px)`;
        }}
        onPointerMove={(e) => {
          const s = stateRef.current;
          const carousel = carouselRef.current;
          const playhead = playheadRef.current;
          if (!s.scrubX && s.scrubX !== 0) return;
          if (carousel && playhead) {
            playhead.style.transform = `translateX(${e.clientX - carousel.getBoundingClientRect().left}px)`;
          }
          if (s.drag) {
            const dx = e.clientX - s.drag.x;
            const now = performance.now();
            s.target -= dx;
            s.offset -= dx;
            s.drag.moved += Math.abs(dx);
            s.drag.v = dx / Math.max(1, now - s.drag.t);
            s.drag.x = e.clientX;
            s.drag.t = now;
            if (
              s.drag.moved > 4 &&
              carousel &&
              !carousel.hasPointerCapture(e.pointerId)
            ) {
              carousel.setPointerCapture(e.pointerId);
            }
          }
          s.scrubX = e.clientX;
        }}
        onPointerLeave={() => {
          if (!stateRef.current.drag) {
            stateRef.current.scrubX = null;
          }
          stateRef.current.hovered = null;
        }}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse" || e.button !== 0) return;
          e.preventDefault();
          const s = stateRef.current;
          s.drag = {
            x: e.clientX,
            v: 0,
            t: performance.now(),
            moved: 0,
          };
          s.scrubX = s.scrubX ?? e.clientX;
          s.hovered = null;
          s.dragged = false;
        }}
        onPointerUp={(e) => {
          const s = stateRef.current;
          const carousel = carouselRef.current;
          if (!s.drag) return;
          if (performance.now() - s.drag.t < 80) {
            s.target -= s.drag.v * 260;
          }
          s.dragged = s.drag.moved > 6;
          s.drag = null;
          if (carousel) {
            const r = carousel.getBoundingClientRect();
            if (
              e.clientX < r.left ||
              e.clientX > r.right ||
              e.clientY < r.top ||
              e.clientY > r.bottom
            ) {
              s.scrubX = null;
            }
          }
        }}
        onPointerCancel={() => {
          stateRef.current.drag = null;
        }}
        onClickCapture={(e) => {
          if (stateRef.current.dragged) {
            e.preventDefault();
            stateRef.current.dragged = false;
          }
        }}
      >
        <i ref={playheadRef} className="asa-playhead" aria-hidden="true" />
        <div className="asa-carousel-clip">
          <div ref={trackRef} className="asa-carousel-track">
            {copiesList.map(({ project, idx, copy }) => (
              <Link
                key={`${project.id}-${copy}`}
                to="/work/$slug"
                params={{ slug: project.slug }}
                className="asa-thumb"
                draggable={false}
                onMouseEnter={() => {
                  const s = stateRef.current;
                  if (s.drag || s.loading) return;
                  s.hovered = idx;
                  setActiveIndex(idx);
                }}
                onFocus={() => {
                  if (!stateRef.current.loading) {
                    setActiveIndex(idx);
                  }
                }}
              >
                <LazyImage
                  src={project.thumb || project.image}
                  alt={primaryCategory(project)}
                  widthHint={480}
                  priority={copy === 0 && idx < 4}
                  draggable={false}
                />
              </Link>
            ))}
          </div>
        </div>

        {flickVisible && (
          <div ref={flickRef} className="asa-flick" aria-hidden="true">
            {flickCovers.map((src, i) => (
              <img
                key={`${src}-${i}`}
                src={src}
                alt=""
                className={i === flickActiveIdx ? "on" : ""}
              />
            ))}
          </div>
        )}
      </nav>
    </div>
  );
}
