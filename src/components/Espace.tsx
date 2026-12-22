import type { Lang } from "@/lib/i18n";

// The final client app demo, with sample data. Source: the "Aestima, espace client (démo)" artifact.
// Served from /public/espace so its styles never clash with the rest of the app.
export function Espace({ lang }: { lang: Lang }) {
  return <iframe className="espace-frame" src={`/espace/index.html?lang=${lang}`} title="Aestima" allow="autoplay" />;
}
