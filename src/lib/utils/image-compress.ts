'use client';

import {
  isAllowedPhotoMime,
  MAX_PHOTO_BYTES,
  type AllowedPhotoMimeType,
} from '@/lib/validators/items';

export interface CompressedPhotoResult {
  file: File;
  originalBytes: number;
  compressedBytes: number;
  wasCompressed: boolean;
}

const MAX_DIMENSION = 1600;
const TARGET_QUALITY = 0.82;
const SKIP_UNDER_BYTES = 350 * 1024; // Avoid re-encoding tiny already-optimized images

function replaceExtension(filename: string, newExt: string): string {
  const base = filename.replace(/\.[^/.]+$/, '');
  return `${base || 'photo'}.${newExt}`;
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Could not decode image for compression.'));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: AllowedPhotoMimeType,
  quality: number,
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Compresses large JPEG/PNG/WebP photos client-side before upload to Supabase Storage.
 * Resizes longest edge to <= 1600px and prefers WebP (fallback JPEG).
 * Always returns the smaller file so quality/size never regresses.
 */
export async function compressImageClientSide(file: File): Promise<CompressedPhotoResult> {
  const originalBytes = file.size;

  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { file, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
  }

  if (!isAllowedPhotoMime(file.type) || file.size <= SKIP_UNDER_BYTES) {
    return { file, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
  }

  try {
    const img = await loadImage(file);
    const { naturalWidth, naturalHeight } = img;

    if (naturalWidth === 0 || naturalHeight === 0) {
      return { file, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
    }

    const scale = Math.min(1, MAX_DIMENSION / Math.max(naturalWidth, naturalHeight));
    const targetWidth = Math.max(1, Math.round(naturalWidth * scale));
    const targetHeight = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return { file, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    let targetMime: AllowedPhotoMimeType = 'image/webp';
    let blob = await canvasToBlob(canvas, targetMime, TARGET_QUALITY);

    if (!blob || blob.type !== 'image/webp') {
      targetMime = 'image/jpeg';
      blob = await canvasToBlob(canvas, targetMime, TARGET_QUALITY);
    }

    if (!blob || (blob.size >= originalBytes && originalBytes <= MAX_PHOTO_BYTES)) {
      return { file, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
    }

    const ext = targetMime === 'image/webp' ? 'webp' : 'jpg';
    const compressedFile = new File([blob], replaceExtension(file.name, ext), {
      type: targetMime,
      lastModified: Date.now(),
    });

    return {
      file: compressedFile,
      originalBytes,
      compressedBytes: compressedFile.size,
      wasCompressed: true,
    };
  } catch {
    // Gracefully fall back to the original validated file if Canvas fails
    return { file, originalBytes, compressedBytes: originalBytes, wasCompressed: false };
  }
}
