import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Inter, Inter_Tight, Playfair_Display } from "next/font/google";
import { getI18n } from "@/lib/i18n";
import { demoMode } from "@/lib/supabase/server";
import "./globals.css";

const sans = Inter({ variable: "--font-sans", subsets: ["latin"] });
const head = Inter_Tight({ variable: "--font-head", subsets: ["latin"] });
const serif = Playfair_Display({ variable: "--font-serif", subsets: ["latin"], style: ["normal", "italic"] });

export const metadata: Metadata = {
  title: "Aestima",
  description: "Votre espace Aestima : contenus, connexions et résultats.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon.svg" },
  appleWebApp: { capable: true, title: "Aestima", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#ffffff", width: "device-width", initialScale: 1, viewportFit: "cover" };

// Reads the language cookie at request time: sets <html lang> and shows the demo banner
async function LangAndBanner() {
  const { lang, t } = await getI18n();
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: `document.documentElement.lang=${JSON.stringify(lang)}` }} />
      {demoMode ? <div className="demo-banner">{t.demoBanner}</div> : null}
    </>
  );
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${sans.variable} ${head.variable} ${serif.variable}`}>
      <body>
        <Suspense fallback={null}><LangAndBanner /></Suspense>
        {children}
      </body>
    </html>
  );
}
