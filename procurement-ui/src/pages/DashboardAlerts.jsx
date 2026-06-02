import { useState, useEffect } from "react";
import { apiUrl } from "../config/api";

function formatarData(dataStr) {
    if (!dataStr) return "—";
    const data = new Date(dataStr);
    return data.toLocaleDateString("pt-MZ", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    });
}

function obterStatusStock(item) {
    const qtd = Number(item.quantidade_atual) || 0;
    const min = Number(item.quantidade_minima) || 0;
    const max = item.quantidade_maxima != null ? Number(item.quantidade_maxima) : null;

    if (qtd <= min) {
        return { rotulo: "Crítico", icone: "🔴", classe: "stock-critico" };
    }
    if (max != null && qtd > max) {
        return { rotulo: "Alto", icone: "🟡", classe: "stock-alto" };
    }
    return { rotulo: "OK", icone: "🟢", classe: "stock-ok" };
}

function encontrarArtigo(artigos, artigoId) {
    for (let i = 0; i < artigos.length; i++) {
        if (artigos[i].id === artigoId) return artigos[i];
    }
    return null;
}

function formatarTextoAlerta(alerta, artigos) {
    const artigo = encontrarArtigo(artigos, alerta.artigo_id);
    const nome = alerta.nome || artigo?.nome || artigo?.codigo || "Artigo";
    const qtd = Number(artigo?.quantidade_atual) || 0;
    const min = Number(artigo?.quantidade_minima) || 0;
    const max = artigo?.quantidade_maxima != null ? Number(artigo.quantidade_maxima) : null;

    if (alerta.tipo_alerta === "STOCK_CRITICO") {
        return `${nome}: STOCK CRÍTICO (${qtd} unidades, mín: ${min})`;
    }
    if (alerta.tipo_alerta === "REABASTECIMENTO_NECESSARIO") {
        return `${nome}: REABASTECIMENTO NECESSÁRIO`;
    }
    if (alerta.tipo_alerta === "ACIMA_MAXIMO" || (max != null && qtd > max)) {
        return `${nome}: ACIMA MÁXIMO (${qtd} unidades, máx: ${max})`;
    }
    const tipo = (alerta.tipo_alerta || "").replace(/_/g, " ");
    return `${nome}: ${tipo}`;
}

async function carregarTransacoesRecentes(artigos, limite) {
    const pedidos = artigos.map(function (artigo) {
        return fetch(apiUrl(`/warehouse/items/${artigo.id}`))
            .then(function (res) {
                if (!res.ok) return null;
                return res.json();
            })
            .catch(function () {
                return null;
            });
    });

    const detalhes = await Promise.all(pedidos);
    const todas = [];

    detalhes.forEach(function (detalhe) {
        if (!detalhe || !detalhe.transactions) return;
        detalhe.transactions.forEach(function (tx) {
            todas.push({
                ...tx,
                nome: detalhe.nome,
                codigo: detalhe.codigo,
            });
        });
    });

    todas.sort(function (a, b) {
        return new Date(b.data_movimento) - new Date(a.data_movimento);
    });

    return todas.slice(0, limite);
}

