import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { apiUrl, fileUrl } from "../config/api";
import QuotationProgress from "../components/order/QuotationProgress";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import FilePreview from "../components/ui/FilePreview";
import PageShell from "../components/ui/PageShell";
import { useRole } from "../hooks/useRole";
import useMessage from "../hooks/useMessage";
import { can } from "../utils/permissions";
import { formatarMoeda, formatarTamanho } from "../utils/format";

export default function QuotationList() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { role } = useRole();
  const { mensagem, tipoMensagem, mostrarMensagem } = useMessage();
  const [ordem, setOrdem] = useState(null);
  const [cotacoes, setCotacoes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [preview, setPreview] = useState(null);
  const fileInputRef = useRef(null);
  const [replaceTarget, setReplaceTarget] = useState(null);

  useEffect(() => {
    let activo = true;

    async function carregarCotacoes() {
      try {
        setLoading(true);
        const [resOrdem, resCot] = await Promise.all([
          fetch(apiUrl(`/procurement/orders/${id}`)),
          fetch(apiUrl(`/procurement/orders/${id}/quotations`)),
        ]);
        if (!activo) return;
        if (!resOrdem.ok) throw new Error();
        setOrdem(await resOrdem.json());
        setCotacoes(resCot.ok ? await resCot.json() : []);
      } catch {
        if (activo) mostrarMensagem("Erro ao carregar cotações.", "erro");
      } finally {
        if (activo) setLoading(false);
      }
    }

    carregarCotacoes();
    return () => { activo = false; };
  }, [id, mostrarMensagem]);

  async function recarregar() {
    const [resOrdem, resCot] = await Promise.all([
      fetch(apiUrl(`/procurement/orders/${id}`)),
      fetch(apiUrl(`/procurement/orders/${id}/quotations`)),
    ]);
    if (resOrdem.ok) setOrdem(await resOrdem.json());
    if (resCot.ok) setCotacoes(await resCot.json());
  }

  async function substituirFicheiro(cotacaoId, file) {
    const formData = new FormData();
    formData.append("ficheiro", file);
    try {
      const res = await fetch(apiUrl(`/procurement/orders/${id}/quotations/${cotacaoId}/file`), {
        method: "PUT",
        body: formData,
      });
      if (!res.ok) throw new Error();
      mostrarMensagem("Ficheiro substituído.", "sucesso");
      recarregar();
    } catch {
      mostrarMensagem("Erro ao substituir ficheiro.", "erro");
    }
  }

  if (loading) return <PageShell title="A carregar cotações..." />;

  return (
    <PageShell
      title={`Cotações — ${ordem?.numero || `PO #${id}`}`}
      subtitle="Lista de propostas recebidas"
      alert={mensagem}
      alertType={tipoMensagem}
      wide
      footer={
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => navigate(`/procurement/orders/${id}`)}>← Voltar</Button>
          {cotacoes.length >= 3 && (
            <Link to={`/procurement/orders/${id}/quotations/select`}>
              <Button>Comparar cotações</Button>
            </Link>
          )}
          {can(role, "addQuotation") && cotacoes.length < 3 && (
            <Link to={`/procurement/orders/${id}/quotations/new`}>
              <Button>+ Adicionar cotação</Button>
            </Link>
          )}
        </div>
      }
    >
      <QuotationProgress count={cotacoes.length} />

      {cotacoes.length === 0 ? (
        <p className="text-sm text-slate-500 italic">Nenhuma cotação registada.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {cotacoes.map((cot, i) => (
            <Card key={cot.id} title={`Cotação #${i + 1} — Fornecedor ${cot.fornecedor_id}`}>
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between"><dt className="text-slate-500">Prazo</dt><dd>{cot.prazo_entrega_dias} dias</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Pagamento</dt><dd>{cot.condicoes_pagamento}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Total</dt><dd className="font-semibold">{formatarMoeda(cot.valor_total, cot.moeda)}</dd></div>
                <div className="flex justify-between"><dt className="text-slate-500">Ficheiro</dt>
                  <dd>{cot.file_name ? `${cot.file_name} (${formatarTamanho(cot.file_size)})` : "—"}</dd>
                </div>
              </dl>
              <div className="mt-3 flex flex-wrap gap-2">
                {cot.file_url && (
                  <>
                    <Button variant="secondary" className="py-1 text-xs"
                      onClick={() => setPreview(cot)}>Pré-visualizar</Button>
                    <a href={fileUrl(cot.file_url)} target="_blank" rel="noreferrer">
                      <Button variant="secondary" className="py-1 text-xs">Abrir</Button>
                    </a>
                  </>
                )}
                {can(role, "addQuotation") && (
                  <Button variant="ghost" className="py-1 text-xs"
                    onClick={() => { setReplaceTarget(cot.id); fileInputRef.current?.click(); }}>
                    Substituir PDF
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <input ref={fileInputRef} type="file" accept="application/pdf,image/*" className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file && replaceTarget) substituirFicheiro(replaceTarget, file);
          e.target.value = "";
          setReplaceTarget(null);
        }} />

      {preview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-4 shadow-xl">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">{preview.file_name}</h3>
              <Button variant="ghost" onClick={() => setPreview(null)}>Fechar</Button>
            </div>
            <FilePreview url={preview.file_url} mimeType={preview.file_mime_type} name={preview.file_name} />
          </div>
        </div>
      )}
    </PageShell>
  );
}
