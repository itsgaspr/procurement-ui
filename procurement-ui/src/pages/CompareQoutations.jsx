import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { DocumentArrowDownIcon, EyeIcon, SparklesIcon } from "@heroicons/react/24/outline";
import { apiUrl, fileUrl } from "../config/api";
import QuotationProgress from "../components/order/QuotationProgress";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import PageShell from "../components/ui/PageShell";
import useMessage from "../hooks/useMessage";
import { formatarMoeda } from "../utils/format";

function calcularTotal(item) {
  const preco = Number(item.preco_unitario) || 0;
  const qtd = Number(item.quantidade) || 1;
  const iva = item.iva_aplicado ? 1 + (Number(item.iva_percentagem) || 0) / 100 : 1;
  return preco * qtd * iva;
}

export default function CompareQuotations() {
  const { id: orderId } = useParams();
  const navigate = useNavigate();
  const { mensagem, tipoMensagem, mostrarMensagem } = useMessage();
  const [cotacoes, setCotacoes] = useState([]);
  const [seleccoes, setSeleccoes] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function carregar() {
      try {
        setLoading(true);
        const res = await fetch(apiUrl(`/procurement/orders/${orderId}/quotations`));
        if (!res.ok) throw new Error();
        const dados = await res.json();
        setCotacoes(dados);

        const inicial = {};
        dados.forEach((cot) => {
          cot.items.forEach((item) => {
            if (item.selecionado) {
              inicial[item.ordem_item_id] = { cotacaoId: cot.id, cotacaoItemId: item.id };
            } else if (inicial[item.ordem_item_id] === undefined) {
              inicial[item.ordem_item_id] = null;
            }
          });
        });
        setSeleccoes(inicial);
      } catch {
        mostrarMensagem("Falha ao carregar cotações.", "erro");
      } finally {
        setLoading(false);
      }
    }
    carregar();
  }, [orderId, mostrarMensagem]);

  function obterGrupos() {
    const grupos = new Map();
    cotacoes.forEach((cot) => {
      cot.items.forEach((item) => {
        if (!grupos.has(item.ordem_item_id)) grupos.set(item.ordem_item_id, []);
        grupos.get(item.ordem_item_id).push({
          ...item,
          cotacaoId: cot.id,
          prazo_entrega_dias: cot.prazo_entrega_dias,
          condicoes_pagamento: cot.condicoes_pagamento,
          file_url: cot.file_url,
          file_name: cot.file_name,
        });
      });
    });
    return grupos;
  }

  function calcularTotalGeral() {
    let total = 0;
    obterGrupos().forEach((items, ordemItemId) => {
      const sel = seleccoes[ordemItemId];
      if (sel) {
        const item = items.find((i) => i.cotacaoId === sel.cotacaoId && i.id === sel.cotacaoItemId);
        if (item) total += calcularTotal(item);
      }
    });
    return total;
  }

  async function salvarSeleccao() {
    if (cotacoes.length < 3) return mostrarMensagem("São necessárias 3 cotações.", "erro");

    const grupos = obterGrupos();
    if (!Array.from(grupos.keys()).every((id) => seleccoes[id])) {
      return mostrarMensagem("Selecciona uma cotação para cada item.", "erro");
    }

    try {
      setLoading(true);
      const res = await fetch(apiUrl(`/procurement/orders/${orderId}/quotations/select`), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          selections: Object.entries(seleccoes).map(([itemId, sel]) => ({
            orderItemId: Number(itemId),
            quotationId: sel.cotacaoId,
            quotationItemId: sel.cotacaoItemId,
          })),
        }),
      });
      if (!res.ok) throw new Error();
      mostrarMensagem("Seleção guardada!", "sucesso");
      navigate(`/procurement/orders/${orderId}`);
    } catch {
      mostrarMensagem("Erro ao guardar seleção.", "erro");
    } finally {
      setLoading(false);
    }
  }

  if (loading) return <PageShell title="Comparação de Cotações" subtitle="A carregar..." />;

  if (cotacoes.length === 0) {
    return (
      <PageShell title="Comparação de Cotações" alert="Nenhuma cotação encontrada." alertType="erro"
        footer={<Button variant="secondary" onClick={() => navigate(`/procurement/orders/${orderId}`)}>Voltar</Button>} />
    );
  }

  const grupos = obterGrupos();

  return (
    <PageShell
      title={`Comparação — PO #${orderId}`}
      subtitle="Selecciona a melhor proposta por item (mixed-vendor)"
      alert={mensagem}
      alertType={tipoMensagem}
      wide
      footer={
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm">Total: <strong>{formatarMoeda(calcularTotalGeral())}</strong></p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => navigate(`/procurement/orders/${orderId}/quotations`)}>← Voltar</Button>
            <Button onClick={salvarSeleccao} disabled={loading || cotacoes.length < 3}>Salvar Seleção</Button>
          </div>
        </div>
      }
    >
      <QuotationProgress count={cotacoes.length} />

      {cotacoes.length < 3 && (
        <p className="rounded-lg bg-amber-50 px-4 py-2 text-sm text-amber-800">
          Ainda faltam {3 - cotacoes.length} cotação(ões) para poder finalizar a selecção.
        </p>
      )}

      {Array.from(grupos.entries()).map(([ordemItemId, items], idx) => {
        const minPreco = Math.min(...items.map((i) => calcularTotal(i)));
        const minPrazo = Math.min(...items.map((i) => Number(i.prazo_entrega_dias) || 999));

        return (
          <div key={ordemItemId} className="space-y-3">
            <h3 className="text-sm font-semibold text-slate-800">
              Item {idx + 1}: {items[0].descricao} ({items[0].quantidade} un.)
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((item, cidx) => {
                const total = calcularTotal(item);
                const sel = seleccoes[ordemItemId];
                const isSel = sel?.cotacaoId === item.cotacaoId && sel?.cotacaoItemId === item.id;
                const melhorPreco = total === minPreco;
                const melhorPrazo = Number(item.prazo_entrega_dias) === minPrazo;

                return (
                  <Card key={item.id} className={isSel ? "border-2 border-brand-500 bg-brand-50" : ""}>
                    <div className="mb-2 flex items-center justify-between">
                      <p className="text-sm font-semibold">Fornecedor {String.fromCharCode(65 + cidx)}</p>
                      <div className="flex gap-1">
                        {melhorPreco && <span className="flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700"><SparklesIcon className="h-3 w-3" /> Melhor preço</span>}
                        {melhorPrazo && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700">⚡ Entrega rápida</span>}
                      </div>
                    </div>
                    <dl className="space-y-1 text-sm">
                      <div className="flex justify-between"><dt className="text-slate-500">Preço unit.</dt><dd>{formatarMoeda(item.preco_unitario)}</dd></div>
                      <div className="flex justify-between"><dt className="text-slate-500">Total</dt><dd className="font-semibold text-brand-700">{formatarMoeda(total)}</dd></div>
                      <div className="flex justify-between"><dt className="text-slate-500">Entrega</dt><dd>{item.prazo_entrega_dias || "—"} dias</dd></div>
                      <div className="flex justify-between"><dt className="text-slate-500">Termos</dt><dd>{item.condicoes_pagamento || "—"}</dd></div>
                    </dl>
                    <div className="mt-2 flex gap-2">
                      {item.file_url && (
                        <>
                          <Button variant="secondary" className="py-1 text-xs" onClick={() => window.open(fileUrl(item.file_url), "_blank")}>
                            <EyeIcon className="h-4 w-4" /> Ver
                          </Button>
                          <Button variant="secondary" className="py-1 text-xs" onClick={() => { const a = document.createElement("a"); a.href = fileUrl(item.file_url); a.download = item.file_name || "cotacao"; a.click(); }}>
                            <DocumentArrowDownIcon className="h-4 w-4" /> Baixar
                          </Button>
                        </>
                      )}
                    </div>
                    <Button className="mt-3 w-full" variant={isSel ? "primary" : "secondary"}
                      onClick={() => setSeleccoes({ ...seleccoes, [ordemItemId]: { cotacaoId: item.cotacaoId, cotacaoItemId: item.id } })}>
                      {isSel ? "✓ Seleccionado" : "Seleccionar"}
                    </Button>
                  </Card>
                );
              })}
            </div>
          </div>
        );
      })}
    </PageShell>
  );
}
