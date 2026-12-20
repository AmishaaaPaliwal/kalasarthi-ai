"use client";

function toJpeg(source: CanvasImageSource, width: number, height: number, maxSide: number, quality: number) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  canvas.getContext("2d")!.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", quality);
}

/** Shrinks a photo to a JPEG data URL small enough to send to the AI and store with the listing. */
export async function compressImage(file: File, maxSide = 1024, quality = 0.82): Promise<string> {
  const bitmap = await createImageBitmap(file);
  try {
    return toJpeg(bitmap, bitmap.width, bitmap.height, maxSide, quality);
  } finally {
    bitmap.close();
  }
}

/** Re-encodes an image data URL (for example a large PNG from the AI) as a compact JPEG. */
export function compressDataUrl(url: string, maxSide = 1024, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(toJpeg(img, img.naturalWidth, img.naturalHeight, maxSide, quality));
    img.onerror = () => reject(new Error("Could not read the image."));
    img.src = url;
  });
}
