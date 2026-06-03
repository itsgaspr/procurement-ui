import { useState, useEffect } from "react";
import { apiUrl } from "../config/api";

function formatarMoeda(valor) {
    return new Intl.NumberFormat("pt-MZ", {
        style: "currency",
        currency: "MZN",
    }).format(valor || 0);
}

function formatarData(dataStr) {
    if (!dataStr) return "—";
    const data = new Date(dataStr);
    return data.toLocaleDateString("pt-MZ", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    });
}

function obterStatusInfo(status) {
    const statusMap = {
        RASCUNHO: { icone: "📝", label: "Rascunho", classe: "status-rascunho" },
        SUBMETIDA: { icone: "📤", label: "Submetida", classe: "status-submetida" },
        AGUARDANDO_COTACOES: { icone: "⏳", label: "Aguardando Cotações", classe: "status-aguardando" },
        APROVADA_PROCUREMENT: { icone: "✅", label: "Aprovada Procurement", classe: "status-aprovada" },
        APROVADA_ADMIN: { icone: "🔏", label: "Aprovada Admin", classe: "status-aprovada" },
        APROVADA_CONTABILIDADE: { icone: "💰", label: "Aprovada Contabilidade", classe: "status-aprovada" },
        ENVIADA: { icone: "🚚", label: "Enviada", classe: "status-enviada" },
        PARCIALMENTE_RECEBIDA: { icone: "📦", label: "Parcialmente Recebida", classe: "status-recebendo" },
        RECEBIDA: { icone: "✓", label: "Recebida", classe: "status-recebida" },
        PAGO: { icone: "💳", label: "Pago", classe: "status-pago" },
        FECHADA: { icone: "✅", label: "Fechada", classe: "status-fechada" },
        CANCELADA: { icone: "❌", label: "Cancelada", classe: "status-cancelada" },
    };
    return statusMap[status] || { icone: "?", label: status, classe: "status-desconhecido" };
}

