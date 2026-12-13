import Link from "next/link";

export function OwnerNav({ active }: { active: "contenus" | "connexions" }) {
  const item = (href: string, key: string, label: string) => (
    <Link href={href} className={`tab${active === key ? " on" : ""}`} aria-current={active === key ? "page" : undefined}>
      {label}
    </Link>
  );
  return (
    <nav className="tabs" aria-label="Sections">
      {item("/app", "contenus", "Contenus")}
      {item("/app/connexions", "connexions", "Connexions")}
    </nav>
  );
}
