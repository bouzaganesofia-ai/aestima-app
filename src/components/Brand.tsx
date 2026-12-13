export function Brand({ sub }: { sub?: string }) {
  return (
    <div className="brand">
      <span className="dot" aria-hidden />
      <span>
        Aestima
        {sub ? <span className="muted" style={{ fontWeight: 400, letterSpacing: 0, textTransform: "none" }}> · {sub}</span> : null}
      </span>
    </div>
  );
}
