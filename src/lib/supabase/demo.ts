import "server-only";
import { addDays, parisDate, parisToday } from "../dates";
import { DEMO_CONTENT } from "./demo-content";

// Sample data used when DEMO_MODE=1 and no Supabase project is set.
// Lets anyone open the app and click around without a database.

type Row = Record<string, unknown>;
const B1 = "demo-0001-lumiere";
const month = new Date().toISOString().slice(0, 7);
const d = (day: number) => `${month}-${String(day).padStart(2, "0")}`;

const T0 = parisToday();
// code or title, status, due (days from today), extra fields
const task = (i: number, b: string | null, what: { code: string } | { title: string }, status: string, due: number | null, extra: Row = {}): Row => ({
  id: `demo-t${i}`, business_id: b, code: null, title: null, client_note: null, owner: "aestima", status,
  due_on: due === null ? null : addDays(T0, due), original_due_on: null, delay_reason: null, hours: 1,
  needs_approval: false, visible: true, requested_by_client: false, approved_by_client: false,
  spent_min: 0, timer_started_at: null,
  done_at: status === "done" && due !== null ? `${addDays(T0, due)}T10:00:00Z` : null, updated_at: "demo", ...what, ...extra,
});
const TASKS: Row[] = [
  task(1, B1, { code: "content" }, "review", 2, { hours: 2.5, needs_approval: true }),
  task(2, B1, { code: "gbp" }, "doing", 1, { hours: 3, spent_min: 40 }),
  task(3, B1, { code: "shoot" }, "todo", 6, { hours: 3, original_due_on: addDays(T0, 2), delay_reason: "photos" }),
  task(4, B1, { code: "report" }, "todo", 9, { hours: 0.75 }),
  task(5, B1, { title: "Affiche pour la vitrine" }, "todo", null, { requested_by_client: true }),
  task(6, B1, { code: "c_photos" }, "todo", 3, { owner: "client", hours: 0 }),
  task(15, B1, { code: "c_form" }, "todo", 2, { owner: "client", hours: 0 }),
  task(7, B1, { code: "c_access" }, "done", -20, { owner: "client", hours: 0 }),
  task(8, B1, { code: "onboard" }, "done", -21, { hours: 2, spent_min: 95 }),
  task(9, B1, { code: "style" }, "done", -18, { spent_min: 50, approved_by_client: true }),
  task(10, B1, { code: "story" }, "done", -5, { hours: 0.5, spent_min: 22 }),
  task(11, "demo-0002-barber", { code: "story" }, "todo", -1, { hours: 0.5 }),
  task(12, "demo-0003-nails", { code: "reviews" }, "todo", 0, { hours: 0.25 }),
  task(13, "demo-0004-studio", { code: "bot" }, "waiting", 4, { hours: 3 }),
  task(14, null, { title: "Contenu @aestima.agency de la semaine" }, "todo", 3, { hours: 1.5 }),
];

const DEMO_PHOTOS = DEMO_CONTENT.map(([, , file]) => file).filter((f) => f.endsWith(".jpg")).slice(0, 6);

const DB: Record<string, Row[]> = {
  tasks: TASKS,
  client_links: [B1, "demo-0002-barber", "demo-0003-nails", "demo-0004-studio"].map((id) => ({ business_id: id, token: id, active: true, last_opened_at: null })),
  businesses: [
    { id: B1, name: "sofiabk", type: "beauty", plan: "founding", city: "Lyon", instagram: "@sofiabk", booking_url: "https://www.planity.com/", created_at: "2026-12-01" },
    { id: "demo-0002-barber", name: "Atelier Barbe & Co", type: "barber", plan: "founding", city: "Nantes", instagram: "@barbe.co", booking_url: null, created_at: "2026-12-03" },
    { id: "demo-0003-nails", name: "Nails by Inès", type: "beauty", plan: "essentiel", city: "Lille", instagram: "@nailsbyines", booking_url: null, created_at: "2026-12-05" },
    { id: "demo-0004-studio", name: "Studio Équilibre", type: "studio", plan: "full", city: "Bordeaux", instagram: "@studio.equilibre", booking_url: null, created_at: "2026-12-08" },
  ],
  content_items: [
    // One post a day around today: published, then scheduled, then 4 to approve
    ...DEMO_CONTENT.map(([kind, title, file, caption], i) => ({
      id: `demo-c${i}`, business_id: B1, publish_on: addDays(T0, i - 13), publish_at: kind === "story" ? "12:30:00" : kind === "reel" ? "18:00:00" : "19:00:00",
      kind, title, caption: caption || null, media_url: `/espace/content/fr/${file}`,
      status: i < 13 ? "published" : i < 18 ? "approved" : i < 22 ? "pending" : "draft", owner_feedback: null,
    })),
    ...["demo-0002-barber", "demo-0003-nails", "demo-0004-studio"].flatMap((b, j) =>
      [14, 16, 18, 20, 23].map((day, k) => ({ id: `demo-x${j}${k}`, business_id: b, publish_on: d(day), publish_at: "18:00:00", kind: "post", title: "Post", caption: null, media_url: null, status: k < j + 1 ? "pending" : k === 4 && j === 0 ? "changes" : "approved", owner_feedback: null })),
    ),
  ],
  connections: [
    { business_id: B1, provider: "instagram", account_name: "@sofiabk", status: "connected", last_sync_at: new Date().toISOString() },
    { business_id: B1, provider: "planity", account_name: null, status: "connected", last_sync_at: new Date().toISOString() },
  ],
  payments: [
    { business_id: B1, amount_eur: 267, method: "cash", paid_on: d(1), covers_until: "2027-03-01" },
    { business_id: "demo-0002-barber", amount_eur: 267, method: "cash", paid_on: d(3), covers_until: "2027-03-03" },
    { business_id: "demo-0003-nails", amount_eur: 129, method: "transfer", paid_on: "2026-11-05", covers_until: "2026-12-05" },
  ],
};

