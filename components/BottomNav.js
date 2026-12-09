"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Mic, Gift, Phone } from "lucide-react";
import { useTranslation } from "@/lib/i18n";

/**
 * BottomNav
 * Doc 01 §4.2 & §11:
 * 4 items: Home, Ask, Schemes, Help.
 * >=72px tall fixed bottom bar on mobile; converts to a calm left rail on >=768px (md).
 */
export default function BottomNav() {
  const pathname = usePathname();
  const { t } = useTranslation();

  const items = [
    { href: "/", label: t("nav_home"), icon: Home },
    { href: "/ask", label: t("nav_ask"), icon: Mic },
    { href: "/schemes", label: t("nav_schemes"), icon: Gift },
    { href: "/help", label: t("nav_help"), icon: Phone },
  ];

  return (
    <nav
      aria-label={t("nav_main_aria")}
      className="no-print fixed bottom-0 left-0 right-0 z-40 border-t-2 border-border bg-surface shadow-card md:top-0 md:right-auto md:w-56 md:border-r-2 md:border-t-0"
    >
      <div className="hidden border-b-2 border-border px-4 py-4 md:block">
        <p className="font-heading text-[1.625rem] font-bold text-primary-dark safe-wrap">
          {t("app_name")}
        </p>
      </div>

      <ul className="grid min-h-[4.5rem] grid-cols-4 gap-1 px-1.5 py-1.5 md:flex md:flex-col md:gap-2 md:p-3">
        {items.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;

          return (
            <li key={item.href} className="min-w-0">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`sahayak-pressable flex min-h-[4rem] w-full flex-col items-center justify-center gap-1 rounded-tile px-1 py-1.5 text-center transition-colors md:min-h-[3.5rem] md:flex-row md:justify-start md:gap-3 md:px-3 ${
                  active
                    ? "border-2 border-primary border-t-4 bg-primary-light font-bold text-primary-dark shadow-card md:border-t-2 md:border-l-4"
                    : "border-2 border-transparent font-medium text-ink hover:bg-canvas"
                }`}
              >
                <Icon className="h-6 w-6 shrink-0" strokeWidth={2.5} aria-hidden="true" />
                <span className="text-[1rem] leading-tight safe-wrap md:text-[1.125rem]">
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
