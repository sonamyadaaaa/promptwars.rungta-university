import "./globals.css";
import { LanguageProvider } from "@/lib/i18n";
import { SessionProvider } from "@/lib/state/session";
import PwaManager from "@/components/PwaManager";

export const metadata = {
  title: "सहायक AI — Sahayak AI",
  description:
    "Voice-first public-service assistant for elderly and low-literacy citizens.",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.png",
    shortcut: "/favicon.ico",
    apple: "/icons/icon-192.png",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#145DA0",
};

export default function RootLayout({ children }) {
  return (
    <html lang="hi">
      <body>
        <LanguageProvider>
          <SessionProvider>
            <PwaManager />
            {children}
          </SessionProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
