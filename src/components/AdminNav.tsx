import Link from "next/link";
import { taskText } from "@/lib/task-text";
import type { Lang } from "@/lib/types";

export function AdminNav({ active, lang }: { active: "today" | "clients"; lang: Lang }) {
  const x = taskText[lang];
  return (
    <nav className="tabs" aria-label={x.nav}>
      {([["today", "/admin", x.navToday], ["clients", "/admin/clients", x.navClients]] as const).map(([key, href, label]) => (
        <Link key={key} href={href} className={`tab${active === key ? " on" : ""}`} aria-current={active === key ? "page" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}