export default function DashboardAlerts() {
    const [alertas, setAlertas] = useState([]);
    const [artigos, setArtigos] = useState([]);
    const [transacoes, setTransacoes] = useState([]);
    const [loading, setLoading] = useState(true);
    const [mensagem, setMensagem] = useState("");
    const [tipoMensagem, setTipoMensagem] = useState("");

    useEffect(function () {
        async function carregar() {
            try {
                setLoading(true);
                setMensagem("");

                const [resAlertas, resArtigos] = await Promise.all([
                    fetch(apiUrl("/warehouse/alerts")),
                    fetch(apiUrl("/warehouse/items")),
                ]);

                if (!resAlertas.ok || !resArtigos.ok) {
                    throw new Error("Falha ao carregar dados do armazém");
                }

                const [dadosAlertas, dadosArtigos] = await Promise.all([
                    resAlertas.json(),
                    resArtigos.json(),
                ]);

                const dadosTransacoes = await carregarTransacoesRecentes(dadosArtigos, 10);

                setAlertas(dadosAlertas);
                setArtigos(dadosArtigos);
                setTransacoes(dadosTransacoes);
            } catch {
                setMensagem("Não foi possível carregar o armazém. Verifica se a API está activa.");
                setTipoMensagem("erro");
            } finally {
                setLoading(false);
            }
        }

        carregar();
    }, []);

    return (
        <div className="painel-armazem">
            <div className="form-cabecalho-fixo painel-armazem-cabecalho">
                <h1 className="form-titulo">Armazém — Visão Geral</h1>
                {mensagem !== "" && (
                    <p className={`form-mensagem ${tipoMensagem}`}>{mensagem}</p>
                )}
            </div>

            {loading && <p className="info-carga">A carregar dados do armazém...</p>}

            {!loading && mensagem === "" && (
                <>
                    <section className="secao-armazem">
                        <h2 className="secao-armazem-titulo">
                            <span className="secao-icone">🔴</span>
                            Alertas ({alertas.length})
                        </h2>
                        {alertas.length === 0 ? (
                            <p className="armazem-vazio">Sem alertas activos.</p>
                        ) : (
                            <ul className="lista-alertas">
                                {alertas.map(function (alerta) {
                                    return (
                                        <li key={alerta.id} className="alerta-item">
                                            {formatarTextoAlerta(alerta, artigos)}
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </section>

                    <section className="secao-armazem">
                        <h2 className="secao-armazem-titulo">
                            <span className="secao-icone">📊</span>
                            Stock actual
                        </h2>
                        <div className="tabela-wrapper">
                            <table className="tabela-armazem">
                                <thead>
                                    <tr>
                                        <th>Código</th>
                                        <th>Nome</th>
                                        <th>Qtd</th>
                                        <th>Min/Máx</th>
                                        <th>Status</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {artigos.map(function (item) {
                                        const status = obterStatusStock(item);
                                        const min = item.quantidade_minima ?? "—";
                                        const max = item.quantidade_maxima ?? "—";
                                        return (
                                            <tr key={item.id}>
                                                <td>{item.codigo}</td>
                                                <td>{item.nome}</td>
                                                <td>{item.quantidade_atual ?? 0}</td>
                                                <td>
                                                    {min}/{max}
                                                </td>
                                                <td>
                                                    <span className={`stock-badge ${status.classe}`}>
                                                        {status.icone} {status.rotulo}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </section>

                    <section className="secao-armazem">
                        <h2 className="secao-armazem-titulo">
                            <span className="secao-icone">📋</span>
                            Últimas transacções
                        </h2>
                        {transacoes.length === 0 ? (
                            <p className="armazem-vazio">Sem transacções registadas.</p>
                        ) : (
                            <div className="tabela-wrapper">
                                <table className="tabela-armazem">
                                    <thead>
                                        <tr>
                                            <th>Data</th>
                                            <th>Tipo</th>
                                            <th>Artigo</th>
                                            <th>Qtd</th>
                                            <th>Referência</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {transacoes.map(function (tx) {
                                            return (
                                                <tr key={tx.id}>
                                                    <td>{formatarData(tx.data_movimento)}</td>
                                                    <td>
                                                        <span
                                                            className={
                                                                tx.tipo_movimento === "ENTRADA"
                                                                    ? "tx-entrada"
                                                                    : "tx-saida"
                                                            }
                                                        >
                                                            {tx.tipo_movimento}
                                                        </span>
                                                    </td>
                                                    <td>{tx.nome || tx.codigo}</td>
                                                    <td>{tx.quantidade}</td>
                                                    <td>{tx.referencia_documento || "—"}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}
        </div>
    );
}
