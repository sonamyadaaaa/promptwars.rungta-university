/**
 * Client Image Quality Check, Resize, Compression (<= 1 MB), and EXIF Stripping
 * Sources: Doc 03 (SRS) FR-030 to FR-033, VAL-09, ERR-04, ERR-05; Doc 04 §6.4.
 */

import { applyCoverBoxToCanvas } from "./mask.js";

export const ACCEPTED_MIME_TYPES = Object.freeze([
  "image/jpeg",
  "image/png",
  "application/pdf",
]);

export const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB (VAL-09)
export const MAX_UPLOAD_BYTES = 1024 * 1024; // 1 MB (FR-032)
export const MAX_DIMENSION_PX = 1600;
export const MIN_WIDTH_PX = 320;
export const MIN_HEIGHT_PX = 240;
export const MIN_BRIGHTNESS = 45;
export const MAX_BRIGHTNESS = 245;
export const MIN_LAPLACIAN_VARIANCE = 15;

/**
 * Validate MIME type and raw file size (<= 10 MB) per VAL-09 & FR-031.
 */
export function validateFileInput(file) {
  if (!file || typeof file !== "object") {
    return { ok: false, reason: "invalid_file", messageKey: "s07_err_file_type" };
  }
  const type = (file.type || "").toLowerCase();
  if (!ACCEPTED_MIME_TYPES.includes(type)) {
    return { ok: false, reason: "invalid_type", messageKey: "s07_err_file_type" };
  }
  if (typeof file.size === "number" && file.size > MAX_RAW_FILE_BYTES) {
    return { ok: false, reason: "too_large", messageKey: "s07_err_file_size" };
  }
  if (typeof file.size === "number" && file.size === 0) {
    return { ok: false, reason: "empty_file", messageKey: "s07_err_file_type" };
  }
  return { ok: true, reason: null, messageKey: null };
}

/**
 * Analyze raw RGBA pixel buffer for minimum size, brightness, and Laplacian blur variance (FR-033).
 * Pure function so it can be unit tested directly on synthetic pixel buffers.
 */
export function analyzeImagePixels(rgba, width, height) {
  if (!rgba || width < MIN_WIDTH_PX || height < MIN_HEIGHT_PX) {
    return {
      ok: false,
      reason: "too_small",
      tipKey: "s07_tip_too_small",
      width,
      height,
      brightness: 0,
      blurVariance: 0,
    };
  }

  const totalPixels = width * height;
  const gray = new Float32Array(totalPixels);
  let brightnessSum = 0;

  for (let i = 0; i < totalPixels; i += 1) {
    const idx = i * 4;
    const lum = 0.299 * rgba[idx] + 0.587 * rgba[idx + 1] + 0.114 * rgba[idx + 2];
    gray[i] = lum;
    brightnessSum += lum;
  }

  const brightness = brightnessSum / totalPixels;

  if (brightness < MIN_BRIGHTNESS) {
    return {
      ok: false,
      reason: "too_dark",
      tipKey: "s07_tip_too_dark",
      width,
      height,
      brightness,
      blurVariance: 0,
    };
  }

  if (brightness > MAX_BRIGHTNESS) {
    return {
      ok: false,
      reason: "too_bright",
      tipKey: "s07_tip_too_bright",
      width,
      height,
      brightness,
      blurVariance: 0,
    };
  }

  // 4-neighbor discrete Laplacian variance on downsampled/interior pixels
  let lapSum = 0;
  let lapSqSum = 0;
  let count = 0;

  for (let y = 1; y < height - 1; y += 1) {
    const rowOffset = y * width;
    for (let x = 1; x < width - 1; x += 1) {
      const idx = rowOffset + x;
      const lap =
        gray[idx - width] +
        gray[idx + width] +
        gray[idx - 1] +
        gray[idx + 1] -
        4 * gray[idx];
      lapSum += lap;
      lapSqSum += lap * lap;
      count += 1;
    }
  }

  const meanLap = count > 0 ? lapSum / count : 0;
  const blurVariance = count > 0 ? lapSqSum / count - meanLap * meanLap : 0;

  if (blurVariance < MIN_LAPLACIAN_VARIANCE) {
    return {
      ok: false,
      reason: "too_blurry",
      tipKey: "s07_tip_too_blurry",
      width,
      height,
      brightness,
      blurVariance,
    };
  }

  return {
    ok: true,
    reason: null,
    tipKey: null,
    width,
    height,
    brightness,
    blurVariance,
  };
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Re-encode canvas as JPEG <= 1 MB (1,048,576 bytes).
 * Canvas re-encoding strips all EXIF metadata automatically (Doc 04 §6.4).
 */
export async function compressCanvasToMaxBytes(
  sourceCanvas,
  maxBytes = MAX_UPLOAD_BYTES
) {
  const qualities = [0.85, 0.7, 0.55, 0.4, 0.25];
  let workCanvas = sourceCanvas;

  for (let scalePass = 0; scalePass < 3; scalePass += 1) {
    for (const q of qualities) {
      const blob = await canvasToBlob(workCanvas, "image/jpeg", q);
      if (blob && blob.size <= maxBytes) {
        return {
          ok: true,
          blob,
          sizeBytes: blob.size,
          quality: q,
          width: workCanvas.width,
          height: workCanvas.height,
        };
      }
    }

    // Downscale by 0.75x and retry if still > maxBytes
    const nextCanvas = document.createElement("canvas");
    nextCanvas.width = Math.max(MIN_WIDTH_PX, Math.round(workCanvas.width * 0.75));
    nextCanvas.height = Math.max(
      MIN_HEIGHT_PX,
      Math.round(workCanvas.height * 0.75)
    );
    const ctx = nextCanvas.getContext("2d");
    if (ctx) {
      ctx.drawImage(workCanvas, 0, 0, nextCanvas.width, nextCanvas.height);
    }
    workCanvas = nextCanvas;
  }

  return { ok: false, blob: null, sizeBytes: 0, quality: 0 };
}

function loadImageFromFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image_decode_failed"));
    };
    img.src = url;
  });
}

