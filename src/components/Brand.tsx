export function Brand({ sub }: { sub?: string }) {
  return (
    <div className="brand">
      <span className="dot" aria-hidden />
      <span className="brand-txt">
        <span>aestima</span>
        {sub ? <span className="brand-sub">{sub}</span> : null}
      </span>
    </div>
  );
}
