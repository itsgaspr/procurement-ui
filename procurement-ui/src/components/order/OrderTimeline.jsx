import { APPROVAL_FLOW, getStatusLabel } from "../../utils/orderStatus";

export default function OrderTimeline({ status }) {
  const idx = APPROVAL_FLOW.indexOf(status);
  const isRejected = status === "CANCELADA" || status === "REJEITADA";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="mb-3 text-sm font-semibold text-slate-800">Fluxo da ordem</p>
      {isRejected ? (
        <p className="text-sm text-red-600">Estado final: {getStatusLabel(status)}</p>
      ) : (
        <ol className="flex flex-wrap gap-2">
          {APPROVAL_FLOW.map((step, i) => {
            const done = idx >= i && idx !== -1;
            const current = step === status;
            return (
              <li
                key={step}
                className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  current
                    ? "bg-brand-600 text-white"
                    : done
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-100 text-slate-400"
                }`}
              >
                {getStatusLabel(step)}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
