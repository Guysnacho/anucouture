"use client";

import { useState } from "react";
import { uploadPhoto } from "@/app/admin/actions";
import type { FormState } from "@/lib/forms";

const MAX_EDGE = 2000;

/**
 * Shrinks a photo in the browser before upload. Phone photos are far larger than the
 * shop needs, and redrawing them also drops EXIF data, including GPS location.
 */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode failed"))), "image/webp", 0.85),
  );
}

export function PhotoUpload({ productId }: { productId: string }) {
  const [status, setStatus] = useState<FormState>(null);
  const [busy, setBusy] = useState(false);

  async function upload(input: HTMLInputElement) {
    const files = [...(input.files ?? [])];
    setBusy(true);
    setStatus(null);
    try {
      for (const file of files) {
        const data = new FormData();
        data.set("photo", await shrink(file), "photo");
        const result = await uploadPhoto(productId, data);
        setStatus(result);
        if (!result?.ok) break;
      }
    } catch {
      setStatus({ ok: false, message: "Upload failed. Use a JPEG, PNG or WebP photo." });
    }
    setBusy(false);
    input.value = "";
  }

  return (
    <div>
      <label className="block text-sm text-muted">
        Add photos
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          disabled={busy}
          onChange={(event) => upload(event.currentTarget)}
          className="mt-2 block w-full text-sm file:mr-4 file:border-0 file:bg-gold file:px-4 file:py-2 file:text-background disabled:opacity-50"
        />
      </label>
      <p role="status" className={`mt-2 text-sm ${status?.ok ? "text-gold-soft" : "text-red-300"}`}>
        {busy ? "Uploading…" : status?.message}
      </p>
    </div>
  );
}
