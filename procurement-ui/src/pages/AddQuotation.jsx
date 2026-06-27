import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { CloudArrowUpIcon, DocumentIcon } from "@heroicons/react/24/outline";
import { apiUrl } from "../config/api";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import FormField from "../components/ui/FormField";
import PageShell from "../components/ui/PageShell";
import Section from "../components/ui/Section";
import { inputClass, selectClass } from "../components/ui/inputStyles";
import useMessage from "../hooks/useMessage";
import { formatarMoeda, formatarTamanho } from "../utils/format";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const FORNECEDORES = [
  { nome: "Moz Auto Peças Lda", nuit: "400123456", telefone: "+258 84 123 4567", morada: "Av. Guerra Popular, 100, Maputo", email: "contato@mozauto.mz" },
  { nome: "Pneus & Suspensão", nuit: "400234567", telefone: "+258 82 234 5678", morada: "Rua da Indústria, 50, Maputo", email: "vendas@pneumaticos.mz" },
  { nome: "Combustíveis Premium", nuit: "400345678", telefone: "+258 87 345 6789", morada: "Zona Industrial, Matola", email: "admin@combustivel.mz" },
];

function ficheiroValido(file) {
  if (!file) return { ok: false, erro: "O ficheiro é obrigatório (PDF ou imagem)." };
  if (file.size > MAX_FILE_BYTES) return { ok: false, erro: "Máximo 10 MB." };
  if (!(file.type === "application/pdf" || file.type.startsWith("image/"))) {
    return { ok: false, erro: "Apenas PDF ou imagem." };
  }
  return { ok: true };
}

