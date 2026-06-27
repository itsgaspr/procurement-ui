export default function FormField({ label, children, className = "" }) {
  return (
    <div className={`flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-4 ${className}`}>
      <label className="shrink-0 text-sm font-medium text-slate-600 sm:w-36">{label}</label>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
