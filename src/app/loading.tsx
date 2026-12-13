export default function Loading() {
  return (
    <main className="wrap" style={{ minHeight: "60dvh", display: "grid", placeItems: "center" }}>
      <span className="dot" style={{ width: 40, height: 40 }} aria-label="Chargement" />
    </main>
  );
}
