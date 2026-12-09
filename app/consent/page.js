"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  KeyRound,
  Trash2,
  CheckCircle2,
  UserCheck,
  FileText,
} from "lucide-react";
import { useTranslation } from "@/lib/i18n";
import { useSession } from "@/lib/state/session";
import AppShell from "@/components/AppShell";
import BigButton from "@/components/BigButton";
import SpeakButton from "@/components/SpeakButton";
import Dialog from "@/components/Dialog";
import ScreenStates from "@/components/ScreenStates";

/**
 * S02. Privacy promise and consent
 * Doc 01 S02, R-PRIV-01, R-PRIV-02, FR-004 to FR-006:
 * Plain-language privacy promises, primary Agree button (records timestamp),
 * secondary Guest mode button (no server storage), and Full Policy dialog.
 */
export default function ConsentPage() {
  const router = useRouter();
  const { t } = useTranslation();
  const { acceptConsent, enterGuestMode } = useSession();
  const [policyOpen, setPolicyOpen] = useState(false);

  const promises = [
    {
      id: "no-aadhaar",
      icon: ShieldCheck,
      title: t("s02_promise_1_title"),
      desc: t("s02_promise_1_desc"),
    },
    {
      id: "no-otp",
      icon: KeyRound,
      title: t("s02_promise_2_title"),
      desc: t("s02_promise_2_desc"),
    },
    {
      id: "delete-anytime",
      icon: Trash2,
      title: t("s02_promise_3_title"),
      desc: t("s02_promise_3_desc"),
    },
  ];

  const handleAgree = () => {
    acceptConsent();
    router.push("/");
  };

  const handleGuest = () => {
    enterGuestMode();
    router.push("/");
  };

  return (
    <AppShell
      title={t("s02_title")}
      showBack={true}
      backHref="/welcome"
      showHelp={true}
      showBottomNav={false}
    >
      <ScreenStates status="ready">
        <div className="flex flex-col gap-5">
          <p className="text-[1.375rem] leading-[2rem] font-medium text-ink safe-wrap">
            {t("s02_subtitle")}
          </p>

          <ul className="flex flex-col gap-3">
            {promises.map((item) => {
              const Icon = item.icon;
              return (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 rounded-card border-2 border-border bg-surface p-4 shadow-card sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-tile border border-primary/25 bg-success-bg text-success">
                      <Icon className="h-7 w-7" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="font-heading text-[1.375rem] leading-[2.1875rem] font-semibold text-ink safe-wrap">
                        {item.title}
                      </h2>
                      <p className="mt-1 text-[1.125rem] leading-[1.875rem] text-ink-muted safe-wrap">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 self-end sm:self-center">
                    <SpeakButton size="sm" label={item.title} />
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-col gap-3 pt-2">
            <BigButton
              variant="primary"
              icon={CheckCircle2}
              onClick={handleAgree}
            >
              {t("s02_agree_btn")}
            </BigButton>

            <BigButton
              variant="secondary"
              icon={UserCheck}
              onClick={handleGuest}
            >
              {t("s02_guest_btn")}
            </BigButton>

            <button
              type="button"
              onClick={() => setPolicyOpen(true)}
              className="inline-flex min-h-[3.5rem] items-center justify-center gap-2 rounded-button px-4 py-2 text-[1.25rem] font-semibold text-primary-dark underline"
            >
              <FileText className="h-6 w-6 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span>{t("s02_full_policy_link")}</span>
            </button>
          </div>
        </div>
      </ScreenStates>

      <Dialog
        open={policyOpen}
        onClose={() => setPolicyOpen(false)}
        title={t("s02_policy_title")}
        description={t("s02_policy_body")}
        footer={
          <div className="flex w-full flex-wrap items-center justify-between gap-3">
            <SpeakButton label={t("s02_policy_title")} />
            <div className="flex-1 sm:max-w-[220px]">
              <BigButton variant="secondary" onClick={() => setPolicyOpen(false)}>
                {t("btn_close")}
              </BigButton>
            </div>
          </div>
        }
      />
    </AppShell>
  );
}
