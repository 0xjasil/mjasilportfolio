import { cloudinaryUploadSchema, type CloudinaryUploadInput } from "../schemas/cms-types";

export interface CloudinaryStatus {
  configured: boolean;
  mode: "signed" | "unsigned" | "inline";
  cloudName: string | null;
}

export interface MediaUploadResult {
  url: string;
  thumbUrl: string;
  publicId: string | null;
  width: number;
  height: number;
  bytes: number;
  storage: "cloudinary" | "inline";
  mode: CloudinaryStatus["mode"];
}

async function readLocalEnvFile(): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    for (const file of [".env", ".env.local"]) {
      try {
        const text = await fs.readFile(path.join(process.cwd(), file), "utf8");
        for (const rawLine of text.split(/\r?\n/)) {
          const line = rawLine.trim();
          if (!line || line.startsWith("#")) continue;
          const eq = line.indexOf("=");
          if (eq <= 0) continue;
          const k = line.slice(0, eq).trim();
          const v = line
            .slice(eq + 1)
            .trim()
            .replace(/^["']|["']$/g, "");
          out[k] = v;
        }
      } catch {
        // Optional file missing
      }
    }
  } catch {
    // Edge runtimes without node:fs
  }
  return out;
}

async function readEnv(key: string): Promise<string> {
  if (key in process.env) {
    return (process.env[key] ?? "").trim();
  }
  const local = await readLocalEnvFile();
  return (local[key] ?? "").trim();
}

export async function getCloudinaryStatus(): Promise<CloudinaryStatus> {
  const [cloudName, apiKey, apiSecret, uploadPreset] = await Promise.all([
    readEnv("CLOUDINARY_CLOUD_NAME"),
    readEnv("CLOUDINARY_API_KEY"),
    readEnv("CLOUDINARY_API_SECRET"),
    readEnv("CLOUDINARY_UPLOAD_PRESET"),
  ]);

  if (cloudName && apiKey && apiSecret) {
    return { configured: true, mode: "signed", cloudName };
  }
  if (cloudName && uploadPreset) {
    return { configured: true, mode: "unsigned", cloudName };
  }
  return { configured: false, mode: "inline", cloudName: cloudName || null };
}

export function toCloudinaryTransformedUrl(url: string, width?: number): string {
  if (!url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) {
    return url;
  }
  const [prefix, suffix] = url.split("/image/upload/");
  if (!prefix || !suffix) return url;
  // Avoid double-injecting if transformations already present
  if (/^(?:[a-z]+_[^/]+,)*f_auto/.test(suffix)) {
    return url;
  }
  const transforms = width
    ? `f_auto,q_auto,w_${Math.round(width)},c_limit`
    : "f_auto,q_auto";
  return `${prefix}/image/upload/${transforms}/${suffix}`;
}

async function signCloudinaryParams(
  params: Record<string, string>,
  apiSecret: string
): Promise<string> {
  const sorted = Object.keys(params)
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  const payload = `${sorted}${apiSecret}`;
  const encoded = new TextEncoder().encode(payload);
  const digest = await crypto.subtle.digest("SHA-1", encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function estimateDataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.split(",")[1] ?? "";
  return Math.floor((base64.length * 3) / 4);
}

export async function uploadMediaAsset(
  rawInput: CloudinaryUploadInput
): Promise<MediaUploadResult> {
  const input = cloudinaryUploadSchema.parse(rawInput);
  const status = await getCloudinaryStatus();
  const estimatedBytes = estimateDataUrlBytes(input.dataUrl);
  if (estimatedBytes > 8 * 1024 * 1024) {
    throw new Error("Image exceeds 8MB limit.");
  }

  const folder = (input.folder || "portfolio").replace(/[^a-zA-Z0-9/_-]/g, "");

  if (!status.configured || !status.cloudName) {
    return {
      url: input.dataUrl,
      thumbUrl: input.dataUrl,
      publicId: null,
      width: input.width ?? 1200,
      height: input.height ?? 900,
      bytes: estimatedBytes,
      storage: "inline",
      mode: "inline",
    };
  }

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    status.cloudName
  )}/image/upload`;

  const body = new FormData();
  body.append("file", input.dataUrl);
  body.append("folder", folder);

  if (status.mode === "signed") {
    const apiKey = await readEnv("CLOUDINARY_API_KEY");
    const apiSecret = await readEnv("CLOUDINARY_API_SECRET");
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = await signCloudinaryParams(
      { folder, timestamp },
      apiSecret
    );
    body.append("api_key", apiKey);
    body.append("timestamp", timestamp);
    body.append("signature", signature);
  } else {
    body.append("upload_preset", await readEnv("CLOUDINARY_UPLOAD_PRESET"));
  }

  const response = await fetch(endpoint, {
    method: "POST",
    body,
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `Cloudinary upload failed (${response.status}): ${errText.slice(0, 200) || response.statusText}`
    );
  }

  const json = (await response.json()) as {
    secure_url?: string;
    public_id?: string;
    width?: number;
    height?: number;
    bytes?: number;
  };

  if (!json.secure_url) {
    throw new Error("Cloudinary response did not include secure_url.");
  }

  return {
    url: toCloudinaryTransformedUrl(json.secure_url),
    thumbUrl: toCloudinaryTransformedUrl(json.secure_url, 600),
    publicId: json.public_id ?? null,
    width: json.width ?? input.width ?? 1200,
    height: json.height ?? input.height ?? 900,
    bytes: json.bytes ?? estimatedBytes,
    storage: "cloudinary",
    mode: status.mode,
  };
}
