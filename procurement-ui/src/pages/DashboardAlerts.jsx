import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiUrl } from "../config/api";
import PageShell from "../components/ui/PageShell";
import Section from "../components/ui/Section";
import useMessage from "../hooks/useMessage";
import { formatarData } from "../utils/format";

function obterStatusStock(item) {
  const qtd = Number(item.quantidade_atual) || 0;
  const min = Number(item.quantidade_minima) || 0;
  const max = item.quantidade_maxima != null ? Number(item.quantidade_maxima) : null;
  if (qtd <= min) return { rotulo: "Crítico", style: "text-red-600 bg-red-50" };
  if (max != null && qtd > max) return { rotulo: "Alto", style: "text-amber-600 bg-amber-50" };
  return { rotulo: "OK", style: "text-emerald-600 bg-emerald-50" };
}

export default function DashboardAlerts() {
  const { mensagem, tipoMensagem, mostrarMensagem } = useMessage();
  const [alertas, setAlertas] = useState([]);
  const [artigos, setArtigos] = useState([]);
  const [transacoes, setTransacoes] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function carregar() {
      try {
        setLoading(true);
        const [resAlertas, resArtigos] = await Promise.all([
          fetch(apiUrl("/warehouse/alerts")),
          fetch(apiUrl("/warehouse/items")),
        ]);
        if (!resAlertas.ok || !resArtigos.ok) throw new Error();
        const [alertasData, artigosData] = await Promise.all([resAlertas.json(), resArtigos.json()]);
        setAlertas(alertasData);
        setArtigos(artigosData);

        const txs = await Promise.all(
          artigosData.slice(0, 5).map((a) =>
            fetch(apiUrl(`/warehouse/items/${a.id}`)).then((r) => (r.ok ? r.json() : null)).catch(() => null)
          )
        );
        const todas = [];
        txs.forEach((d) => {
          if (!d?.transactions) return;
          d.transactions.forEach((tx) => todas.push({ ...tx, nome: d.nome, codigo: d.codigo }));
        });
        setTransacoes(todas.sort((a, b) => new Date(b.data_movimento) - new Date(a.data_movimento)).slice(0, 10));
      } catch {
        mostrarMensagem("Erro ao carregar armazém.", "erro");
      } finally {
        setLoading(false);
      }
    }
    carregar();
  }, [mostrarMensagem]);

  return (
    <PageShell title="Armazém — Visão Geral" subtitle="Stock, alertas e movimentos" alert={mensagem} alertType={tipoMensagem} wide>
      {loading && <p className="text-sm text-slate-500">A carregar...</p>}

      {!loading && (
        <>
          <Section title={`Alertas (${alertas.length})`}>
            {alertas.length === 0 ? (
              <p className="text-sm text-slate-500 italic">Sem alertas activos.</p>
            ) : (
              <ul className="space-y-2">
                {alertas.map((a) => (
                  <li key={a.id} className="rounded-lg border border-l-4 border-red-200 border-l-red-500 bg-red-50 px-4 py-3 text-sm text-red-800">
                    {a.nome}: {a.tipo_alerta?.replace(/_/g, " ")}
                  </li>
                ))}
              </ul>
            )}
          </Section>

          <Section title="Stock actual">
            <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-slate-50 text-left text-slate-600">
                    <th className="px-4 py-3">Código</th>
                    <th className="px-4 py-3">Nome</th>
                    <th className="px-4 py-3">Qtd</th>
                    <th className="px-4 py-3">Min/Máx</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {artigos.map((item) => {
                    const st = obterStatusStock(item);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-mono text-xs">{item.codigo}</td>
                        <td className="px-4 py-3">
                          <Link to={`/warehouse/items/${item.id}`} className="text-brand-600 hover:underline">{item.nome}</Link>
                        </td>
                        <td className="px-4 py-3">{item.quantidade_atual ?? 0}</td>
                        <td className="px-4 py-3 text-slate-500">{item.quantidade_minima ?? "—"}/{item.quantidade_maxima ?? "—"}</td>
                        <td className="px-4 py-3">
                          <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${st.style}`}>{st.rotulo}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Section>

          <Section title="Últimas transacções">
            {transacoes.length === 0 ? (
              <p className="text-sm text-slate-500 italic">Sem transacções.</p>
            ) : (
              <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-slate-50 text-left text-slate-600">
                      <th className="px-4 py-3">Data</th>
                      <th className="px-4 py-3">Tipo</th>
                      <th className="px-4 py-3">Artigo</th>
                      <th className="px-4 py-3">Qtd</th>
                      <th className="px-4 py-3">Referência</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {transacoes.map((tx) => (
                      <tr key={tx.id}>
                        <td className="px-4 py-3">{formatarData(tx.data_movimento)}</td>
                        <td className={`px-4 py-3 font-medium ${tx.tipo_movimento === "ENTRADA" ? "text-emerald-600" : "text-red-600"}`}>{tx.tipo_movimento}</td>
                        <td className="px-4 py-3">{tx.nome || tx.codigo}</td>
                        <td className="px-4 py-3">{tx.quantidade}</td>
                        <td className="px-4 py-3 text-slate-500">{tx.referencia_documento || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
        </>
      )}
    </PageShell>
  );
}
