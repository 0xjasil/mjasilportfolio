import { useRef, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  cmsQueryKeys,
  deleteMediaFn,
  getMediaConfigFn,
  signMediaUploadFn,
  uploadMediaFn,
} from "@frontend/lib/cms-api";
import { optimizeCdnImage } from "@frontend/lib/cdn";
import { compressImageFile } from "@frontend/lib/image-pipeline";
import { LazyImage } from "@frontend/components/Motion";

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export interface UploadedImageMeta {
  url: string;
  thumbUrl: string;
  width: number;
  height: number;
  storage: "cloudinary" | "inline";
}

interface CloudinaryUploadFieldProps {
  label: string;
  value: string;
  folder?: string;
  required?: boolean;
  placeholder?: string;
  multiple?: boolean;
  showPreview?: boolean;
  ratio?: string;
  onChange: (url: string) => void;
  onUploaded?: (result: UploadedImageMeta) => void;
  onUploadedBatch?: (results: UploadedImageMeta[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
  onDeleted?: (deletedUrl: string) => void | Promise<void>;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read selected file."));
    reader.readAsDataURL(file);
  });
}

function measureImage(
  dataUrl: string
): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () =>
      resolve({
        width: img.naturalWidth || 1200,
        height: img.naturalHeight || 900,
      });
    img.onerror = () => resolve({ width: 1200, height: 900 });
    img.src = dataUrl;
  });
}

