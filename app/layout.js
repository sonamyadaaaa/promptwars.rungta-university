import "@fontsource/eczar/devanagari-600.css";
import "@fontsource/eczar/devanagari-700.css";
import "@fontsource/eczar/latin-600.css";
import "@fontsource/eczar/latin-700.css";
import "@fontsource/noto-sans-devanagari/devanagari-400.css";
import "@fontsource/noto-sans-devanagari/devanagari-600.css";
import "@fontsource/noto-sans-devanagari/latin-400.css";
import "@fontsource/noto-sans-devanagari/latin-600.css";
import "./globals.css";
import { LanguageProvider } from "@/lib/i18n";
import { SessionProvider } from "@/lib/state/session";
import { ContrastProvider } from "@/lib/state/contrast";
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
  themeColor: "#185634",
};

export default function RootLayout({ children }) {
  return (
    <html lang="hi">
      <body>
        <ContrastProvider>
          <LanguageProvider>
            <SessionProvider>
              <PwaManager />
              {children}
            </SessionProvider>
          </LanguageProvider>
        </ContrastProvider>
      </body>
    </html>
  );
}
