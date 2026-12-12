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

export interface MediaDeleteResult {
  deleted: boolean;
  publicId: string | null;
  result?: string;
  reason?: string;
}

const CLOUDINARY_TRANSFORM_PREFIX =
  /^(?:f|q|w|h|c|g|e|dpr|ar|fl|bo|b|r|a|x|y|z|t|l|u|o|if|pg|dl|dn|du|eo|so|cs|co|zoom)_/;

export function extractCloudinaryPublicId(
  url: string,
  expectedCloudName?: string | null
): string | null {
  let parsed: URL;
  try {
    parsed = new URL(url.trim());
  } catch {
    return null;
  }

  if (parsed.hostname !== "res.cloudinary.com") {
    return null;
  }

  const segments = parsed.pathname.split("/").filter(Boolean);
  if (segments.length < 4) return null;

  const [cloudName, resourceType, deliveryType, ...rest] = segments;
  if (!cloudName || resourceType !== "image" || deliveryType !== "upload") {
    return null;
  }
  if (expectedCloudName && cloudName !== expectedCloudName) {
    return null;
  }

  const versionIndex = rest.findIndex((seg) => /^v\d+$/.test(seg));
  let publicSegments: string[];
  if (versionIndex >= 0) {
    publicSegments = rest.slice(versionIndex + 1);
  } else {
    let idx = 0;
    while (idx < rest.length - 1) {
      const seg = rest[idx];
      if (!seg || (!seg.includes(",") && !CLOUDINARY_TRANSFORM_PREFIX.test(seg))) {
        break;
      }
      idx += 1;
    }
    publicSegments = rest.slice(idx);
  }

  if (!publicSegments.length) return null;
  const joined = decodeURIComponent(publicSegments.join("/"));
  const withoutExt = joined.replace(/\.[^/.]+$/, "");
  return withoutExt || null;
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
    signal: AbortSignal.timeout(25000),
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

export async function deleteMediaAsset(url: string): Promise<MediaDeleteResult> {
  const trimmed = url.trim();
  if (!trimmed) {
    return { deleted: false, publicId: null, reason: "Empty URL" };
  }

  const [cloudName, apiKey, apiSecret] = await Promise.all([
    readServerEnv("CLOUDINARY_CLOUD_NAME"),
    readServerEnv("CLOUDINARY_API_KEY"),
    readServerEnv("CLOUDINARY_API_SECRET"),
  ]);

  const publicId = extractCloudinaryPublicId(trimmed, cloudName || undefined);
  if (!publicId) {
    return {
      deleted: false,
      publicId: null,
      reason: "URL is not a Cloudinary asset for this account",
    };
  }

  if (!cloudName || !apiKey || !apiSecret) {
    return {
      deleted: false,
      publicId,
      reason: "Cloudinary API credentials are not configured for server deletion",
    };
  }

  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = await signCloudinaryParams(
    { invalidate: "true", public_id: publicId, timestamp },
    apiSecret
  );

  const body = new FormData();
  body.append("public_id", publicId);
  body.append("invalidate", "true");
  body.append("api_key", apiKey);
  body.append("timestamp", timestamp);
  body.append("signature", signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cloudName
  )}/image/destroy`;

  const response = await fetch(endpoint, {
    method: "POST",
    body,
    signal: AbortSignal.timeout(4000),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => "");
    throw new Error(
      `Cloudinary delete failed (${response.status}): ${errText.slice(0, 200) || response.statusText}`
    );
  }

  const json = (await response.json()) as { result?: string };
  const result = json.result ?? "unknown";
  return {
    deleted: result === "ok",
    publicId,
    result,
  };
}

export async function deleteUnusedCloudinaryUrls(
  candidateUrls: string[],
  activeUrls: Set<string>
): Promise<MediaDeleteResult[]> {
  const activePublicIds = new Set<string>();
  for (const active of activeUrls) {
    const pid = extractCloudinaryPublicId(active);
    if (pid) activePublicIds.add(pid);
  }

  const seenPublicIds = new Set<string>();
  const toDelete: string[] = [];
  for (const rawUrl of candidateUrls) {
    const pid = extractCloudinaryPublicId(rawUrl);
    if (!pid || activePublicIds.has(pid) || seenPublicIds.has(pid)) {
      continue;
    }
    seenPublicIds.add(pid);
    toDelete.push(rawUrl);
  }

  if (!toDelete.length) return [];
  const deleteAll = Promise.allSettled(toDelete.map((u) => deleteMediaAsset(u))).then(
    (settled) =>
      settled
        .filter(
          (r): r is PromiseFulfilledResult<MediaDeleteResult> => r.status === "fulfilled"
        )
        .map((r) => r.value)
  );
  const timeoutGuard = new Promise<MediaDeleteResult[]>((resolve) => {
    setTimeout(() => resolve([]), 3500);
  });
  return Promise.race([deleteAll, timeoutGuard]);
}
