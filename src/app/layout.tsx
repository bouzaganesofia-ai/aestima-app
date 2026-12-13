import type { Metadata, Viewport } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const sans = Inter({ variable: "--font-sans", subsets: ["latin"] });
const serif = Playfair_Display({ variable: "--font-serif", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Aestima",
  description: "Votre espace Aestima : contenus, demandes, avis et résultats.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "Aestima", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#fafaf9" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className={`${sans.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
