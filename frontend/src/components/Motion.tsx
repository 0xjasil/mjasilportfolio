import { useEffect, useRef, useState } from "react";
import type { VimeoVideo } from "@frontend/data/portfolio-data";
import { optimizeCdnImage } from "@frontend/lib/cdn";

/**
 * Splits tagline lines into word-by-word masked reveal spans matching asapiece.com.
 */
export function TaglineWords({
  lines,
  revealed,
  instant = false,
  className = "",
}: {
  lines: string[];
  revealed: boolean;
  instant?: boolean;
  className?: string;
}) {
  let wordIndex = 0;

  return (
    <p
      className={`asa-tagline ${revealed ? "in" : ""} ${instant ? "instant" : ""} ${className}`}
      aria-label={lines.join(" ")}
    >
      {lines.map((line, li) => {
        const words = line.split(/\s+/).filter(Boolean);
        return (
          <span key={li}>
            {li > 0 && <br />}
            {words.map((word, wi) => {
              const delay = (wordIndex++ * 0.015).toFixed(3) + "s";
              return (
                <span key={`${li}-${wi}`}>
                  {wi > 0 && " "}
                  <span
                    className="w"
                    style={{ "--d": delay } as React.CSSProperties}
                  >
                    <i>{word}</i>
                  </span>
                </span>
              );
            })}
          </span>
        );
      })}
    </p>
  );
}

/**
 * Word-by-word masked upward reveal (0.6s cubic-bezier(0.2, 0.8, 0.2, 1), 0.015s stagger).
 */
export function RevealWords({
  text,
  revealed,
  className = "",
}: {
  text: string;
  revealed: boolean;
  className?: string;
}) {
  const words = text.split(/\s+/).filter(Boolean);
  return (
    <span
      className={`rv ${revealed ? "in" : ""} ${className}`}
      aria-label={text}
    >
      {words.map((word, idx) => (
        <span key={idx}>
          {idx > 0 && " "}
          <span
            className="rv-w"
            style={{ "--d": (idx * 0.015).toFixed(3) + "s" } as React.CSSProperties}
          >
            <i>{word}</i>
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * Tag badge with white clip-path pill wipe animation (0.5s steps(1) + clip-path).
 * Can render either static label or interactive toggle button.
 */
export function TagPill({
  label,
  revealed = true,
  asButton = false,
  expanded,
  onClick,
  className = "",
}: {
  label: string;
  revealed?: boolean;
  asButton?: boolean;
  expanded?: boolean;
  onClick?: () => void;
  className?: string;
}) {
  if (asButton) {
    return (
      <button
        type="button"
        className={`tag ${revealed ? "in" : ""} ${className}`}
        aria-expanded={expanded}
        onClick={onClick}
      >
        <span>{label}</span>
      </button>
    );
  }

  return (
    <span className={`tag ${revealed ? "in" : ""} ${className}`}>
      <span>{label}</span>
    </span>
  );
}

/**
 * Ambient looping background Vimeo player sized to cover its container.
 * Mirrors ASA_VIDEO from asapiece.com/video.js.
 */
export function VimeoBackdrop({
  video,
  active,
  muted = true,
  playing = true,
  fit = "cover",
  className = "",
  onReadyPlayer,
}: {
  video: VimeoVideo | null;
  active: boolean;
  muted?: boolean;
  playing?: boolean;
  fit?: "cover" | "contain";
  className?: string;
  onReadyPlayer?: (iframe: HTMLIFrameElement) => void;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const box = wrapRef.current?.parentElement;
    const frame = frameRef.current;
    if (!box || !frame || !video) return;

    const ar = video.vertical ? 9 / 16 : 16 / 9;

    const resize = () => {
      const w = box.clientWidth;
      const h = box.clientHeight;
      if (!w || !h) return;
      const wide = w / h > ar;
      const isCover = fit !== "contain";
      const fw = isCover ? (wide ? w : h * ar) : wide ? h * ar : w;
      frame.style.width = Math.ceil(fw) + 2 + "px";
      frame.style.height = Math.ceil(fw / ar) + 2 + "px";
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(box);
    return () => ro.disconnect();
  }, [video, fit]);

  // Control Vimeo postMessage commands for play/pause/mute when interactive
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !frame.contentWindow || !active) return;
    try {
      frame.contentWindow.postMessage(
        JSON.stringify({ method: playing ? "play" : "pause" }),
        "*"
      );
      frame.contentWindow.postMessage(
        JSON.stringify({ method: "setMuted", value: muted }),
        "*"
      );
    } catch {
      // Ignore cross-origin postMessage readiness races
    }
  }, [active, playing, muted]);

  if (!video) return null;

  const src = `https://player.vimeo.com/video/${video.id}?background=1&autopause=0&autoplay=1&loop=1&muted=${muted ? 1 : 0}&dnt=1${video.start ? `#t=${video.start}s` : ""}`;

  return (
    <div
      ref={wrapRef}
      className={`asa-video ${active && visible ? "on" : ""} ${className}`}
      aria-hidden="true"
    >
      <iframe
        ref={frameRef}
        src={src}
        title={video.title || "Portfolio Video"}
        loading="lazy"
        allow="autoplay; fullscreen; picture-in-picture"
        onLoad={() => {
          setTimeout(() => setVisible(true), 250);
          if (frameRef.current && onReadyPlayer) {
            onReadyPlayer(frameRef.current);
          }
        }}
      />
    </div>
  );
}

export function LazyImage({
  src,
  alt,
  widthHint,
  priority = false,
  className = "",
  autoFit = false,
  onLoad,
  ...rest
}: Omit<React.ImgHTMLAttributes<HTMLImageElement>, "src" | "loading"> & {
  src: string;
  alt: string;
  widthHint?: number;
  priority?: boolean;
  /**
   * Let portrait uploads letterbox instead of being cropped by a landscape frame.
   * Aspect-correct files keep the default cover crop.
   */
  autoFit?: boolean;
}) {
  const [portrait, setPortrait] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // A cached image can finish loading before hydration attaches onLoad,
  // so re-measure once the element is mounted.
  useEffect(() => {
    if (!autoFit) return;
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setPortrait(img.naturalHeight > img.naturalWidth * 1.02);
    }
  }, [autoFit, src]);

  return (
    <img
      ref={imgRef}
      src={optimizeCdnImage(src, widthHint)}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "low"}
      className={portrait ? `${className} is-portrait`.trim() : className}
      onLoad={(event) => {
        if (autoFit) {
          const img = event.currentTarget;
          setPortrait(img.naturalHeight > img.naturalWidth * 1.02);
        }
        onLoad?.(event);
      }}
      {...rest}
    />
  );
}
