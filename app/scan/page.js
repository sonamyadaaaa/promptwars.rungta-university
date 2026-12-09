"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useTranslation } from "@/lib/i18n";
import { detectDocumentGaps } from "@/lib/eligibility/gap-detector";
import AppShell from "@/components/AppShell";
import CameraCapture from "@/components/CameraCapture";
import ScreenStates from "@/components/ScreenStates";

const DocumentResultView = dynamic(
  () => import("@/components/DocumentResultView")
);

const SAMPLE_REQUIRED_DOCUMENTS = [
  {
    doc_type: "identity_card",
    document_name_en: "Identity Proof",
    document_name_hi: "पहचान पत्र",
    mandatory: true,
  },
  {
    doc_type: "income_certificate",
    document_name_en: "Income Certificate",
    document_name_hi: "आय प्रमाण पत्र",
    mandatory: true,
  },
  {
    doc_type: "age_proof",
    document_name_en: "Age Proof",
    document_name_hi: "उम्र का प्रमाण",
    mandatory: true,
  },
  {
    doc_type: "bank_passbook",
    document_name_en: "Bank Passbook",
    document_name_hi: "बैंक पासबुक",
    mandatory: true,
  },
];

/**
 * S07 (Scan Document) & S08 (Document Result + Gap Detector)
 * Doc 01 S07 & S08, FR-030 to FR-040:
 * - Captures/compresses image <= 1 MB (discarded after POST /api/scan)
 * - Shows editable extracted fields requiring confirmation
 * - Tracks confirmed documents in memory only to run Gap Detector across documents
 */
export default function ScanPage() {
  const { lang, t } = useTranslation();

  const [step, setStep] = useState("capture"); // capture | loading | result | error
  const [scanResult, setScanResult] = useState(null);
  const [confirmedDocs, setConfirmedDocs] = useState([]);
  const [gapResult, setGapResult] = useState(null);

  const handleUploadFile = async ({
    blob,
    fileName,
    mimeType,
    coverApplied,
  }) => {
    setStep("loading");
    try {
      const formData = new FormData();
      formData.append("file", blob, fileName || "document.jpg");
      formData.append("language", lang);
      formData.append("cover_applied", coverApplied ? "true" : "false");

      const res = await fetch("/api/scan", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) {
        setStep("error");
        return;
      }

      const json = await res.json();
      setScanResult(json);

      // Compute preview gap detector with existing confirmed docs + current scan
      const previewGap = detectDocumentGaps({
        confirmedDocuments: [
          ...confirmedDocs,
          { doc_type: json.doc_type, fields: json.extracted_fields },
        ],
        requiredDocuments: SAMPLE_REQUIRED_DOCUMENTS,
      });
      setGapResult(previewGap);
      setStep("result");
    } catch {
      setStep("error");
    }
  };

  const handleConfirmDocument = (confirmedDoc) => {
    const nextConfirmed = [...confirmedDocs, confirmedDoc];
    setConfirmedDocs(nextConfirmed);
    const updatedGap = detectDocumentGaps({
      confirmedDocuments: nextConfirmed,
      requiredDocuments: SAMPLE_REQUIRED_DOCUMENTS,
    });
    setGapResult(updatedGap);
  };

  return (
    <AppShell
      title={step === "result" ? t("s08_title") : t("s07_title")}
      showBack={true}
      backHref="/"
      showHelp={true}
      showBottomNav={true}
    >
      {step === "loading" ? (
        <div className="flex flex-col gap-4">
          <p className="text-[1.25rem] font-semibold text-ink text-center">
            {t("s07_processing")}
          </p>
          <ScreenStates status="loading" />
        </div>
      ) : step === "error" ? (
        <ScreenStates status="error" onRetry={() => setStep("capture")} />
      ) : step === "result" && scanResult ? (
        <DocumentResultView
          scanResult={scanResult}
          gapResult={gapResult}
          onConfirm={handleConfirmDocument}
          onScanAnother={() => {
            setScanResult(null);
            setStep("capture");
          }}
        />
      ) : (
        <CameraCapture onSubmitFile={handleUploadFile} processing={false} />
      )}
    </AppShell>
  );
}
