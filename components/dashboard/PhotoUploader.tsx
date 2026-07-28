"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Cropper, { type Area } from "react-easy-crop";
import { cropToBlob } from "@/lib/photo/cropToBlob";
import { broadcastPreviewUpdate } from "@/lib/dashboard/previewBroadcast";

const MIN_SHORT_SIDE = 1000;

export function PhotoUploader({
  pageId,
  currentPhotoUrl,
}: {
  pageId: string;
  currentPhotoUrl: string | null;
}) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const onCropComplete = useCallback((_area: Area, areaPixels: Area) => {
    setCroppedAreaPixels(areaPixels);
  }, []);

  function onFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      const shortSide = Math.min(img.naturalWidth, img.naturalHeight);
      if (shortSide < MIN_SHORT_SIDE) {
        setError(
          `That photo is too small (${img.naturalWidth}×${img.naturalHeight}). Use one at least ${MIN_SHORT_SIDE}px on the short side.`
        );
        URL.revokeObjectURL(objectUrl);
        return;
      }
      setImageSrc(objectUrl);
    };
    img.src = objectUrl;
  }

  async function handleUpload() {
    if (!imageSrc || !croppedAreaPixels) return;
    setUploading(true);
    setError(null);
    try {
      const { blob, width, height } = await cropToBlob(imageSrc, croppedAreaPixels);
      const form = new FormData();
      form.append("page_id", pageId);
      form.append("width", String(width));
      form.append("height", String(height));
      form.append("file", blob, "photo.jpg");

      const res = await fetch("/api/uploads/photo", {
        method: "POST",
        body: form,
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error ?? "Upload failed. Please try again.");
        return;
      }

      const body = await res.json();
      broadcastPreviewUpdate({ photoUrl: body.url });
      setImageSrc(null);
      router.refresh();
    } finally {
      setUploading(false);
    }
  }

  if (imageSrc) {
    return (
      <div className="photouploader">
        <div className="photouploader__cropstage">
          <Cropper
            image={imageSrc}
            crop={crop}
            zoom={zoom}
            aspect={4 / 5}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={onCropComplete}
          />
        </div>
        <input
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="photouploader__zoom"
          aria-label="Zoom"
        />
        {error ? <p className="authform__error">{error}</p> : null}
        <div className="photouploader__actions">
          <button
            type="button"
            className="authform__submit"
            style={{ marginTop: 0 }}
            disabled={uploading}
            onClick={handleUpload}
          >
            {uploading ? "Uploading…" : "Use this photo"}
          </button>
          <button
            type="button"
            className="authform__switch"
            onClick={() => setImageSrc(null)}
            disabled={uploading}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="photouploader">
      {currentPhotoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={currentPhotoUrl}
          alt="Current page photo"
          className="photouploader__preview"
        />
      ) : (
        <div className="photouploader__empty">No photo yet</div>
      )}
      {error ? <p className="authform__error">{error}</p> : null}
      <button
        type="button"
        className="authform__submit"
        style={{ marginTop: 12 }}
        onClick={() => fileInputRef.current?.click()}
      >
        {currentPhotoUrl ? "Replace photo" : "Upload photo"}
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={onFileChange}
      />
    </div>
  );
}
