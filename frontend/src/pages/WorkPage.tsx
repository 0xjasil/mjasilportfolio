import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { LazyImage, VimeoBackdrop } from "@frontend/components/Motion";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn } from "@frontend/lib/cms-api";
import { caseLabel, primaryCategory } from "@frontend/lib/case-labels";

type WorkSearch = {
  cat?: "production" | "creative";
};

const HOLD_MS = 5000;

export function WorkPage({ cat }: { cat?: "production" | "creative" | undefined }) {
  const activeCat = cat || "";

  const { data } = useSuspenseQuery({
    queryKey: cmsQueryKeys.publicBootstrap,
    queryFn: () => getPortfolioBootstrapFn(),
  });

  const filtered = useMemo(
    () =>
      data.projects.filter(
        (w) =>
          !activeCat || w.cat.includes(activeCat as "production" | "creative")
      ),
    [data.projects, activeCat]
  );

  const caseIndexBySlug = useMemo(
    () => new Map(data.projects.map((p, i) => [p.slug, i])),
    [data.projects]
  );

  const N = filtered.length;
  const COPIES = Math.max(3, Math.ceil(1000 / 28 / Math.max(1, N)) + 2);

  const lockupRef = useRef<HTMLAnchorElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const rowsRef = useRef<HTMLDivElement>(null);

  const [focusIdx, setFocusIdx] = useState(0);
  const [hoveredCopyIdx, setHoveredCopyIdx] = useState<number | null>(null);
  const [introDone, setIntroDone] = useState(false);
  const [pillsIn, setPillsIn] = useState(false);

  const animRef = useRef({
    rowH: 36,
    pos: N,
    offset: N * 36,
    target: N * 36,
    hovered: null as number | null,
    timer: 0,
    wheelAcc: 0,
  });

  useEffect(() => {
    const s = animRef.current;
    s.pos = N;
    s.offset = N * s.rowH;
    s.target = N * s.rowH;
    s.hovered = null;
    setHoveredCopyIdx(null);
    setFocusIdx(0);
  }, [activeCat, N]);

  const allRows = useMemo(() => {
    const items: { work: (typeof filtered)[number]; i: number; copyIdx: number }[] = [];
    let cIdx = 0;
    for (let c = 0; c < COPIES; c++) {
      filtered.forEach((w, i) => {
        items.push({ work: w, i, copyIdx: cIdx++ });
      });
    }
    return items;
  }, [filtered, COPIES]);

  const layout = useCallback(() => {
    const root = document.documentElement;
    const lockup = lockupRef.current;
    const list = listRef.current;
    if (!lockup || !list) return;

    const vw = window.innerWidth;
    const m = parseFloat(getComputedStyle(root).getPropertyValue("--m")) || 24;
    const cw = (vw - 2 * m - 11 * m) / 12;
    root.style.setProperty("--col7", `${m + 6 * (cw + m)}px`);
    root.style.setProperty(
      "--list-x",
      `${lockup.getBoundingClientRect().right + 8}px`
    );

    const rowH = parseFloat(getComputedStyle(root).getPropertyValue("--row")) || 36;
    animRef.current.rowH = rowH;

    const xSpan = lockup.querySelector("span");
    const img = lockup.querySelector("img");
    if (img && xSpan) {
      const base = img.getBoundingClientRect().bottom;
      const fs = parseFloat(getComputedStyle(xSpan).fontSize) || 24;
      list.style.top = `${Math.max(m, base - fs - (rowH - fs) / 2)}px`;
    }
  }, []);

  useEffect(() => {
    layout();
    window.addEventListener("resize", layout);
    return () => window.removeEventListener("resize", layout);
  }, [layout]);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setIntroDone(true);
      setPillsIn(true);
      return;
    }

    const t1 = window.setTimeout(() => setIntroDone(true), 60);
    const t2 = window.setTimeout(() => setPillsIn(true), 520);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let rafId = 0;
    const anim = animRef.current;

    const step = (dir: number) => {
      if (!N) return;
      anim.pos += dir;
      if (anim.pos >= 2 * N) {
        anim.pos -= N;
        anim.offset -= N * anim.rowH;
      }
      if (anim.pos < N) {
        anim.pos += N;
        anim.offset += N * anim.rowH;
      }
      anim.target = anim.pos * anim.rowH;
      if (anim.hovered === null) {
        setFocusIdx(((anim.pos % N) + N) % N);
      }
    };

    const schedule = () => {
      window.clearTimeout(anim.timer);
      anim.timer = window.setTimeout(() => {
        if (anim.hovered === null) step(1);
        schedule();
      }, HOLD_MS);
    };

    schedule();

    const frame = () => {
      if (cancelled) return;
      anim.offset += (anim.target - anim.offset) * 0.2;
      if (Math.abs(anim.target - anim.offset) < 0.1) anim.offset = anim.target;
      if (rowsRef.current) {
        rowsRef.current.style.transform = `translate3d(0, ${-anim.offset}px, 0)`;
      }
      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    const onWheel = (ev: WheelEvent) => {
      ev.preventDefault();
      anim.wheelAcc += ev.deltaY;
      while (Math.abs(anim.wheelAcc) >= 60) {
        step(Math.sign(anim.wheelAcc));
        anim.wheelAcc -= 60 * Math.sign(anim.wheelAcc);
      }
      schedule();
    };

    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === "ArrowDown") {
        ev.preventDefault();
        step(1);
        schedule();
      } else if (ev.key === "ArrowUp") {
        ev.preventDefault();
        step(-1);
        schedule();
      }
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      window.clearTimeout(anim.timer);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [N]);

  const activeProject = filtered[focusIdx] || filtered[0];
  const nextProject = filtered[(focusIdx + 1) % Math.max(1, N)];

  return (
    <div
      className={`work-page ${introDone ? "" : "work-intro"} ${pillsIn ? "work-pills-in" : ""}`}
    >
      <Link ref={lockupRef} className="work-lockup" to="/" aria-label="Mohamed Jasil Home">
        <img src={data.siteContent.home.logo} alt="Mohamed Jasil" />
        <span>/</span>
      </Link>

      <div ref={listRef} className="work-list">
        <div ref={rowsRef} className="work-rows">
          {allRows.map(({ work, i, copyIdx }) => {
            const isActive =
              hoveredCopyIdx !== null
                ? hoveredCopyIdx === copyIdx
                : copyIdx === animRef.current.pos ||
                  (hoveredCopyIdx === null &&
                    i === focusIdx &&
                    copyIdx >= N &&
                    copyIdx < 2 * N);
            const delay = copyIdx < 28 ? `${(copyIdx * 0.025).toFixed(3)}s` : "0s";

            return (
              <div
                key={`${work.id}-${copyIdx}`}
                className={`work-row ${isActive ? "on" : ""}`}
                style={{ "--d": delay } as React.CSSProperties}
              >
                <Link
                  to="/work/$slug"
                  params={{ slug: work.slug }}
                  onMouseEnter={() => {
                    animRef.current.hovered = i;
                    setHoveredCopyIdx(copyIdx);
                    setFocusIdx(i);
                  }}
                  onMouseLeave={() => {
                    animRef.current.hovered = null;
                    setHoveredCopyIdx(null);
                  }}
                  onFocus={() => {
                    animRef.current.hovered = i;
                    setHoveredCopyIdx(copyIdx);
                    setFocusIdx(i);
                  }}
                >
                  <span className="ri">
                    <b>{primaryCategory(work)}</b>
                    <small>
                      [{caseLabel(caseIndexBySlug.get(work.slug) ?? i)}]
                    </small>
                  </span>
                </Link>
              </div>
            );
          })}
        </div>
      </div>

      <nav className="work-filter" aria-label="Filter projects by category">
        <span className="work-pm">
          <Link
            to="/work"
            className="btn-bracket"
            aria-current={!activeCat ? "page" : undefined}
          >
            <span>All</span>
          </Link>
        </span>
        <span className="work-pm" style={{ "--pd": "0.06s" } as React.CSSProperties}>
          <Link
            to="/work"
            search={{ cat: "production" }}
            className="btn-bracket"
            aria-current={activeCat === "production" ? "page" : undefined}
          >
            <span>Full-Stack</span>
          </Link>
        </span>
        <span className="work-pm" style={{ "--pd": "0.12s" } as React.CSSProperties}>
          <Link
            to="/work"
            search={{ cat: "creative" }}
            className="btn-bracket"
            aria-current={activeCat === "creative" ? "page" : undefined}
          >
            <span>Web &amp; AI</span>
          </Link>
        </span>
      </nav>

      {activeProject && (
        <div className="work-media">
          <span className="work-pm" style={{ "--pd": "0.1s" } as React.CSSProperties}>
            <Link
              className="btn-bracket"
              to="/work/$slug"
              params={{ slug: activeProject.slug }}
            >
              <span>View case study</span>
            </Link>
          </span>
          <Link
            className="work-frame"
            to="/work/$slug"
            params={{ slug: activeProject.slug }}
            aria-label={`View case study for ${primaryCategory(activeProject)}`}
          >
            <div className="work-layer">
              <LazyImage
                src={activeProject.image}
                alt={primaryCategory(activeProject)}
                widthHint={1920}
                priority
                autoFit
              />
            </div>
            {activeProject.vimeo && (
              <VimeoBackdrop
                key={activeProject.vimeo.id}
                video={activeProject.vimeo}
                active
                muted
                playing
              />
            )}
            {nextProject?.vimeo &&
              nextProject.vimeo.id !== activeProject.vimeo?.id && (
                <VimeoBackdrop
                  key={`preload-${nextProject.vimeo.id}`}
                  video={nextProject.vimeo}
                  active={false}
                  muted
                  playing={false}
                />
              )}
          </Link>
        </div>
      )}
    </div>
  );
}
