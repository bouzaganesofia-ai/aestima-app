import Link from "next/link";

export function OwnerNav({ active, labels, followUp }: { active: "contenus" | "connexions"; labels: { content: string; connections: string }; followUp?: { href: string; label: string } }) {
  const item = (href: string, key: string, label: string, icon: React.ReactNode) => (
    <Link href={href} className={`tab${active === key ? " on" : ""}`} aria-current={active === key ? "page" : undefined}>
      {icon}
      {label}
    </Link>
  );
  const svg = (d: React.ReactNode) => (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{d}</svg>
  );
  return (
    <nav className="tabs" aria-label="Navigation">
      {item("/app", "contenus", labels.content, svg(<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>))}
      {item("/app/connexions", "connexions", labels.connections, svg(<><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></>))}
      {followUp ? item(followUp.href, "suivi", followUp.label, svg(<><path d="M9 6h11M9 12h11M9 18h11" /><path d="M4 6h.01M4 12h.01M4 18h.01" /></>)) : null}
    </nav>
  );
}
