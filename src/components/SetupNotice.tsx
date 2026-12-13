export function SetupNotice() {
  return (
    <div className="wrap">
      <div className="card stack">
        <h2>Configuration requise</h2>
        <p className="muted">
          Ajoutez NEXT_PUBLIC_SUPABASE_URL et NEXT_PUBLIC_SUPABASE_ANON_KEY dans .env.local (ou dans Vercel),
          puis exécutez supabase/migrations/0001_init.sql. Voir le README.
        </p>
      </div>
    </div>
  );
}
