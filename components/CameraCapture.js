"use client";

import { useEffect, useRef, useState } from "react";
import {
  Camera,
  Image as ImageIcon,
  FileText,
  RotateCcw,
  Check,
  ShieldAlert,
  Video,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { processDocumentFile } from "@/lib/image";
import BigButton from "./BigButton";
import SpeakButton from "./SpeakButton";
import StatusCard from "./StatusCard";

const DEFAULT_COVER_BOX = { x: 0.1, y: 0.58, width: 0.8, height: 0.2 };

/**
 * S07. CameraCapture
 * Doc 01 S07, Doc 04 §6.4, FR-030 to FR-033, FR-037:
 * - Primary: <input type="file" capture="environment"> + gallery + PDF fallback
 * - Optional live camera stream where supported
 * - Quality check (size, brightness, blur) with specific retake tips
 * - Image compression <= 1 MB + EXIF stripping
 * - Aadhaar warning & interactive on-device cover-up step
 */
export default function CameraCapture({
  onSubmitFile,
  processing = false,
}) {
  const { t } = useTranslation();

  const cameraInputRef = useRef(null);
  const galleryInputRef = useRef(null);
  const pdfInputRef = useRef(null);
  const videoRef = useRef(null);
  const streamRef = useRef(null);

  const [rawFile, setRawFile] = useState(null);
  const [processed, setProcessed] = useState(null);
  const [qualityError, setQualityError] = useState(null);
  const [coverEnabled, setCoverEnabled] = useState(false);
  const [liveCameraOpen, setLiveCameraOpen] = useState(false);
  const [cameraDenied, setCameraDenied] = useState(false);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((tr) => tr.stop());
      }
      if (processed?.previewUrl) {
        URL.revokeObjectURL(processed.previewUrl);
      }
    };
  }, [processed]);

  const stopLiveCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setLiveCameraOpen(false);
  };

  const runProcessing = async (file, useCover) => {
    setQualityError(null);
    const result = await processDocumentFile(file, {
      coverBox: useCover ? DEFAULT_COVER_BOX : null,
    });
    if (!result.ok) {
      setProcessed(null);
      setQualityError({
        reason: result.reason,
        tipKey: result.tipKey,
      });
      return;
    }
    setProcessed(result);
  };

  const handleFilePicked = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setRawFile(file);
    await runProcessing(file, coverEnabled);
  };

  const handleToggleCover = async () => {
    const next = !coverEnabled;
    setCoverEnabled(next);
    if (rawFile && !processed?.isPdf) {
      await runProcessing(rawFile, next);
    }
  };

  const handleOpenLiveCamera = async () => {
    setCameraDenied(false);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setCameraDenied(true);
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      setLiveCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 0);
    } catch {
      setCameraDenied(true);
    }
  };

  const handleCaptureLiveFrame = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    canvas.toBlob(
      async (blob) => {
        stopLiveCamera();
        if (!blob) return;
        const captured = new File([blob], "camera-capture.jpg", {
          type: "image/jpeg",
        });
        setRawFile(captured);
        await runProcessing(captured, coverEnabled);
      },
      "image/jpeg",
      0.9
    );
  };

  const handleRetake = () => {
    if (processed?.previewUrl) {
      URL.revokeObjectURL(processed.previewUrl);
    }
    setRawFile(null);
    setProcessed(null);
    setQualityError(null);
    setCoverEnabled(false);
  };

  const handleUsePhoto = () => {
    if (!processed?.blob) return;
    onSubmitFile({
      blob: processed.blob,
      fileName: processed.fileName,
      mimeType: processed.mimeType,
      sizeBytes: processed.sizeBytes,
      coverApplied: coverEnabled,
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Framing guide */}
      <section className="flex flex-col gap-3 rounded-card border-2 border-border bg-surface p-4 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex-1 text-[1.25rem] font-semibold text-ink safe-wrap">
            {t("s07_frame_hint")}
          </p>
          <SpeakButton size="sm" label={t("s07_frame_hint")} text={t("s07_frame_hint")} />
        </div>

        {/* Framing rectangle visual guide */}
        {!processed && !liveCameraOpen ? (
          <div className="flex min-h-[10rem] items-center justify-center rounded-card border-4 border-dashed border-primary bg-primary-light/60 p-4 text-center">
            <Camera className="h-14 w-14 text-primary-dark" strokeWidth={2.5} aria-hidden="true" />
          </div>
        ) : null}
      </section>

      {/* Quality error / retake prompt (FR-033) */}
      {qualityError ? (
        <StatusCard
          variant="warning"
          title={t("s07_retake_title")}
          description={t(qualityError.tipKey)}
          speakable
        />
      ) : null}

      {cameraDenied ? (
        <StatusCard
          variant="info"
          title={t("s07_camera_denied")}
          speakable
        />
      ) : null}

      {/* Live camera viewfinder if opened */}
      {liveCameraOpen ? (
        <section className="flex flex-col gap-3 rounded-card border-2 border-primary bg-surface p-3 shadow-card">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full rounded-card bg-black"
          />
          <BigButton variant="primary" icon={Camera} onClick={handleCaptureLiveFrame}>
            {t("s07_capture_frame_btn")}
          </BigButton>
          <BigButton variant="secondary" onClick={stopLiveCamera}>
            {t("btn_cancel")}
          </BigButton>
        </section>
      ) : null}

      {/* Hidden file inputs (primary capture="environment" + gallery + PDF) */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/jpeg,image/png"
        capture="environment"
        onChange={handleFilePicked}
        className="sr-only"
        aria-label={t("s07_take_photo_btn")}
      />
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/jpeg,image/png"
        onChange={handleFilePicked}
        className="sr-only"
        aria-label={t("s07_gallery_btn")}
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept="application/pdf"
        onChange={handleFilePicked}
        className="sr-only"
        aria-label={t("s07_pdf_btn")}
      />

      {/* Capture / Upload buttons when no preview yet */}
      {!processed && !liveCameraOpen ? (
        <div className="flex flex-col gap-3">
          <BigButton
            variant="primary"
            icon={Camera}
            onClick={() => cameraInputRef.current?.click()}
          >
            {t("s07_take_photo_btn")}
          </BigButton>
          <BigButton
            variant="secondary"
            icon={ImageIcon}
            onClick={() => galleryInputRef.current?.click()}
          >
            {t("s07_gallery_btn")}
          </BigButton>
          <BigButton
            variant="secondary"
            icon={FileText}
            onClick={() => pdfInputRef.current?.click()}
          >
            {t("s07_pdf_btn")}
          </BigButton>
          <button
            type="button"
            onClick={handleOpenLiveCamera}
            className="inline-flex min-h-[3.5rem] items-center justify-center gap-2 rounded-button px-4 py-2 text-[1.125rem] font-semibold text-primary-dark underline"
          >
            <Video className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t("s07_live_camera_btn")}</span>
          </button>
        </div>
      ) : null}

      {/* Preview + Aadhaar warning & cover-up step (FR-037) */}
      {processed ? (
        <section className="flex flex-col gap-4 rounded-card border-2 border-border bg-surface p-4 shadow-card">
          <h2 className="text-[1.5rem] font-bold text-ink safe-wrap">
            {t("s07_preview_title")}
          </h2>

          {processed.previewUrl ? (
            <div className="relative overflow-hidden rounded-card border-2 border-border bg-canvas">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={processed.previewUrl}
                alt={t("s07_preview_title")}
                className="max-h-80 w-full object-contain"
              />
            </div>
          ) : (
            <p className="rounded-card border border-border bg-canvas p-3 text-[1.125rem] font-semibold text-ink safe-wrap">
              {processed.fileName} ({Math.round(processed.sizeBytes / 1024)} KB)
            </p>
          )}

          {/* Aadhaar cover-up warning & toggle (FR-037) */}
          {!processed.isPdf ? (
            <StatusCard
              variant="warning"
              title={t("s07_aadhaar_warn_title")}
              description={t("s07_aadhaar_warn_body")}
              speakable
            >
              <div className="mt-3">
                <BigButton
                  variant="secondary"
                  icon={ShieldAlert}
                  onClick={handleToggleCover}
                >
                  {coverEnabled
                    ? t("s07_cover_toggle_off")
                    : t("s07_cover_toggle_on")}
                </BigButton>
              </div>
            </StatusCard>
          ) : null}

          <div className="flex flex-col gap-3">
            <BigButton
              variant="primary"
              icon={Check}
              loading={processing}
              onClick={handleUsePhoto}
            >
              {t("s07_use_photo_btn")}
            </BigButton>
            <BigButton
              variant="secondary"
              icon={RotateCcw}
              disabled={processing}
              onClick={handleRetake}
            >
              {t("s07_retake_btn")}
            </BigButton>
          </div>
        </section>
      ) : null}
    </div>
  );
}
