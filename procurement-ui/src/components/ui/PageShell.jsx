import Alert from "./Alert";

export default function PageShell({ title, subtitle, alert, alertType, children, footer, wide = false }) {
  const maxWidth = wide ? "max-w-6xl" : "max-w-4xl";

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <header className="shrink-0 border-b border-slate-200 bg-white px-6 py-5">
        <h1 className="text-xl font-semibold text-slate-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
        {alert && <Alert type={alertType}>{alert}</Alert>}
      </header>

      <div className="flex-1 overflow-y-auto p-6">
        <div className={`mx-auto space-y-6 ${maxWidth}`}>{children}</div>
      </div>

      {footer && (
        <footer className="shrink-0 border-t border-slate-200 bg-white px-6 py-4">
          <div className={`mx-auto ${maxWidth}`}>{footer}</div>
        </footer>
      )}
    </div>
  );
}
