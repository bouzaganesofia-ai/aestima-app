import { addDays } from "./dates";
import type { Lang, NewTask, Plan, TaskOwner } from "./types";

// Every recurring job, with the name Aestima sees and the name the client sees.
// every: once per client, each month, or every 3 months. week: preferred week of the month (0 to 3).
// from: first month after signing. next: hours once the first one is done (style and templates are reused).
type Entry = {
  every: "once" | "month" | "quarter";
  packs: Plan[];
  hours: number;
  next?: number;
  week: number;
  from?: number;
  approval?: boolean;
  owner?: TaskOwner;
  name: Record<Lang, string>;
  client?: Record<Lang, string>;
};

const ALL: Plan[] = ["starter", "essentiel", "full", "founding"];
const MID: Plan[] = ["essentiel", "full", "founding"];
const TOP: Plan[] = ["full", "founding"]; // the founding offer is the Full pack at a lower price

export const CATALOG: Record<string, Entry> = {
  onboard: { every: "once", packs: ALL, hours: 2, week: 0, name: { fr: "Onboarding : lettre d’engagement, questionnaire, accès", en: "Onboarding: engagement letter, questionnaire, access" }, client: { fr: "Mise en place de votre espace", en: "Setting up your space" } },
  style: { every: "once", packs: MID, hours: 1, week: 0, approval: true, name: { fr: "Choisir le style de contenu", en: "Choose the content style" }, client: { fr: "Style de vos contenus", en: "Your content style" } },
  shoot: { every: "quarter", packs: TOP, hours: 3, week: 1, name: { fr: "Shooting au salon (sert 3 mois)", en: "Salon photo shoot (serves 3 months)" }, client: { fr: "Shooting photo", en: "Photo shoot" } },
  content: { every: "month", packs: MID, hours: 5, next: 2.5, week: 1, approval: true, name: { fr: "Plan de contenu du mois", en: "Monthly content plan" } },
  gbp: { every: "once", packs: MID, hours: 3, week: 2, name: { fr: "Remettre à niveau la fiche Google", en: "Bring the Google profile up to standard" }, client: { fr: "Votre fiche Google", en: "Your Google profile" } },
  bot: { every: "once", packs: ALL, hours: 3, week: 1, from: 1, name: { fr: "Installer les réponses Instagram", en: "Set up Instagram replies" }, client: { fr: "Vos réponses Instagram", en: "Your Instagram replies" } },
  qr: { every: "once", packs: MID, hours: 1, week: 2, from: 1, name: { fr: "Installer les demandes d’avis (lien + QR code)", en: "Set up review requests (link + QR code)" }, client: { fr: "Demandes d’avis avec QR code", en: "Review requests with a QR code" } },
  loyalty: { every: "once", packs: MID, hours: 2, week: 3, from: 1, name: { fr: "Créer la carte de fidélité", en: "Create the loyalty card" }, client: { fr: "Votre carte de fidélité", en: "Your loyalty card" } },
  story: { every: "month", packs: ALL, hours: 0.5, week: 0, name: { fr: "4 stories « créneau libre »", en: "4 “free slot” stories" } },
  convos: { every: "month", packs: ALL, hours: 0.5, week: 2, from: 1, name: { fr: "Relire les messages Instagram transmis", en: "Review forwarded Instagram messages" }, client: { fr: "Suivi de vos messages Instagram", en: "Follow-up of your Instagram messages" } },
  reviews: { every: "month", packs: MID, hours: 0.25, week: 3, name: { fr: "Répondre aux avis Google du mois", en: "Reply to the month’s Google reviews" }, client: { fr: "Réponses à vos avis Google", en: "Replies to your Google reviews" } },
  audit: { every: "quarter", packs: ALL, hours: 0.5, week: 0, from: 3, name: { fr: "Refaire l’audit des 10 points", en: "Redo the 10-point audit" }, client: { fr: "Audit de votre visibilité", en: "Your visibility audit" } },
  report: { every: "month", packs: ALL, hours: 0.75, week: 3, name: { fr: "Rapport du mois et message vocal", en: "Monthly report and voice message" }, client: { fr: "Rapport du mois", en: "Monthly report" } },
  // The client's own small actions
  c_form: { every: "once", packs: ALL, hours: 0, week: 0, owner: "client", name: { fr: "Remplir la fiche du salon", en: "Fill in the salon form" }, client: { fr: "Remplir votre fiche salon", en: "Fill in your salon form" } },
  c_access: { every: "once", packs: ALL, hours: 0, week: 0, owner: "client", name: { fr: "Donner l’accès Instagram et Google", en: "Give Instagram and Google access" } },
  c_photos: { every: "once", packs: MID, hours: 0, week: 0, owner: "client", name: { fr: "Envoyer 10 photos de vos réalisations", en: "Send 10 photos of your work" } },
  c_bio: { every: "once", packs: ALL, hours: 0, week: 1, owner: "client", name: { fr: "Mettre le lien de réservation dans la bio", en: "Put the booking link in your bio" } },
  c_reviews: { every: "once", packs: MID, hours: 0, week: 2, from: 1, owner: "client", name: { fr: "Demander un avis à 5 clientes", en: "Ask 5 clients for a review" } },
};

type Named = { code: string | null; title: string | null };
export const adminName = (t: Named, lang: Lang) => t.title ?? CATALOG[t.code ?? ""]?.name[lang] ?? t.code ?? "";
export const clientName = (t: Named, lang: Lang) => t.title ?? CATALOG[t.code ?? ""]?.client?.[lang] ?? adminName(t, lang);

const pad = (n: number) => String(n).padStart(2, "0");
const isSunday = (iso: string) => new Date(iso + "T12:00:00Z").getUTCDay() === 0;

// French public holidays with a fixed date (month-day)
const HOLIDAYS = new Set(["01-01", "05-01", "05-08", "07-14", "08-15", "11-01", "11-11", "12-25"]);

// The tasks a client still needs in the month of `today`. `have` lists the plan keys that already exist.
export function monthPlan(biz: { id: string; plan: Plan; started: string }, today: string, have: Set<string>): NewTask[] {
  const [y, m] = today.split("-").map(Number);
  const [sy, sm, sd] = biz.started.slice(0, 10).split("-").map(Number);
  const age = (y - sy) * 12 + m - sm;
  if (age < 0) return [];
  const lateStart = age === 0 && sd >= 15; // signed late in the month: monthly work starts next month
  const out: NewTask[] = [];
  let n = 0;
  for (const [code, e] of Object.entries(CATALOG)) {
    if (!e.packs.includes(biz.plan) || (e.from ?? 0) > age || (lateStart && e.every === "month")) continue;
    const key = e.every === "once" ? code : e.every === "month" ? `${code}|${y}-${pad(m)}` : `${code}|q${Math.floor(age / 3)}`;
    if (have.has(key)) continue;
    let due = `${y}-${pad(m)}-${pad(e.week * 7 + 2 + (n % 5))}`;
    if (due <= today) due = addDays(today, 1 + (n % 6));
    while (isSunday(due) || HOLIDAYS.has(due.slice(5))) due = addDays(due, 1);
    n++;
    const again = [...have].some((k) => k.startsWith(`${code}|`));
    out.push({ business_id: biz.id, code, plan_key: key, due_on: due, hours: again && e.next ? e.next : e.hours, needs_approval: Boolean(e.approval), owner: e.owner ?? "aestima" });
  }
  return out;
}
