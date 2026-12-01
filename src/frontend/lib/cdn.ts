/**
 * Injects Cloudinary automatic format, quality, and optional width transforms
 * when serving a `res.cloudinary.com` image URL; passes all other URLs through unchanged.
 */
export function optimizeCdnImage(src: string, width?: number): string {
  if (
    !src ||
    !src.includes("res.cloudinary.com") ||
    !src.includes("/image/upload/")
  ) {
    return src;
  }
  const [prefix, suffix] = src.split("/image/upload/");
  if (!prefix || !suffix || /^(?:[a-z]+_[^/]+,)*f_auto/.test(suffix)) {
    return src;
  }
  const transforms = width
    ? `f_auto,q_auto,w_${Math.round(width)},c_limit`
    : "f_auto,q_auto";
  return `${prefix}/image/upload/${transforms}/${suffix}`;
}
