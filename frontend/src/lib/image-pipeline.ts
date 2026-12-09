/**
 * Client-side image compression used before any project image is uploaded.
 *
 * Screenshots and camera files are often 4–8 MB and far wider than the largest
 * frame the portfolio renders (1920px hero, 1280px stills). Downscaling and
 * re-encoding here keeps the stored originals light, keeps Cloudinary
 * transformations cheap, and leaves aspect ratio untouched so the layout crops
 * stay predictable.
 */

const MAX_WIDTH = 2400;
const MAX_HEIGHT = 1500;
const QUALITY = 0.86;

export interface CompressedImage {
  file: File;
  originalBytes: number;
  bytes: number;
}

function passthrough(file: File): CompressedImage {
  return { file, originalBytes: file.size, bytes: file.size };
}

export async function compressImageFile(file: File): Promise<CompressedImage> {
  if (typeof document === "undefined") return passthrough(file);
  if (!file.type.startsWith("image/")) return passthrough(file);
  // Vector and animated formats are already small or would lose data.
  if (file.type === "image/svg+xml" || file.type === "image/gif") {
    return passthrough(file);
  }

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return passthrough(file);
  }

  const scale = Math.min(
    1,
    MAX_WIDTH / bitmap.width,
    MAX_HEIGHT / bitmap.height
  );
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    bitmap.close?.();
    return passthrough(file);
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/webp", QUALITY);
  });
  if (!blob) return passthrough(file);
  if (blob.size >= file.size) return passthrough(file);

  const extension = blob.type === "image/webp" ? ".webp" : ".png";
  const baseName = file.name.replace(/\.[^.]+$/, "");
  const compressed = new File([blob], `${baseName}${extension}`, {
    type: blob.type,
    lastModified: Date.now(),
  });

  return { file: compressed, originalBytes: file.size, bytes: compressed.size };
}
