import { Link } from "react-router-dom";
import Button from "../ui/Button";

export default function QuotationProgress({ count, required = 3 }) {
  const completo = count >= required;
  const cor = completo ? "bg-emerald-500" : count > 0 ? "bg-amber-500" : "bg-slate-300";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-slate-800">Cotações recebidas</p>
          <p className="text-xs text-slate-500">São necessárias {required} cotações antes de aprovar</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-bold text-white ${cor}`}>
          {count}/{required}
        </span>
      </div>
      <div className="mt-3 flex gap-2">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className={`h-2 flex-1 rounded-full ${n <= count ? cor : "bg-slate-200"}`}
          />
        ))}
      </div>
      {!completo && (
        <p className="mt-2 text-xs text-amber-700">
          Faltam {required - count} cotação(ões) para poder comparar e aprovar.
        </p>
      )}
    </div>
  );
}

export function OrderActions({ orderId, status, quotationCount = 0 }) {
  const temTres = quotationCount >= 3;

  return (
    <div className="flex flex-wrap gap-2">
      <Link to={`/procurement/orders/${orderId}/quotations`}>
        <Button variant="secondary">Ver cotações</Button>
      </Link>
      {status === "AGUARDANDO_COTACOES" && (
        <Link to={`/procurement/orders/${orderId}/quotations/new`}>
          <Button>+ Cotação</Button>
        </Link>
      )}
      {temTres && status === "AGUARDANDO_COTACOES" && (
        <Link to={`/procurement/orders/${orderId}/quotations/select`}>
          <Button variant="secondary">Comparar</Button>
        </Link>
      )}
    </div>
  );
}