/**
 * Process a selected JPG, PNG, or PDF file in the browser:
 * - Validates type and <= 10 MB raw size
 * - For images: runs quality check (size, brightness, blur), applies optional Aadhaar coverBox,
 *   strips EXIF via canvas re-draw, and compresses to <= 1 MB JPEG.
 */
export async function processDocumentFile(file, { coverBox = null } = {}) {
  const valid = validateFileInput(file);
  if (!valid.ok) {
    return { ok: false, reason: valid.reason, tipKey: valid.messageKey };
  }

  if ((file.type || "").toLowerCase() === "application/pdf") {
    if (file.size > MAX_UPLOAD_BYTES) {
      return {
        ok: false,
        reason: "pdf_too_large",
        tipKey: "s07_err_pdf_size",
      };
    }
    return {
      ok: true,
      blob: file,
      fileName: file.name || "document.pdf",
      mimeType: "application/pdf",
      sizeBytes: file.size,
      isPdf: true,
      previewUrl: null,
    };
  }

  const img = await loadImageFromFile(file);
  const rawWidth = img.naturalWidth || img.width;
  const rawHeight = img.naturalHeight || img.height;

  // Compute scaled dimensions preserving aspect ratio
  const scale = Math.min(1, MAX_DIMENSION_PX / Math.max(rawWidth, rawHeight));
  const targetWidth = Math.round(rawWidth * scale);
  const targetHeight = Math.round(rawHeight * scale);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  // Quality check on rendered pixel buffer
  const imgData = ctx.getImageData(0, 0, targetWidth, targetHeight);
  const quality = analyzeImagePixels(imgData.data, targetWidth, targetHeight);
  if (!quality.ok) {
    return {
      ok: false,
      reason: quality.reason,
      tipKey: quality.tipKey,
      metrics: quality,
    };
  }

  // Apply on-device privacy cover-up box before compression if user enabled it (FR-037)
  if (coverBox) {
    applyCoverBoxToCanvas(canvas, coverBox);
  }

  const compressed = await compressCanvasToMaxBytes(canvas, MAX_UPLOAD_BYTES);
  if (!compressed.ok || !compressed.blob) {
    return {
      ok: false,
      reason: "compression_failed",
      tipKey: "s07_err_file_size",
    };
  }

  const previewUrl = URL.createObjectURL(compressed.blob);
  return {
    ok: true,
    blob: compressed.blob,
    fileName: (file.name || "scan").replace(/\.[^.]+$/, "") + ".jpg",
    mimeType: "image/jpeg",
    sizeBytes: compressed.sizeBytes,
    width: compressed.width,
    height: compressed.height,
    isPdf: false,
    previewUrl,
  };
}
