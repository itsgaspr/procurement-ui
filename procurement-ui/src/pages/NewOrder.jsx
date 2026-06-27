import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { TrashIcon } from "@heroicons/react/24/outline";
import { apiUrl } from "../config/api";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import FormField from "../components/ui/FormField";
import PageShell from "../components/ui/PageShell";
import Section from "../components/ui/Section";
import { inputClass, selectClass, textareaClass } from "../components/ui/inputStyles";
import useMessage from "../hooks/useMessage";

const DEPT_MOCK = [
  { id: 1, nome: "Oficina" },
  { id: 2, nome: "RH" },
  { id: 3, nome: "Administrativo" },
  { id: 4, nome: "Operações" },
];

function hojeISO() {
  return new Date().toISOString().split("T")[0];
}

export default function NewOrder() {
  const { id } = useParams();
  const navigate = useNavigate();
  const editMode = Boolean(id);
  const { mensagem, tipoMensagem, mostrarMensagem } = useMessage();

  const [orderId, setOrderId] = useState(id || null);
  const [departamentos, setDepartamentos] = useState(DEPT_MOCK);
  const [departamento_id, setDepartamento_id] = useState("");
  const [data_entrega_esperada, setData_entrega_esperada] = useState("");
  const [observacoes, setObservacoes] = useState("");
  const [items, setItems] = useState([
    { tempId: 1, dbId: null, descricao: "", quantidade: 1, preco_unitario: 0, iva_aplicado: false },
  ]);
  const [loading, setLoading] = useState(false);
  const [carregando, setCarregando] = useState(editMode);

  useEffect(() => {
    fetch(apiUrl("/departamentos"))
      .then((res) => (res.ok ? res.json() : DEPT_MOCK))
      .then(setDepartamentos)
      .catch(() => setDepartamentos(DEPT_MOCK));
  }, []);

  useEffect(() => {
    if (!editMode) return;

    async function carregar() {
      try {
        setCarregando(true);
        const res = await fetch(apiUrl(`/procurement/orders/${id}`));
        if (!res.ok) throw new Error("Ordem não encontrada");
        const ordem = await res.json();
        if (ordem.status !== "RASCUNHO") {
          mostrarMensagem("Só ordens em rascunho podem ser editadas.", "erro");
          navigate(`/procurement/orders/${id}`);
          return;
        }
        setDepartamento_id(String(ordem.departamento_id || ""));
        setData_entrega_esperada(ordem.data_entrega_esperada?.split("T")[0] || "");
        setObservacoes(ordem.observacoes || "");
        setItems(
          (ordem.items || []).map((item, i) => ({
            tempId: i + 1,
            dbId: item.id,
            descricao: item.descricao,
            quantidade: item.quantidade,
            preco_unitario: item.preco_unitario,
            iva_aplicado: item.iva_aplicado,
          }))
        );
      } catch {
        mostrarMensagem("Erro ao carregar ordem.", "erro");
      } finally {
        setCarregando(false);
      }
    }
    carregar();
  }, [editMode, id, navigate, mostrarMensagem]);

  function validar() {
    if (!departamento_id) return mostrarMensagem("Selecciona um departamento.", "erro"), false;
    if (!data_entrega_esperada) return mostrarMensagem("Preenche a data de entrega.", "erro"), false;
    if (data_entrega_esperada < hojeISO()) {
      return mostrarMensagem("A data de entrega deve ser hoje ou no futuro.", "erro"), false;
    }
    if (!items.length) return mostrarMensagem("Adiciona pelo menos 1 item.", "erro"), false;
    for (const item of items) {
      if (!item.descricao.trim()) return mostrarMensagem("Todos os itens precisam de descrição.", "erro"), false;
      if (Number(item.quantidade) <= 0) return mostrarMensagem("Quantidade deve ser maior que 0.", "erro"), false;
      if (Number(item.preco_unitario) <= 0) return mostrarMensagem("Preço unitário deve ser maior que 0.", "erro"), false;
    }
    return true;
  }

  function bodyItems() {
    return items.map((item) => ({
      descricao: item.descricao,
      quantidade: Number(item.quantidade),
      preco_unitario: Number(item.preco_unitario),
      iva_aplicado: item.iva_aplicado,
      iva_percentagem: item.iva_aplicado ? 17 : 0,
    }));
  }

  async function sincronizarItems(ordemId) {
    const res = await fetch(apiUrl(`/procurement/orders/${ordemId}`));
    const ordem = await res.json();
    const serverItems = ordem.items || [];
    const serverIds = new Set(serverItems.map((i) => i.id));
    const localDbIds = new Set(items.filter((i) => i.dbId).map((i) => i.dbId));

    for (const sid of serverIds) {
      if (!localDbIds.has(sid)) {
        await fetch(apiUrl(`/procurement/orders/${ordemId}/items/${sid}`), { method: "DELETE" });
      }
    }

    for (const item of items) {
      if (!item.dbId) {
        await fetch(apiUrl(`/procurement/orders/${ordemId}/items`), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            descricao: item.descricao,
            quantidade: Number(item.quantidade),
            preco_unitario: Number(item.preco_unitario),
            iva_aplicado: item.iva_aplicado,
            iva_percentagem: item.iva_aplicado ? 17 : 0,
          }),
        });
      }
    }
  }

  async function salvarRascunho() {
    if (!validar()) return null;

    setLoading(true);
    try {
      let currentId = orderId;

      if (!currentId) {
        const res = await fetch(apiUrl("/procurement/orders"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            departamento_id: Number(departamento_id),
            data_entrega_esperada,
            observacoes,
            items: bodyItems(),
          }),
        });
        if (!res.ok) throw new Error("Erro ao criar");
        const criada = await res.json();
        currentId = criada.id;
        setOrderId(currentId);
        navigate(`/procurement/orders/${currentId}/edit`, { replace: true });
      } else {
        await fetch(apiUrl(`/procurement/orders/${currentId}`), {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data_entrega_esperada, observacoes, status: "RASCUNHO" }),
        });
        await sincronizarItems(currentId);
      }

      mostrarMensagem("Rascunho guardado.", "sucesso");
      return currentId;
    } catch {
      mostrarMensagem("Erro ao guardar rascunho.", "erro");
      return null;
    } finally {
      setLoading(false);
    }
  }

  async function submeter() {
    const currentId = (await salvarRascunho()) || orderId;
    if (!currentId) return;

    try {
      setLoading(true);
      const res = await fetch(apiUrl(`/procurement/orders/${currentId}/submit`), { method: "PUT" });
      if (!res.ok) throw new Error("Erro ao submeter");
      mostrarMensagem("Requisição submetida com sucesso!", "sucesso");
      setTimeout(() => navigate(`/procurement/orders/${currentId}`), 800);
    } catch {
      mostrarMensagem("Erro ao submeter.", "erro");
    } finally {
      setLoading(false);
    }
  }

  function calcularTotal() {
    return items.reduce((total, item) => {
      const sub = Number(item.quantidade) * Number(item.preco_unitario);
      return total + (item.iva_aplicado ? sub * 1.17 : sub);
    }, 0).toFixed(2);
  }

  if (carregando) {
    return <PageShell title="A carregar..." subtitle="Requisição de compra" />;
  }

  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p className="text-sm text-slate-600">
        Total estimado: <strong className="text-slate-900">{calcularTotal()} MZN</strong>
      </p>
      <div className="flex gap-2">
        <Button variant="secondary" onClick={() => navigate("/procurement/orders")}>Cancelar</Button>
        <Button variant="secondary" onClick={salvarRascunho} disabled={loading}>Salvar Rascunho</Button>
        <Button onClick={submeter} disabled={loading}>{loading ? "A submeter..." : "Submeter"}</Button>
      </div>
    </div>
  );

  return (
    <PageShell
      title={editMode ? "Editar Requisição" : "Nova Requisição de Compra"}
      subtitle="Cria um pedido de compra para aprovação"
      alert={mensagem}
      alertType={tipoMensagem}
      footer={footer}
    >
      <Card title="Informações gerais">
        <div className="space-y-4">
          <FormField label="Departamento">
            <select className={selectClass} value={departamento_id} onChange={(e) => setDepartamento_id(e.target.value)}>
              <option value="">— Selecciona —</option>
              {departamentos.map((dep) => (
                <option key={dep.id} value={dep.id}>{dep.nome}</option>
              ))}
            </select>
          </FormField>
          <FormField label="Data de entrega">
            <input type="date" min={hojeISO()} className={inputClass} value={data_entrega_esperada}
              onChange={(e) => setData_entrega_esperada(e.target.value)} />
          </FormField>
          <FormField label="Observações">
            <textarea className={textareaClass} rows={3} placeholder="Notas adicionais (opcional)"
              value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
          </FormField>
        </div>
      </Card>

      <Section title="Itens a comprar" className="border-0 pt-0">
        <div className="flex justify-end">
          <Button variant="secondary" onClick={() => setItems([...items, {
            tempId: Date.now(), dbId: null, descricao: "", quantidade: 1, preco_unitario: 0, iva_aplicado: false,
          }])}>+ Adicionar item</Button>
        </div>
        {items.map((item, index) => (
          <Card key={item.tempId} title={`Item ${index + 1}`}>
            <div className="space-y-4">
              <input type="text" className={inputClass} placeholder="Descrição do artigo"
                value={item.descricao}
                onChange={(e) => setItems(items.map((it) => it.tempId === item.tempId ? { ...it, descricao: e.target.value } : it))} />
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  Qtd
                  <input type="number" min="1" className="w-20 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                    value={item.quantidade}
                    onChange={(e) => setItems(items.map((it) => it.tempId === item.tempId ? { ...it, quantidade: e.target.value } : it))} />
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-600">
                  Preço unit.
                  <input type="number" min="0.01" step="0.01" className="w-28 rounded-lg border border-slate-300 px-2 py-1.5 text-sm"
                    value={item.preco_unitario}
                    onChange={(e) => setItems(items.map((it) => it.tempId === item.tempId ? { ...it, preco_unitario: e.target.value } : it))} />
                  MZN
                </label>
                <label className="ml-auto flex items-center gap-2 text-sm text-slate-600">
                  <input type="checkbox" checked={item.iva_aplicado}
                    onChange={(e) => setItems(items.map((it) => it.tempId === item.tempId ? { ...it, iva_aplicado: e.target.checked } : it))}
                    className="rounded border-slate-300 text-brand-600" />
                  IVA 17%
                </label>
                <button type="button" disabled={items.length === 1}
                  onClick={() => setItems(items.filter((it) => it.tempId !== item.tempId))}
                  className="flex items-center gap-1 text-sm text-red-600 disabled:text-slate-300">
                  <TrashIcon className="h-4 w-4" /> Remover
                </button>
              </div>
            </div>
          </Card>
        ))}
      </Section>
    </PageShell>
  );
}
