export interface PixelCrop {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface CroppedImage {
  blob: Blob;
  width: number;
  height: number;
}

export async function cropToBlob(
  imageSrc: string,
  crop: PixelCrop,
  outputSize = 1200
): Promise<CroppedImage> {
  const image = await loadImage(imageSrc);
  const aspect = crop.width / crop.height;
  const outHeight = outputSize;
  const outWidth = Math.round(outputSize * aspect);

  const canvas = document.createElement("canvas");
  canvas.width = outWidth;
  canvas.height = outHeight;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");

  ctx.drawImage(
    image,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    outWidth,
    outHeight
  );

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve({ blob, width: outWidth, height: outHeight })
          : reject(new Error("Crop failed")),
      "image/jpeg",
      0.92
    );
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
