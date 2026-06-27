import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { apiUrl } from "../config/api";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import PageShell from "../components/ui/PageShell";
import useMessage from "../hooks/useMessage";
import { formatarData } from "../utils/format";

export default function WarehouseItemDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { mensagem, tipoMensagem, mostrarMensagem } = useMessage();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function carregar() {
      try {
        setLoading(true);
        const res = await fetch(apiUrl(`/warehouse/items/${id}`));
        if (!res.ok) throw new Error();
        setItem(await res.json());
      } catch {
        mostrarMensagem("Artigo não encontrado.", "erro");
      } finally {
        setLoading(false);
      }
    }
    carregar();
  }, [id, mostrarMensagem]);

  if (loading) return <PageShell title="A carregar..." />;
  if (!item) return <PageShell title="Artigo não encontrado" alert={mensagem} alertType="erro" />;

  return (
    <PageShell
      title={item.nome}
      subtitle={`Código: ${item.codigo}`}
      alert={mensagem}
      alertType={tipoMensagem}
      wide
      footer={<Button variant="secondary" onClick={() => navigate("/warehouse")}>← Voltar ao armazém</Button>}
    >
      <Card title="Stock actual">
        <dl className="grid gap-3 sm:grid-cols-2 text-sm">
          <div><dt className="text-slate-500">Quantidade</dt><dd className="text-lg font-semibold">{item.quantidade_atual}</dd></div>
          <div><dt className="text-slate-500">Mínimo / Máximo</dt><dd>{item.quantidade_minima ?? "—"} / {item.quantidade_maxima ?? "—"}</dd></div>
          <div><dt className="text-slate-500">Categoria</dt><dd>{item.categoria || "—"}</dd></div>
          <div><dt className="text-slate-500">Localização</dt><dd>{item.localizacao_armazem || "—"}</dd></div>
        </dl>
        {item.descricao && <p className="mt-3 text-sm text-slate-600">{item.descricao}</p>}
      </Card>

      {item.alerts?.length > 0 && (
        <Card title="Alertas">
          <ul className="space-y-2">
            {item.alerts.map((a) => (
              <li key={a.id} className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{a.tipo_alerta?.replace(/_/g, " ")}</li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Histórico de transacções">
        {!item.transactions?.length ? (
          <p className="text-sm text-slate-500 italic">Sem transacções.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-slate-500">
                  <th className="pb-2">Data</th>
                  <th className="pb-2">Tipo</th>
                  <th className="pb-2">Qtd</th>
                  <th className="pb-2">Referência</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {item.transactions.map((tx) => (
                  <tr key={tx.id}>
                    <td className="py-2">{formatarData(tx.data_movimento)}</td>
                    <td className={`py-2 font-medium ${tx.tipo_movimento === "ENTRADA" ? "text-emerald-600" : "text-red-600"}`}>{tx.tipo_movimento}</td>
                    <td className="py-2">{tx.quantidade}</td>
                    <td className="py-2 text-slate-500">{tx.referencia_documento || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </PageShell>
  );
}
