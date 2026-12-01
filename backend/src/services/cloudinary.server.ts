import { readServerEnv } from "../config/env.server.js";
import { cloudinaryUploadSchema, type CloudinaryUploadInput } from "../schemas/cms-types.js";

export interface CloudinaryStatus {
  configured: boolean;
  mode: "signed" | "unsigned" | "inline";
  cloudName: string | null;
  baseFolder: string;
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

function sanitizeFolderSegment(value: string): string {
  return value
    .replace(/[^a-zA-Z0-9/_-]/g, "")
    .replace(/^\/+|\/+$/g, "")
    .replace(/\/{2,}/g, "/");
}

export async function resolveCloudinaryFolder(requestedFolder?: string): Promise<string> {
  const configuredBase = sanitizeFolderSegment(
    (await readServerEnv("CLOUDINARY_FOLDER")) || "portfolio"
  );
  const base = configuredBase || "portfolio";
  const cleanedRequest = sanitizeFolderSegment(requestedFolder || "");

  if (!cleanedRequest || cleanedRequest === "portfolio") {
    return base;
  }
  const subPath = cleanedRequest.startsWith("portfolio/")
    ? cleanedRequest.slice("portfolio/".length)
    : cleanedRequest;
  return subPath ? `${base}/${subPath}` : base;
}

export async function getCloudinaryStatus(): Promise<CloudinaryStatus> {
  const [cloudName, apiKey, apiSecret, uploadPreset, baseFolder] = await Promise.all([
    readServerEnv("CLOUDINARY_CLOUD_NAME"),
    readServerEnv("CLOUDINARY_API_KEY"),
    readServerEnv("CLOUDINARY_API_SECRET"),
    readServerEnv("CLOUDINARY_UPLOAD_PRESET"),
    resolveCloudinaryFolder(),
  ]);

  if (cloudName && apiKey && apiSecret) {
    return { configured: true, mode: "signed", cloudName, baseFolder };
  }
  if (cloudName && uploadPreset) {
    return { configured: true, mode: "unsigned", cloudName, baseFolder };
  }
  return {
    configured: false,
    mode: "inline",
    cloudName: cloudName || null,
    baseFolder,
  };
}

export function toCloudinaryTransformedUrl(url: string, width?: number): string {
  if (!url.includes("res.cloudinary.com") || !url.includes("/image/upload/")) {
    return url;
  }
  const [prefix, suffix] = url.split("/image/upload/");
  if (!prefix || !suffix) return url;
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

export interface CloudinaryUploadSignature {
  mode: CloudinaryStatus["mode"];
  cloudName: string | null;
  folder: string;
  apiKey?: string;
  timestamp?: string;
  signature?: string;
  uploadPreset?: string;
}

export async function createCloudinaryUploadSignature(
  requestedFolder?: string
): Promise<CloudinaryUploadSignature> {
  const status = await getCloudinaryStatus();
  const folder = await resolveCloudinaryFolder(requestedFolder);

  if (!status.configured || !status.cloudName) {
    return { mode: "inline", cloudName: null, folder };
  }

  if (status.mode === "signed") {
    const [apiKey, apiSecret] = await Promise.all([
      readServerEnv("CLOUDINARY_API_KEY"),
      readServerEnv("CLOUDINARY_API_SECRET"),
    ]);
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = await signCloudinaryParams({ folder, timestamp }, apiSecret);
    return {
      mode: "signed",
      cloudName: status.cloudName,
      folder,
      apiKey,
      timestamp,
      signature,
    };
  }

  return {
    mode: "unsigned",
    cloudName: status.cloudName,
    folder,
    uploadPreset: await readServerEnv("CLOUDINARY_UPLOAD_PRESET"),
  };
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

  const folder = await resolveCloudinaryFolder(input.folder);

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
    const apiKey = await readServerEnv("CLOUDINARY_API_KEY");
    const apiSecret = await readServerEnv("CLOUDINARY_API_SECRET");
    const timestamp = String(Math.floor(Date.now() / 1000));
    const signature = await signCloudinaryParams(
      { folder, timestamp },
      apiSecret
    );
    body.append("api_key", apiKey);
    body.append("timestamp", timestamp);
    body.append("signature", signature);
  } else {
    body.append("upload_preset", await readServerEnv("CLOUDINARY_UPLOAD_PRESET"));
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
