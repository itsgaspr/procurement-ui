import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiUrl } from "../config/api";
import ApprovalPanel from "../components/order/ApprovalPanel";
import OrderTimeline from "../components/order/OrderTimeline";
import QuotationProgress, { OrderActions } from "../components/order/QuotationProgress";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import PageShell from "../components/ui/PageShell";
import StatusBadge from "../components/ui/StatusBadge";
import { useRole } from "../hooks/useRole";
import useMessage from "../hooks/useMessage";
import { can } from "../utils/permissions";
import { formatarData, formatarMoeda } from "../utils/format";

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role } = useRole();
  const { mensagem, tipoMensagem, mostrarMensagem } = useMessage();
  const [ordem, setOrdem] = useState(null);
  const [cotacoes, setCotacoes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let activo = true;

    async function carregarOrdem() {
      try {
        setLoading(true);
        const [resOrdem, resCot] = await Promise.all([
          fetch(apiUrl(`/procurement/orders/${id}`)),
          fetch(apiUrl(`/procurement/orders/${id}/quotations`)),
        ]);
        if (!activo) return;
        if (!resOrdem.ok) throw new Error("Ordem não encontrada");
        setOrdem(await resOrdem.json());
        setCotacoes(resCot.ok ? await resCot.json() : []);
      } catch {
        if (activo) mostrarMensagem("Erro ao carregar ordem.", "erro");
      } finally {
        if (activo) setLoading(false);
      }
    }

    carregarOrdem();
    return () => { activo = false; };
  }, [id, mostrarMensagem]);

  async function cancelarOrdem() {
    if (!window.confirm("Cancelar esta ordem?")) return;
    try {
      const res = await fetch(apiUrl(`/procurement/orders/${id}`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELADA" }),
      });
      if (!res.ok) throw new Error();
      const ordemAtualizada = await res.json();
      mostrarMensagem("Ordem cancelada.", "sucesso");
      setOrdem((prev) => ({ ...prev, status: ordemAtualizada.status }));
    } catch {
      mostrarMensagem("Erro ao cancelar.", "erro");
    }
  }

  if (loading) return <PageShell title="A carregar..." />;
  if (!ordem) return <PageShell title="Ordem não encontrada" alert={mensagem} alertType="erro" />;

  const cotExtra = ordem.status === "AGUARDANDO_COTACOES" ? `${cotacoes.length}/3` : undefined;

  return (
    <PageShell
      title={ordem.numero || `PO #${id}`}
      subtitle={`Departamento ${ordem.departamento_id} · Entrega ${formatarData(ordem.data_entrega_esperada)}`}
      alert={mensagem}
      alertType={tipoMensagem}
      wide
    >
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={ordem.status} extra={cotExtra} />
        <span className="text-sm text-slate-500">Total: {formatarMoeda(ordem.valor_total)}</span>
      </div>

      <OrderTimeline status={ordem.status} />

      {ordem.status === "AGUARDANDO_COTACOES" && (
        <QuotationProgress count={cotacoes.length} />
      )}

      <OrderActions orderId={id} status={ordem.status} quotationCount={cotacoes.length} />

      <Card title="Itens">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-slate-500">
                <th className="pb-2 font-medium">Descrição</th>
                <th className="pb-2 font-medium">Qtd</th>
                <th className="pb-2 font-medium">Preço unit.</th>
                <th className="pb-2 font-medium">IVA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {(ordem.items || []).map((item) => (
                <tr key={item.id}>
                  <td className="py-2">{item.descricao}</td>
                  <td className="py-2">{item.quantidade}</td>
                  <td className="py-2">{formatarMoeda(item.preco_unitario)}</td>
                  <td className="py-2">{item.iva_aplicado ? "Sim" : "Não"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {ordem.observacoes && (
          <p className="mt-3 text-sm text-slate-600"><strong>Obs:</strong> {ordem.observacoes}</p>
        )}
      </Card>

      <ApprovalPanel orderId={id} status={ordem.status} onUpdated={(o) => setOrdem((prev) => ({ ...prev, ...o }))} />

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={() => navigate("/procurement/orders")}>← Voltar à lista</Button>
        {ordem.status === "RASCUNHO" && can(role, "editOrder") && (
          <Link to={`/procurement/orders/${id}/edit`}>
            <Button variant="secondary">Editar rascunho</Button>
          </Link>
        )}
        {can(role, "cancelOrder") && ["RASCUNHO", "AGUARDANDO_COTACOES"].includes(ordem.status) && (
          <Button variant="danger" onClick={cancelarOrdem}>Cancelar ordem</Button>
        )}
      </div>
    </PageShell>
  );
}
