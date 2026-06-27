import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { EyeIcon, PencilSquareIcon } from "@heroicons/react/24/outline";
import { apiUrl } from "../config/api";
import Button from "../components/ui/Button";
import FormField from "../components/ui/FormField";
import PageShell from "../components/ui/PageShell";
import StatusBadge from "../components/ui/StatusBadge";
import { inputClass, selectClass } from "../components/ui/inputStyles";
import { useRole } from "../hooks/useRole";
import useMessage from "../hooks/useMessage";
import { can } from "../utils/permissions";
import { getStatusLabel } from "../utils/orderStatus";
import { formatarData, formatarMoeda } from "../utils/format";

export default function ListOrders() {
  const { role } = useRole();
  const { mensagem, tipoMensagem, mostrarMensagem } = useMessage();
  const [ordens, setOrdens] = useState([]);
  const [cotacoesMap, setCotacoesMap] = useState({});
  const [loading, setLoading] = useState(true);
  const [filtroStatus, setFiltroStatus] = useState("");
  const [filtroDepartamento, setFiltroDepartamento] = useState("");
  const [filtroData, setFiltroData] = useState("");
  const [departamentos, setDepartamentos] = useState([]);
  const [statusUnicos, setStatusUnicos] = useState([]);
  const [mapaDept] = useState({});

  useEffect(() => {
    async function carregar() {
      try {
        setLoading(true);
        const res = await fetch(apiUrl("/procurement/orders"));
        if (!res.ok) throw new Error();
        const dados = await res.json();
        setOrdens(dados);

        const cotMap = {};
        await Promise.all(
          dados.filter((o) => o.status === "AGUARDANDO_COTACOES").map(async (o) => {
            const r = await fetch(apiUrl(`/procurement/orders/${o.id}/quotations`));
            if (r.ok) cotMap[o.id] = (await r.json()).length;
          })
        );
        setCotacoesMap(cotMap);

        const deptIds = [...new Set(dados.map((o) => o.departamento_id))].filter(Boolean);
        setDepartamentos(deptIds.map((id) => ({ id, nome: `Dept. ${id}` })));
        setStatusUnicos([...new Set(dados.map((o) => o.status))].filter(Boolean).sort());
      } catch {
        mostrarMensagem("Erro ao carregar ordens.", "erro");
      } finally {
        setLoading(false);
      }
    }
    carregar();
  }, [mostrarMensagem]);

  function aplicarFiltros() {
    let r = ordens;
    if (filtroStatus) r = r.filter((o) => o.status === filtroStatus);
    if (filtroDepartamento) r = r.filter((o) => String(o.departamento_id) === filtroDepartamento);
    if (filtroData) r = r.filter((o) => new Date(o.created_at).toISOString().split("T")[0] === filtroData);
    return r;
  }

  const filtradas = aplicarFiltros();

  if (loading) return <PageShell title="Ordens de Compra" subtitle="A carregar..." />;

  return (
    <PageShell title="Ordens de Compra" subtitle="Consulta e acompanha requisições" alert={mensagem} alertType={tipoMensagem} wide>
      <div className="flex flex-wrap items-end gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <FormField label="Status" className="sm:flex-col sm:items-start">
          <select className={selectClass} value={filtroStatus} onChange={(e) => setFiltroStatus(e.target.value)}>
            <option value="">Todos</option>
            {statusUnicos.map((s) => <option key={s} value={s}>{getStatusLabel(s)}</option>)}
          </select>
        </FormField>
        <FormField label="Departamento" className="sm:flex-col sm:items-start">
          <select className={selectClass} value={filtroDepartamento} onChange={(e) => setFiltroDepartamento(e.target.value)}>
            <option value="">Todos</option>
            {departamentos.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
        </FormField>
        <FormField label="Data" className="sm:flex-col sm:items-start">
          <input type="date" className={inputClass} value={filtroData} onChange={(e) => setFiltroData(e.target.value)} />
        </FormField>
        {can(role, "createOrder") && (
          <Link to="/procurement/orders/new"><Button>+ Nova compra</Button></Link>
        )}
      </div>

      {filtradas.length === 0 ? (
        <p className="py-12 text-center text-sm text-slate-500 italic">Nenhuma ordem encontrada.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-slate-50 text-left text-slate-600">
                <th className="px-4 py-3 font-semibold">ID</th>
                <th className="px-4 py-3 font-semibold">Departamento</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold">Total</th>
                <th className="px-4 py-3 font-semibold">Data</th>
                <th className="px-4 py-3 font-semibold">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtradas.map((ordem) => {
                const cotExtra = ordem.status === "AGUARDANDO_COTACOES" && cotacoesMap[ordem.id] !== undefined
                  ? `${cotacoesMap[ordem.id]}/3` : undefined;
                return (
                  <tr key={ordem.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium">PO-{String(ordem.numero || ordem.id).slice(-6).padStart(6, "0")}</td>
                    <td className="px-4 py-3">{mapaDept[ordem.departamento_id] || `Dept. ${ordem.departamento_id}`}</td>
                    <td className="px-4 py-3"><StatusBadge status={ordem.status} extra={cotExtra} /></td>
                    <td className="px-4 py-3">{formatarMoeda(ordem.valor_total)}</td>
                    <td className="px-4 py-3">{formatarData(ordem.created_at)}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Link to={`/procurement/orders/${ordem.id}`}>
                          <Button variant="secondary" className="px-2 py-1 text-xs"><EyeIcon className="h-4 w-4" /> Ver</Button>
                        </Link>
                        {ordem.status === "RASCUNHO" && can(role, "editOrder") && (
                          <Link to={`/procurement/orders/${ordem.id}/edit`}>
                            <Button variant="ghost" className="px-2 py-1 text-xs"><PencilSquareIcon className="h-4 w-4" /></Button>
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-right text-sm text-slate-500">{filtradas.length} de {ordens.length} ordens</p>
    </PageShell>
  );
}
