import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiUrl } from "../config/api";
import Button from "../components/ui/Button";
import Card from "../components/ui/Card";
import FormField from "../components/ui/FormField";
import PageShell from "../components/ui/PageShell";
import { inputClass, selectClass } from "../components/ui/inputStyles";
import useMessage from "../hooks/useMessage";

export default function WarehouseReceive() {
  const navigate = useNavigate();
  const { mensagem, tipoMensagem, mostrarMensagem } = useMessage();
  const [artigos, setArtigos] = useState([]);
  const [artigo_id, setArtigo_id] = useState("");
  const [tipo_movimento, setTipo_movimento] = useState("ENTRADA");
  const [quantidade, setQuantidade] = useState(1);
  const [referencia_documento, setReferencia] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch(apiUrl("/warehouse/items"))
      .then((r) => r.json())
      .then(setArtigos)
      .catch(() => mostrarMensagem("Erro ao carregar artigos.", "erro"));
  }, [mostrarMensagem]);

  async function registar() {
    if (!artigo_id) return mostrarMensagem("Selecciona um artigo.", "erro");
    if (Number(quantidade) <= 0) return mostrarMensagem("Quantidade inválida.", "erro");

    try {
      setLoading(true);
      const res = await fetch(apiUrl("/warehouse/transactions"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          artigo_id: Number(artigo_id),
          tipo_movimento,
          quantidade: Number(quantidade),
          referencia_documento: referencia_documento.trim() || undefined,
        }),
      });
      if (!res.ok) throw new Error();
      mostrarMensagem("Movimento registado com sucesso.", "sucesso");
      setQuantidade(1);
      setReferencia("");
    } catch {
      mostrarMensagem("Erro ao registar movimento.", "erro");
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell
      title="Receber Mercadoria"
      subtitle="Regista entrada ou saída de stock"
      alert={mensagem}
      alertType={tipoMensagem}
      footer={
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => navigate("/warehouse")}>← Voltar</Button>
          <Button onClick={registar} disabled={loading}>{loading ? "A guardar..." : "Registar movimento"}</Button>
        </div>
      }
    >
      <Card title="Dados do movimento">
        <div className="space-y-4">
          <FormField label="Artigo *">
            <select className={selectClass} value={artigo_id} onChange={(e) => setArtigo_id(e.target.value)}>
              <option value="">— Selecciona —</option>
              {artigos.map((a) => (
                <option key={a.id} value={a.id}>{a.codigo} — {a.nome} (stock: {a.quantidade_atual})</option>
              ))}
            </select>
          </FormField>
          <FormField label="Tipo *">
            <select className={selectClass} value={tipo_movimento} onChange={(e) => setTipo_movimento(e.target.value)}>
              <option value="ENTRADA">Entrada (recebimento)</option>
              <option value="SAIDA">Saída</option>
            </select>
          </FormField>
          <FormField label="Quantidade *">
            <input type="number" min="1" className={inputClass} value={quantidade}
              onChange={(e) => setQuantidade(e.target.value)} />
          </FormField>
          <FormField label="Referência PO">
            <input type="text" className={inputClass} placeholder="ex: PO-2026-0001"
              value={referencia_documento} onChange={(e) => setReferencia(e.target.value)} />
          </FormField>
        </div>
      </Card>
    </PageShell>
  );
}