export default function ListOrders() {
    const [ordens, setOrdens] = useState([]);
    const [loading, setLoading] = useState(true);
    const [mensagem, setMensagem] = useState("");
    const [tipoMensagem, setTipoMensagem] = useState("");

    // Filtros
    const [filtroStatus, setFiltroStatus] = useState("");
    const [filtroDepartamento, setFiltroDepartamento] = useState("");
    const [filtroData, setFiltroData] = useState("");

    // Dados para dropdowns
    const [departamentos, setDepartamentos] = useState([]);
    const [statusUnicos, setStatusUnicos] = useState([]);
    const [mapaDeptIdNome, setMapaDeptIdNome] = useState({});

    function mostrarMensagem(texto, tipo) {
        setMensagem(texto);
        setTipoMensagem(tipo);
        setTimeout(() => {
            setMensagem("");
            setTipoMensagem("");
        }, 4000);
    }

    useEffect(() => {
        async function carregar() {
            try {
                setLoading(true);

                // Carrega departamentos
                let deptsList = [];
                try {
                    const resDepts = await fetch(apiUrl("/departamentos"));
                    if (resDepts.ok) {
                        deptsList = await resDepts.json();
                    }
                } catch {
                    console.log("Endpoint /departamentos não disponível");
                }

                const res = await fetch(apiUrl("/procurement/orders"));

                if (!res.ok) {
                    console.error("Erro na resposta:", res.status);
                    mostrarMensagem("Falha ao carregar ordens.", "erro");
                    return;
                }

                const dados = await res.json();
                console.log("Ordens carregadas:", dados);

                setOrdens(dados);

                // Cria mapa de departamento_id para nome
                const mapa = {};
                deptsList.forEach((dept) => {
                    mapa[dept.id] = dept.nome;
                });
                setMapaDeptIdNome(mapa);

                // Extrai departamentos_id únicos das ordens
                const deptIds = [...new Set(dados.map((o) => o.departamento_id))].filter(Boolean);
                const deptComNome = deptIds.map((id) => ({
                    id,
                    nome: mapa[id] || `Dept. ${id}`,
                }));
                setDepartamentos(deptComNome);

                // Extrai status únicos
                const statuses = [...new Set(dados.map((o) => o.status))].filter(Boolean);
                setStatusUnicos(statuses.sort());
            } catch (erro) {
                console.error("Erro ao carregar:", erro);
                mostrarMensagem("Sem ligação à internet.", "erro");
            } finally {
                setLoading(false);
            }
        }

        carregar();
    }, []);

    function aplicarFiltros() {
        let resultado = ordens;

        if (filtroStatus) {
            resultado = resultado.filter((o) => o.status === filtroStatus);
        }

        if (filtroDepartamento) {
            resultado = resultado.filter((o) => String(o.departamento_id) === filtroDepartamento);
        }

        if (filtroData) {
            resultado = resultado.filter((o) => {
                const dataPedido = new Date(o.created_at).toISOString().split("T")[0];
                return dataPedido === filtroData;
            });
        }

        return resultado;
    }

    const ordensFiltradas = aplicarFiltros();

    if (loading) {
        return (
            <div className="painel-armazem">
                <p className="info-carga">A carregar ordens...</p>
            </div>
        );
    }

    return (
        <div className="painel-armazem">
            <div className="form-cabecalho-fixo painel-armazem-cabecalho">
                <h1 className="form-titulo">Ordens de Compra</h1>
                {mensagem !== "" && (
                    <p className={`form-mensagem ${tipoMensagem}`}>{mensagem}</p>
                )}
            </div>

            {/* Filtros */}
            <div className="secao-filtros">
                <div className="campo filtro">
                    <label>Status</label>
                    <select
                        value={filtroStatus}
                        onChange={(e) => setFiltroStatus(e.target.value)}
                    >
                        <option value="">-- Todos --</option>
                        {statusUnicos.map((status) => (
                            <option key={status} value={status}>
                                {obterStatusInfo(status).label}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="campo filtro">
                    <label>Departamento</label>
                    <select
                        value={filtroDepartamento}
                        onChange={(e) => setFiltroDepartamento(e.target.value)}
                    >
                        <option value="">-- Todos --</option>
                        {departamentos.map((dept) => (
                            <option key={dept.id} value={dept.id}>
                                {dept.nome}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="campo filtro">
                    <label>Data</label>
                    <input
                        type="date"
                        value={filtroData}
                        onChange={(e) => setFiltroData(e.target.value)}
                    />
                </div>
            </div>

            {/* Tabela */}
            {ordensFiltradas.length === 0 ? (
                <p className="armazem-vazio">Nenhuma ordem encontrada com estes filtros.</p>
            ) : (
                <div className="tabela-wrapper">
                    <table className="tabela-armazem">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Departamento</th>
                                <th>Status</th>
                                <th>Total</th>
                                <th>Data</th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody>
                            {ordensFiltradas.map((ordem) => {
                                const statusInfo = obterStatusInfo(ordem.status);
                                return (
                                    <tr key={ordem.id}>
                                        <td>
                                            <strong>PO-{String(ordem.numero).padStart(6, "0")}</strong>
                                        </td>
                                        <td>{mapaDeptIdNome[ordem.departamento_id] || `Dept. ${ordem.departamento_id}`}</td>
                                        <td>
                                            <span className={`status-badge ${statusInfo.classe}`}>
                                                {statusInfo.icone} {statusInfo.label}
                                            </span>
                                        </td>
                                        <td>{formatarMoeda(ordem.valor_total)}</td>
                                        <td>{formatarData(ordem.created_at)}</td>
                                        <td>
                                            <div className="acoes-botoes">
                                                <button className="btn-acao btn-ver">Ver</button>
                                                <button className="btn-acao btn-menu">⋮</button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            <p className="tabela-info">
                {ordensFiltradas.length} de {ordens.length} ordens
            </p>
        </div>
    );
}