import { useState } from "react";
import { apiUrl } from "../../config/api";
import { useRole } from "../../hooks/useRole";
import useMessage from "../../hooks/useMessage";
import { can } from "../../utils/permissions";
import Button from "../ui/Button";
import Card from "../ui/Card";
import { textareaClass } from "../ui/inputStyles";

function loadHistory(orderId) {
  try {
    return JSON.parse(localStorage.getItem(`approval-history-${orderId}`) || "[]");
  } catch {
    return [];
  }
}

function saveHistoryEntry(orderId, entry) {
  const history = loadHistory(orderId);
  history.unshift({ ...entry, data: new Date().toISOString() });
  localStorage.setItem(`approval-history-${orderId}`, JSON.stringify(history.slice(0, 20)));
}

export default function ApprovalPanel({ orderId, status, onUpdated }) {
  const { role } = useRole();
  const { mensagem, tipoMensagem, mostrarMensagem } = useMessage();
  const [comentario, setComentario] = useState("");
  const [loading, setLoading] = useState(false);
  const [history] = useState(() => loadHistory(orderId));

  async function executar(endpoint, label) {
    try {
      setLoading(true);
      const res = await fetch(apiUrl(`/procurement/orders/${orderId}/${endpoint}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ comentario: comentario.trim() || undefined }),
      });
      if (!res.ok) throw new Error("Falha na operação");
      const ordem = await res.json();
      saveHistoryEntry(orderId, { acao: label, comentario: comentario.trim(), role });
      mostrarMensagem(`${label} com sucesso.`, "sucesso");
      setComentario("");
      onUpdated?.(ordem);
    } catch {
      mostrarMensagem("Erro ao processar aprovação.", "erro");
    } finally {
      setLoading(false);
    }
  }

  const podeAdmin = can(role, "approveAdmin") && status === "APROVADA_PROCUREMENT";
  const podeConta = can(role, "approveAccounting") && status === "APROVADA_ADMIN";
  const podeRejeitar = can(role, "rejectOrder") && !["FECHADA", "CANCELADA", "REJEITADA", "RASCUNHO"].includes(status);

  const temAccao = podeAdmin || podeConta || podeRejeitar;

  if (!temAccao && history.length === 0) return null;

  return (
    <Card title="Aprovações">
      {mensagem && (
        <p className={`mb-3 text-sm ${tipoMensagem === "erro" ? "text-red-600" : "text-emerald-600"}`}>
          {mensagem}
        </p>
      )}

      {temAccao && (
        <div className="space-y-3">
          <textarea
            className={textareaClass}
            rows={2}
            placeholder="Comentário opcional..."
            value={comentario}
            onChange={(e) => setComentario(e.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            {podeAdmin && (
              <Button disabled={loading} onClick={() => executar("approve/admin", "Aprovado por Admin")}>
                Aprovar (Admin)
              </Button>
            )}
            {podeConta && (
              <Button disabled={loading} onClick={() => executar("approve/accounting", "Aprovado por Contabilidade")}>
                Aprovar (Contabilidade)
              </Button>
            )}
            {podeRejeitar && (
              <Button variant="danger" disabled={loading} onClick={() => executar("reject", "Rejeitado")}>
                Rejeitar
              </Button>
            )}
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div className="mt-4 border-t border-slate-100 pt-4">
          <p className="mb-2 text-xs font-semibold uppercase text-slate-500">Histórico local</p>
          <ul className="space-y-2">
            {history.map((h, i) => (
              <li key={i} className="rounded-lg bg-slate-50 px-3 py-2 text-sm">
                <span className="font-medium">{h.acao}</span>
                {h.comentario && <span className="text-slate-600"> — {h.comentario}</span>}
                <span className="mt-0.5 block text-xs text-slate-400">
                  {new Date(h.data).toLocaleString("pt-MZ")} · {h.role}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
