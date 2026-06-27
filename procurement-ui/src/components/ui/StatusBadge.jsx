import { getStatusLabel } from "../../utils/orderStatus";

const STATUS_STYLES = {
  RASCUNHO: "bg-slate-100 text-slate-600",
  SUBMETIDA: "bg-amber-100 text-amber-800",
  AGUARDANDO_COTACOES: "bg-amber-100 text-amber-800",
  APROVADA_PROCUREMENT: "bg-emerald-100 text-emerald-800",
  APROVADA_ADMIN: "bg-emerald-100 text-emerald-800",
  APROVADA_CONTABILIDADE: "bg-emerald-100 text-emerald-800",
  ENVIADA: "bg-blue-100 text-blue-800",
  PARCIALMENTE_RECEBIDA: "bg-violet-100 text-violet-800",
  RECEBIDA: "bg-teal-100 text-teal-800",
  PAGO: "bg-teal-100 text-teal-800",
  FECHADA: "bg-teal-100 text-teal-800",
  CANCELADA: "bg-red-100 text-red-800",
  REJEITADA: "bg-red-100 text-red-800",
};

export default function StatusBadge({ status, extra }) {
  const style = STATUS_STYLES[status] || "bg-slate-100 text-slate-600";
  const label = getStatusLabel(status);

  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${style}`}>
      {label}
      {extra && <span className="opacity-75">({extra})</span>}
    </span>
  );
}
