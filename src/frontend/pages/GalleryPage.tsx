import { useEffect, useRef } from "react";
import { Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { LazyImage } from "@/frontend/components/Motion";
import {
  cmsQueryKeys,
  getPortfolioBootstrapFn,
} from "@/backend/api/cms-server-fns";

const PATTERN: [number, number][] = [
  [1, 4],
  [6, 3],
  [10, 3],
  [2, 3],
  [6, 4],
  [10, 3],
  [1, 3],
  [5, 4],
  [10, 3],
  [3, 3],
  [7, 3],
  [10, 3],
  [1, 4],
  [6, 4],
  [10, 3],
];

const MOBILE_PATTERN: [number, number][] = [
  [1, 6],
  [8, 5],
  [3, 6],
  [9, 4],
  [1, 5],
  [6, 7],
  [2, 7],
  [9, 4],
  [4, 6],
  [1, 5],
  [7, 6],
  [2, 6],
];

const MOBILE_STEP = [0.16, 0.06, 0.13, 0.09, 0.18, 0.05, 0.12, 0.1, 0.15, 0.07];

const DEPTH = [
  0.12, -0.08, 0.2, -0.14, 0.06, -0.04, 0.16, -0.1, 0.1, -0.16, 0.04, 0.18,
];

function clamp(v: number, a: number, b: number) {
  return Math.max(a, Math.min(b, v));
}

export function GalleryPage() {
  const { data } = useSuspenseQuery({
    queryKey: cmsQueryKeys.publicBootstrap,
    queryFn: () => getPortfolioBootstrapFn(),
  });

  const cards = data.loreCards;
  const contentRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const content = contentRef.current;
    const spacer = spacerRef.current;
    if (!content || !spacer || cards.length === 0) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    interface CardGeom {
      top: number;
      h: number;
      depth: number;
    }

    const geoms: CardGeom[] = cards.map((_c, i) => ({
      top: 0,
      h: 300,
      depth: DEPTH[i % DEPTH.length] ?? 0,
    }));

    let vh = window.innerHeight;

    const layout = () => {
      const vw = window.innerWidth;
      vh = window.innerHeight;
      const mobile = vw < 700;
      const margin = mobile ? 16 : 24;
      const gutter = mobile ? 8 : 24;
      const cols = 12;
      const cw = (vw - 2 * margin - (cols - 1) * gutter) / cols;
      const gx = (col: number) => margin + (col - 1) * (cw + gutter);
      const gw = (span: number) => span * cw + (span - 1) * gutter;

      const placed: { left: number; top: number; w: number; h: number }[] = [];
      let prevTop: number | null = null;

      cards.forEach((c, i) => {
        const el = cardRefs.current[i];
        if (!el) return;

        const ar = c.w / c.h;
        const depth = (DEPTH[i % DEPTH.length] ?? 0) * (mobile ? 0.5 : 1);
        const pat = mobile ? MOBILE_PATTERN : PATTERN;
        const entry = pat[i % pat.length] ?? [1, 4];
        const col = entry[0];
        const span = entry[1];
        const left = gx(col);
        const w = gw(span);
        const h = Math.min(w / ar, vh * (mobile ? 0.42 : 0.5));
        const width = h * ar;

        el.style.width = `${width}px`;
        const metaH =
          (el.querySelector(".lore-meta") as HTMLElement | null)?.offsetHeight || 16;
        const H = h + 12 + metaH;

        const stepFrac = mobile
          ? (MOBILE_STEP[i % MOBILE_STEP.length] ?? 0.12)
          : 0.14;
        let top =
          prevTop === null
            ? mobile
              ? 96
              : 120
            : prevTop + vh * stepFrac;

        placed.forEach((p) => {
          const overlap =
            left < p.left + p.w + gutter && p.left < left + width + gutter;
          if (overlap) {
            top = Math.max(top, p.top + p.h + (mobile ? 40 : 120));
          }
        });

        el.style.left = `${left}px`;
        el.style.top = `${top}px`;

        geoms[i] = { top, h: H, depth };
        placed.push({ left, top, w: width, h: H });
        prevTop = top;
      });

      const maxBottom = Math.max(...placed.map((p) => p.top + p.h), vh);
      spacer.style.height = `${maxBottom + vh * 0.4}px`;
    };

    layout();
    window.addEventListener("resize", layout);

    let current = window.scrollY;
    let target = window.scrollY;
    const onScroll = () => {
      target = window.scrollY;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    let rafId = 0;
    const frame = () => {
      if (reducedMotion) {
        current = target;
      } else {
        current += (target - current) * 0.09;
        if (Math.abs(target - current) < 0.05) current = target;
      }

      content.style.transform = `translate3d(0, ${-current}px, 0)`;

      for (let i = 0; i < cards.length; i++) {
        const el = cardRefs.current[i];
        const g = geoms[i];
        if (!el || !g) continue;

        const screenY = g.top + g.h / 2 - current - vh / 2;
        if (Math.abs(screenY) > vh * 1.6) continue;

        if (reducedMotion) {
          el.style.transform = "none";
          el.style.opacity = "1";
          continue;
        }

        const shift = screenY * g.depth;
        const screenTop = g.top - current;
        const enter = clamp((vh - screenTop) / (vh * 0.4), 0, 1);
        const e = 1 - Math.pow(1 - enter, 3);
        el.style.transform = `translate3d(0, ${(shift + (1 - e) * 120).toFixed(1)}px, 0)`;
        el.style.opacity = e.toFixed(3);
      }

      rafId = requestAnimationFrame(frame);
    };
    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", layout);
      window.removeEventListener("scroll", onScroll);
    };
  }, [cards]);

  return (
    <>
      <header className="lore-header">
        <Link to="/" aria-label="Mohamed Jasil Home">
          <img src={data.siteContent.home.logo} alt="Mohamed Jasil" />
        </Link>
      </header>

      <div className="lore-viewport">
        <div ref={contentRef} className="lore-content">
          {cards.map((c, idx) => (
            <article
              key={c.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              className="lore-card"
            >
              <LazyImage
                src={c.src}
                alt={c.title}
                widthHint={1100}
                priority={idx < 4}
              />
              <div className="lore-meta">
                <span>[{String(c.n).padStart(2, "0")}]</span>
                <span>{c.title}</span>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div ref={spacerRef} className="lore-spacer" />
    </>
  );
}