class Query {
  private rows: Row[];
  private n?: number;
  private keys: [string, boolean][] = [];
  constructor(table: string) { this.rows = [...(DB[table] ?? [])]; }
  select() { return this; }
  eq(k: string, v: unknown) { this.rows = this.rows.filter((r) => r[k] === v); return this; }
  neq(k: string, v: unknown) { this.rows = this.rows.filter((r) => r[k] !== v); return this; }
  gte(k: string, v: string) { this.rows = this.rows.filter((r) => String(r[k]) >= v); return this; }
  lt(k: string, v: string) { this.rows = this.rows.filter((r) => String(r[k]) < v); return this; }
  order(k: string, o?: { ascending?: boolean }) {
    this.keys.push([k, o?.ascending ?? true]);
    const keys = this.keys;
    this.rows.sort((a, b) => {
      for (const [key, asc] of keys) {
        const x = String(a[key] ?? "~"), y = String(b[key] ?? "~"); // empty values last
        if (x !== y) return (x < y ? -1 : 1) * (asc ? 1 : -1);
      }
      return 0;
    });
    return this;
  }
  limit(n: number) { this.n = n; return this; }
  async single() { return { data: this.rows[0] ?? null, error: null }; }
  async maybeSingle() { return this.single(); }
  // Writes are ignored in demo mode
  insert() { return Promise.resolve({ data: null, error: null }); }
  upsert() { return Promise.resolve({ data: null, error: null }); }
  update() { this.rows = []; return this; }
  delete() { this.rows = []; return this; }
  then<T>(ok: (v: { data: Row[]; error: null }) => T) {
    return Promise.resolve({ data: this.n ? this.rows.slice(0, this.n) : this.rows, error: null }).then(ok);
  }
}

// Same shape as the space_get database function
function demoSpace(token: string) {
  const biz = DB.businesses.find((b) => b.id === token);
  if (!biz) return null;
  return {
    channel: token,
    business: { name: biz.name, type: biz.type },
    tasks: DB.tasks.filter((k) => k.business_id === token && k.visible).map((k) => ({ ...k, done_on: k.done_at ? parisDate(String(k.done_at)) : null })),
    content: DB.content_items.filter((c) => c.business_id === token && c.status !== "draft"),
  };
}

export function demoClient(role: "owner" | "admin") {
  const user = { id: role === "admin" ? "demo-admin" : "demo-owner", email: `${role}@demo.aestima` };
  return {
    auth: {
      getUser: async () => ({ data: { user }, error: null }),
      signInWithPassword: async () => ({ error: null }),
      signOut: async () => ({ error: null }),
    },
    from: (t: string) => {
      if (t === "profiles") {
        const q = new Query("businesses");
        q.single = async () => ({ data: { full_name: role === "admin" ? "Sofia" : "Camille", is_admin: role === "admin" }, error: null });
        return q;
      }
      if (t === "businesses" && role === "owner") return new Query("businesses").eq("id", B1);
      return new Query(t);
    },
    storage: {
      from: () => ({
        list: async (folder: string) => ({ data: folder === B1 ? DEMO_PHOTOS.map((name) => ({ name })) : [], error: null }),
        createSignedUrls: async (paths: string[]) => ({ data: paths.map((path) => ({ path, signedUrl: `/espace/content/fr/${path.split("/").pop()}` })), error: null }),
      }),
    },
    rpc: async (fn: string, args?: Row) => ({
      data: fn === "space_get" ? demoSpace(String(args?.p_business ?? B1))
        : fn === "client_access" ? (args?.p_business === B1 ? [{ user_id: "demo-owner", email: "camille@exemple.fr", last_sign_in_at: `${addDays(T0, -1)}T09:00:00Z` }] : [])
        : fn === "space_form_get" ? { business_id: String(args?.p_business ?? B1), answers: {}, sent: false }
        : fn === "create_invite" ? "exemple"
        : fn === "invite_info" ? { email: "camille@exemple.fr", salon: "sofiabk" }
        : null,
      error: null,
    }),
  };
}