export default function AddQuotation() {
  const { id: ordemId } = useParams();
  const navigate = useNavigate();
  const inputFicheiroRef = useRef(null);
  const { mensagem, tipoMensagem, mostrarMensagem } = useMessage();

  const [ordem, setOrdem] = useState(null);
  const [cotacoes, setCotacoes] = useState([]);
  const [fornecedorNome, setFornecedorNome] = useState("");
  const [fornecedorNuit, setFornecedorNuit] = useState("");
  const [fornecedorTelefone, setFornecedorTelefone] = useState("");
  const [fornecedorMorada, setFornecedorMorada] = useState("");
  const [fornecedorEmail, setFornecedorEmail] = useState("");
  const [sugestoes, setSugestoes] = useState([]);
  const [moeda, setMoeda] = useState("MZN");
  const [prazoEntregaDias, setPrazoEntregaDias] = useState(3);
  const [condicoesPagamento, setCondicoesPagamento] = useState("30 Net");
  const [itens, setItens] = useState([]);
  const [ficheiro, setFicheiro] = useState(null);
  const previewUrl = useMemo(() => (ficheiro ? URL.createObjectURL(ficheiro) : null), [ficheiro]);
  const [arrastarActivo, setArrastarActivo] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    async function carregar() {
      const [resOrdem, resCot] = await Promise.all([
        fetch(apiUrl(`/procurement/orders/${ordemId}`)),
        fetch(apiUrl(`/procurement/orders/${ordemId}/quotations`)),
      ]);
      if (resOrdem.ok) {
        const o = await resOrdem.json();
        setOrdem(o);
        setItens((o.items || []).map((item) => ({
          ordemItemId: item.id,
          descricao: item.descricao,
          quantidade: Number(item.quantidade) || 1,
          preco_unitario: Number(item.preco_unitario) || 0,
          iva_aplicado: Boolean(item.iva_aplicado),
          iva_percentagem: Number(item.iva_percentagem) || 17,
        })));
      }
      if (resCot.ok) setCotacoes(await resCot.json());
    }
    carregar();
  }, [ordemId]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  function aplicarFicheiro(file) {
    const v = ficheiroValido(file);
    if (!v.ok) return mostrarMensagem(v.erro, "erro");
    setFicheiro(file);
  }

  function validar(enviar) {
    if (!fornecedorNome.trim()) return mostrarMensagem("Nome do fornecedor obrigatório.", "erro"), false;
    if (!fornecedorTelefone.trim()) return mostrarMensagem("Telefone obrigatório.", "erro"), false;
    if (!fornecedorMorada.trim()) return mostrarMensagem("Morada obrigatória.", "erro"), false;
    if (enviar && !ficheiroValido(ficheiro).ok) return mostrarMensagem("PDF/imagem obrigatório para enviar.", "erro"), false;
    return true;
  }

  function construirFormData() {
    const formData = new FormData();
    formData.append("fornecedorNome", fornecedorNome.trim());
    formData.append("fornecedorTelefone", fornecedorTelefone.trim());
    formData.append("fornecedorMorada", fornecedorMorada.trim());
    if (fornecedorNuit.trim()) formData.append("fornecedorNuit", fornecedorNuit.trim());
    if (fornecedorEmail.trim()) formData.append("fornecedorEmail", fornecedorEmail.trim());
    formData.append("moeda", moeda);
    formData.append("prazoEntregaDias", String(prazoEntregaDias));
    formData.append("condicoesPagamento", condicoesPagamento);
    formData.append("itens", JSON.stringify(itens.map((item) => ({
      ordemItemId: item.ordemItemId,
      descricao: item.descricao,
      quantidade: item.quantidade,
      precoUnitario: Number(item.preco_unitario),
      ivaAplicado: item.iva_aplicado,
      ivaPercentagem: item.iva_percentagem,
    }))));
    if (ficheiro) formData.append("ficheiro", ficheiro);
    return formData;
  }

  async function submeter(enviar) {
    if (!validar(enviar)) return;
    if (cotacoes.length >= 3) return mostrarMensagem("Esta ordem já tem 3 cotações.", "erro");

    try {
      setLoading(true);
      const res = await fetch(apiUrl(`/procurement/orders/${ordemId}/quotations`), {
        method: "POST",
        body: construirFormData(),
      });
      if (!res.ok) throw new Error();
      mostrarMensagem(enviar ? "Cotação enviada!" : "Rascunho guardado.", "sucesso");
      navigate(`/procurement/orders/${ordemId}/quotations`);
    } catch {
      mostrarMensagem("Erro ao guardar cotação.", "erro");
    } finally {
      setLoading(false);
    }
  }

  const total = itens.reduce((s, item) => {
    const sub = item.quantidade * Number(item.preco_unitario);
    return s + (item.iva_aplicado ? sub * (1 + item.iva_percentagem / 100) : sub);
  }, 0);

  return (
    <PageShell
      title={`Adicionar Cotação #${cotacoes.length + 1}`}
      subtitle={ordem?.numero ? `Ordem: ${ordem.numero} (${cotacoes.length}/3 cotações)` : ""}
      alert={mensagem}
      alertType={tipoMensagem}
      footer={
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm">Total: <strong>{formatarMoeda(total, moeda)}</strong></p>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => navigate(`/procurement/orders/${ordemId}/quotations`)}>Cancelar</Button>
            <Button variant="secondary" disabled={loading} onClick={() => submeter(false)}>Salvar Rascunho</Button>
            <Button disabled={loading} onClick={() => submeter(true)}>{loading ? "A enviar..." : "Enviar"}</Button>
          </div>
        </div>
      }
    >
      <Section title="Fornecedor">
        <Card>
          <div className="space-y-4">
            <FormField label="Nome *">
              <div className="relative">
                <input className={inputClass} value={fornecedorNome}
                  onChange={(e) => {
                    setFornecedorNome(e.target.value);
                    setSugestoes(e.target.value.length >= 2
                      ? FORNECEDORES.filter((f) => f.nome.toLowerCase().includes(e.target.value.toLowerCase()))
                      : []);
                  }} />
                {sugestoes.length > 0 && (
                  <ul className="absolute z-20 mt-1 w-full rounded-lg border bg-white shadow-lg">
                    {sugestoes.map((f) => (
                      <li key={f.nome}>
                        <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-slate-50"
                          onClick={() => { setFornecedorNome(f.nome); setFornecedorNuit(f.nuit); setFornecedorTelefone(f.telefone); setFornecedorMorada(f.morada); setFornecedorEmail(f.email); setSugestoes([]); }}>
                          {f.nome}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </FormField>
            <FormField label="NUIT"><input className={inputClass} value={fornecedorNuit} onChange={(e) => setFornecedorNuit(e.target.value)} /></FormField>
            <FormField label="Telefone *"><input className={inputClass} value={fornecedorTelefone} onChange={(e) => setFornecedorTelefone(e.target.value)} /></FormField>
            <FormField label="Morada *"><input className={inputClass} value={fornecedorMorada} onChange={(e) => setFornecedorMorada(e.target.value)} /></FormField>
            <FormField label="Email"><input className={inputClass} value={fornecedorEmail} onChange={(e) => setFornecedorEmail(e.target.value)} /></FormField>
          </div>
        </Card>
      </Section>

      <Section title="Detalhes">
        <Card>
          <div className="space-y-4">
            <FormField label="Moeda">
              <select className={selectClass} value={moeda} onChange={(e) => setMoeda(e.target.value)}>
                <option value="MZN">MZN</option><option value="USD">USD</option><option value="EUR">EUR</option>
              </select>
            </FormField>
            <FormField label="Prazo (dias)">
              <input type="number" min="1" className={inputClass} value={prazoEntregaDias}
                onChange={(e) => setPrazoEntregaDias(Number(e.target.value))} />
            </FormField>
            <FormField label="Pagamento">
              <input className={inputClass} value={condicoesPagamento} onChange={(e) => setCondicoesPagamento(e.target.value)} />
            </FormField>
          </div>
        </Card>
      </Section>

      <Section title="Itens">
        {itens.map((item) => (
          <Card key={item.ordemItemId}>
            <div className="flex flex-wrap justify-between gap-3">
              <div><p className="font-medium">{item.descricao}</p><p className="text-sm text-slate-500">Qtd: {item.quantidade}</p></div>
              <label className="flex items-center gap-2 text-sm">
                Preço unit.
                <input type="number" min="0" step="0.01" className="w-28 rounded-lg border px-2 py-1.5"
                  value={item.preco_unitario}
                  onChange={(e) => setItens(itens.map((it) => it.ordemItemId === item.ordemItemId ? { ...it, preco_unitario: e.target.value } : it))} />
                {moeda}
              </label>
            </div>
          </Card>
        ))}
      </Section>

      <Section title="Documento *">
        <div className={`cursor-pointer rounded-xl border-2 border-dashed p-6 text-center ${arrastarActivo ? "border-brand-500 bg-brand-50" : "border-slate-300"}`}
          onDragOver={(e) => { e.preventDefault(); setArrastarActivo(true); }}
          onDragLeave={() => setArrastarActivo(false)}
          onDrop={(e) => { e.preventDefault(); setArrastarActivo(false); if (e.dataTransfer.files[0]) aplicarFicheiro(e.dataTransfer.files[0]); }}
          onClick={() => inputFicheiroRef.current?.click()}>
          <input ref={inputFicheiroRef} type="file" accept="application/pdf,image/*" className="hidden"
            onChange={(e) => { if (e.target.files[0]) aplicarFicheiro(e.target.files[0]); e.target.value = ""; }} />
          {ficheiro ? (
            <div className="flex flex-col items-center gap-2">
              <DocumentIcon className="h-8 w-8 text-emerald-600" />
              <span className="font-medium">{ficheiro.name}</span>
              <span className="text-sm text-slate-500">{formatarTamanho(ficheiro.size)}</span>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 text-slate-500">
              <CloudArrowUpIcon className="h-10 w-10" />
              <p className="text-sm">Arrasta ou escolhe PDF/imagem</p>
            </div>
          )}
        </div>
        {previewUrl && ficheiro && (
          <div className="mt-4">
            <p className="mb-2 text-sm font-medium text-slate-600">Pré-visualização</p>
            {ficheiro.type === "application/pdf" ? (
              <iframe title="preview" src={previewUrl} className="h-64 w-full rounded-lg border" />
            ) : (
              <img src={previewUrl} alt="preview" className="max-h-64 rounded-lg border" />
            )}
          </div>
        )}
      </Section>
    </PageShell>
  );
}