export function CloudinaryUploadField({
  label,
  value,
  folder = "portfolio",
  required = false,
  placeholder = "https://res.cloudinary.com/...",
  multiple = false,
  showPreview = true,
  ratio,
  onChange,
  onUploaded,
  onUploadedBatch,
  onUploadingChange,
  onDeleted,
}: CloudinaryUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const deleteMutation = useMutation({
    mutationFn: async (targetUrl: string) => {
      if (targetUrl.includes("res.cloudinary.com")) {
        return deleteMediaFn({ url: targetUrl });
      }
      return { deleted: false, publicId: null, reason: "Local URL cleared" };
    },
    onSuccess: async (res, targetUrl) => {
      setErrorMsg(null);
      onChange("");
      await onDeleted?.(targetUrl);
      setStatusNote(
        res.deleted
          ? "Deleted from Cloudinary CDN ✓"
          : res.reason
            ? `Cleared (${res.reason})`
            : "Image removed"
      );
    },
    onError: (err) => {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not delete image from Cloudinary."
      );
    },
  });

  const { data: mediaConfig } = useQuery({
    queryKey: cmsQueryKeys.mediaStatus,
    queryFn: () => getMediaConfigFn(),
    staleTime: 60_000,
  });

  const uploadMutation = useMutation({
    onMutate: () => {
      onUploadingChange?.(true);
    },
    mutationFn: async (files: File[]) => {
      const results: UploadedImageMeta[] = [];
      let originalBytes = 0;
      let uploadedBytes = 0;

      for (const selected of files) {
        const isImageType =
          selected.type.startsWith("image/") ||
          /\.(png|jpe?g|webp|gif|svg|avif)$/i.test(selected.name);
        if (!isImageType) {
          throw new Error(`Unsupported file "${selected.name}". Select an image.`);
        }
        if (selected.size > 25 * 1024 * 1024) {
          throw new Error(`"${selected.name}" exceeds the 25MB input limit.`);
        }

        // Downscale and re-encode before the file leaves the browser so oversized
        // screenshots never land on the CDN at full weight.
        const compressed = await compressImageFile(selected);
        if (compressed.bytes > 8 * 1024 * 1024) {
          throw new Error(`"${selected.name}" still exceeds the 8MB limit after compression.`);
        }
        originalBytes += compressed.originalBytes;
        uploadedBytes += compressed.bytes;
        const file = compressed.file;

        // Request upload signature first so large images upload directly to Cloudinary without hitting serverless body limits.
        const sig = await signMediaUploadFn({ folder });
        if (sig.mode !== "inline" && sig.cloudName) {
          const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(
            sig.cloudName
          )}/image/upload`;
          const body = new FormData();
          body.append("file", file);
          body.append("folder", sig.folder);
          if (sig.mode === "signed" && sig.apiKey && sig.timestamp && sig.signature) {
            body.append("api_key", sig.apiKey);
            body.append("timestamp", sig.timestamp);
            body.append("signature", sig.signature);
          } else if (sig.uploadPreset) {
            body.append("upload_preset", sig.uploadPreset);
          }

          const cloudRes = await fetch(endpoint, { method: "POST", body });
          if (!cloudRes.ok) {
            const errText = await cloudRes.text().catch(() => "");
            throw new Error(
              `Cloudinary upload failed (${cloudRes.status}): ${errText.slice(0, 180) || cloudRes.statusText}`
            );
          }
          const cloudJson = (await cloudRes.json()) as {
            secure_url?: string;
            width?: number;
            height?: number;
          };
          if (!cloudJson.secure_url) {
            throw new Error("Cloudinary upload did not return secure_url.");
          }
          results.push({
            url: optimizeCdnImage(cloudJson.secure_url),
            thumbUrl: optimizeCdnImage(cloudJson.secure_url, 600),
            width: cloudJson.width ?? 1200,
            height: cloudJson.height ?? 900,
            storage: "cloudinary",
          });
          continue;
        }

        const dataUrl = await readFileAsDataUrl(file);
        const dims = await measureImage(dataUrl);
        const res = await uploadMediaFn({
          data: {
            dataUrl,
            fileName: file.name,
            folder,
            width: dims.width,
            height: dims.height,
          },
        });
        results.push({
          url: res.url,
          thumbUrl: res.thumbUrl,
          width: res.width,
          height: res.height,
          storage: res.storage,
        });
      }
      return { results, originalBytes, uploadedBytes };
    },
    onSuccess: ({ results, originalBytes, uploadedBytes }) => {
      setErrorMsg(null);
      const first = results[0];
      if (!multiple && first) {
        onChange(first.url);
      }
      if (onUploadedBatch) {
        onUploadedBatch(results);
      } else {
        results.forEach((item) => onUploaded?.(item));
      }
      const storageLabel =
        first?.storage === "cloudinary"
          ? "Uploaded to Cloudinary CDN ✓"
          : "Saved inline (set CLOUDINARY_* in .env for CDN upload)";
      const compressionLabel =
        originalBytes > uploadedBytes
          ? ` · compressed ${formatBytes(originalBytes)} → ${formatBytes(uploadedBytes)}`
          : " · already optimised";
      setStatusNote(
        (results.length > 1
          ? `${results.length} images ${first?.storage === "cloudinary" ? "pushed to Cloudinary CDN ✓" : "added"}`
          : storageLabel) + compressionLabel
      );
    },
    onError: (err) => {
      setStatusNote(null);
      setErrorMsg(err instanceof Error ? err.message : "Upload failed.");
    },
    onSettled: () => {
      onUploadingChange?.(false);
    },
  });

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = multiple ? Array.from(fileList) : [fileList[0]!];
    uploadMutation.mutate(files);
  };

  return (
    <div className="space-y-3">
      {!multiple && (
        <label className="block">
          <span className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs uppercase text-[var(--asa-gray)]">
            <span className="flex flex-wrap items-center gap-2">
              <span>{label}</span>
              {ratio && (
                <span className="border border-[var(--asa-dim)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--asa-white)]">
                  Ratio {ratio}
                </span>
              )}
            </span>
            <span className="font-mono text-[10px]">
              {mediaConfig?.configured
                ? `Cloudinary CDN (${mediaConfig.cloudName} · ${
                    folder.startsWith("portfolio/")
                      ? `${mediaConfig.baseFolder}/${folder.slice("portfolio/".length)}`
                      : folder === "portfolio"
                        ? mediaConfig.baseFolder
                        : `${mediaConfig.baseFolder}/${folder}`
                  })`
                : "Inline fallback (no CDN env)"}
            </span>
          </span>
          <input
            required={required}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="w-full border border-[var(--asa-dim)] bg-[var(--asa-black)] px-3 py-2 text-xs focus:border-[var(--asa-white)] focus:outline-none"
          />
        </label>
      )}

      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        className={`flex cursor-pointer flex-wrap items-center justify-between gap-3 border px-3 py-3 text-xs transition-colors ${
          dragging
            ? "border-[var(--asa-white)] bg-[var(--asa-faint)]"
            : "border-dashed border-[var(--asa-dim)] bg-[var(--asa-black)] hover:border-[var(--asa-gray)]"
        }`}
      >
        <div className="space-y-0.5">
          <p className="font-bold uppercase text-[var(--asa-white)]">
            {uploadMutation.isPending
              ? "Uploading to CDN..."
              : multiple
                ? "+ Upload Stills to Cloudinary CDN (select 1 or more)"
                : "Drop image or click to upload"}
          </p>
          <p className="text-[10px] text-[var(--asa-gray)]">
            {ratio ? `Ratio ${ratio} · ` : ""}
            {multiple
              ? "Select 1 or more files · PNG, JPG, WebP, SVG · Max 8MB"
              : "PNG, JPG, WebP, SVG · Max 8MB"}
          </p>
        </div>

        <span className="btn-bracket">
          <span>{uploadMutation.isPending ? "Wait..." : "Select File"}</span>
        </span>

        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple={multiple}
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {statusNote && (
        <p className="text-[10px] uppercase text-[var(--asa-white)]">
          {statusNote}
        </p>
      )}
      {!multiple && value.trim() && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {value.includes("res.cloudinary.com") ? (
            <p className="min-w-0 flex-1 truncate font-mono text-[10px] text-[var(--asa-gray)]">
              Cloud link:{" "}
              <a
                href={value}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-[var(--asa-white)]"
              >
                {value}
              </a>
            </p>
          ) : (
            <span className="text-[10px] uppercase text-[var(--asa-gray)]">
              Local / External asset
            </span>
          )}
          <button
            type="button"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate(value)}
            className="border border-destructive/70 px-2.5 py-1 text-[10px] font-bold uppercase text-destructive hover:bg-destructive hover:text-[var(--asa-white)] disabled:opacity-50"
          >
            {deleteMutation.isPending
              ? "Deleting..."
              : value.includes("res.cloudinary.com")
                ? "Delete from Cloud"
                : "Clear"}
          </button>
        </div>
      )}
      {errorMsg && <p className="text-xs text-destructive">{errorMsg}</p>}

      {showPreview && !multiple && value && (
        <div className="w-40 border border-[var(--asa-dim)] bg-[var(--asa-faint)] p-1.5">
          <LazyImage
            src={value}
            alt={label}
            widthHint={320}
            className="aspect-[1.49] w-full object-cover"
          />
        </div>
      )}
    </div>
  );
}
