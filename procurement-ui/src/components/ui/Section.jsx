export default function Section({ title, children, className = "" }) {
  return (
    <section className={`space-y-4 border-t border-slate-200 pt-6 ${className}`}>
      {title && <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">{title}</h2>}
      <div className="space-y-4">{children}</div>
    </section>
  );
}
