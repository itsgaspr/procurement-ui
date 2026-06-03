import { useState, useEffect } from "react";
import { apiUrl } from "../config/api";

function formatarMoeda(valor) {
    return new Intl.NumberFormat("pt-MZ", {
        style: "currency",
        currency: "MZN",
    }).format(valor || 0);
}

export default function CompareQuotations() {
    // Array de cotações: [{ id, fornecedor_id, prazo_entrega_dias, items: [...] }]
    const [cotacoes, setCotacoes] = useState([]);
    // { [ordem_item_id]: { cotacaoId, cotacaoItemId } }
    const [seleccoes, setSeleccoes] = useState({});
    const [loading, setLoading] = useState(true);
    const [mensagem, setMensagem] = useState("");
    const [tipoMensagem, setTipoMensagem] = useState("");

    function mostrarMensagem(texto, tipo) {
        setMensagem(texto);
        setTipoMensagem(tipo);
        setTimeout(() => { setMensagem(""); setTipoMensagem(""); }, 4000);
    }

    function extrairOrdenId() {
        const partes = window.location.pathname.split("/").filter(p => p);
        const idx = partes.indexOf("orders");
        return idx >= 0 && idx < partes.length - 1 ? partes[idx + 1] : "1";
    }

    useEffect(() => {
        async function carregar() {
            try {
                setLoading(true);
                const ordenId = extrairOrdenId();
                console.log("A buscar cotações da ordem:", ordenId);

                const res = await fetch(apiUrl(`/procurement/orders/${ordenId}/quotations`));
                if (!res.ok) {
                    mostrarMensagem("Falha ao carregar cotações.", "erro");
                    return;
                }

                const dados = await res.json(); // array de cotações
                console.log("Cotações carregadas:", dados);
                setCotacoes(dados);

                // Inicializa selecções — pré-selecciona se já houver selecionado = true
                const inicialSeleccoes = {};
                dados.forEach((cotacao) => {
                    cotacao.items.forEach((item) => {
                        if (!inicialSeleccoes[item.ordem_item_id] && item.selecionado) {
                            inicialSeleccoes[item.ordem_item_id] = {
                                cotacaoId: cotacao.id,
                                cotacaoItemId: item.id,
                            };
                        } else if (inicialSeleccoes[item.ordem_item_id] === undefined) {
                            inicialSeleccoes[item.ordem_item_id] = null;
                        }
                    });
                });
                setSeleccoes(inicialSeleccoes);
            } catch (erro) {
                console.error("Erro ao carregar:", erro);
                mostrarMensagem("Sem ligação à internet.", "erro");
            } finally {
                setLoading(false);
            }
        }
        carregar();
    }, []);

    function seleccionarCotacao(ordemItemId, cotacaoId, cotacaoItemId) {
        setSeleccoes({ ...seleccoes, [ordemItemId]: { cotacaoId, cotacaoItemId } });
    }

    // Agrupa por ordem_item_id → { [id]: [{ ...item, cotacaoId, prazo_entrega_dias, condicoes_pagamento, fornecedor_id }] }
    function obterGrupos() {
        const grupos = new Map();
        cotacoes.forEach((cotacao) => {
            cotacao.items.forEach((item) => {
                if (!grupos.has(item.ordem_item_id)) {
                    grupos.set(item.ordem_item_id, []);
                }
                grupos.get(item.ordem_item_id).push({
                    ...item,
                    cotacaoId:            cotacao.id,
                    prazo_entrega_dias:   cotacao.prazo_entrega_dias,
                    condicoes_pagamento:  cotacao.condicoes_pagamento,
                    fornecedor_id:        cotacao.fornecedor_id,
                });
            });
        });
        return grupos;
    }

    function calcularTotal(item) {
        const preco = Number(item.preco_unitario) || 0;
        const qtd   = Number(item.quantidade) || 1;
        const iva   = item.iva_aplicado ? 1 + (Number(item.iva_percentagem) || 0) / 100 : 1;
        return preco * qtd * iva;
    }

    function calcularTotalGeral() {
        let total = 0;
        obterGrupos().forEach((items, ordemItemId) => {
            const sel = seleccoes[ordemItemId];
            if (sel) {
                const item = items.find(i => i.cotacaoId === sel.cotacaoId && i.id === sel.cotacaoItemId);
                if (item) total += calcularTotal(item);
            }
        });
        return total;
    }

    async function salvarSeleccao() {
        const grupos = obterGrupos();
        const todasSeleccionadas = Array.from(grupos.keys()).every(id => seleccoes[id] != null);
        if (!todasSeleccionadas) {
            mostrarMensagem("Selecciona uma cotação para cada item.", "erro");
            return;
        }

        const selections = Object.entries(seleccoes).map(([itemId, sel]) => ({
            orderItemId:     Number(itemId),
            quotationId:     sel.cotacaoId,
            quotationItemId: sel.cotacaoItemId,
        }));

        try {
            setLoading(true);
            const ordenId = extrairOrdenId();
            const resposta = await fetch(
                apiUrl(`/procurement/orders/${ordenId}/quotations/select`),
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ selections }),
                }
            );

            if (resposta.ok) {
                mostrarMensagem("✓ Seleção guardada com sucesso!", "sucesso");
            } else {
                const erro = await resposta.json();
                // mostrarMensagem(erro.message || "Erro ao guardar.", "erro");
            }
        } catch (err) {
            console.error("Erro ao salvar:", err);
            mostrarMensagem("Sem ligação à internet.", "erro");
        } finally {
            setLoading(false);
        }
    }

    if (loading) {
        return <div className="form"><p className="info-carga">A carregar cotações...</p></div>;
    }

    if (cotacoes.length === 0) {
        return (
            <div className="form">
                <div className="form-cabecalho-fixo">
                    <h1 className="form-titulo">Comparação de Cotações</h1>
                    <p className="form-mensagem erro">Nenhuma cotação encontrada.</p>
                </div>
            </div>
        );
    }

    const grupos = obterGrupos();
    const numeroPO = cotacoes[0]?.ordem_id || "???";

    return (
        <div className="form">
            <div className="form-cabecalho-fixo">
                <h1 className="form-titulo">Comparação de Cotações — PO-{numeroPO}</h1>
                {mensagem !== "" && (
                    <p className={`form-mensagem ${tipoMensagem}`}>{mensagem}</p>
                )}
            </div>

            <div className="secao-itens">
                {Array.from(grupos.entries()).map(([ordemItemId, items], idx) => (
                    <div key={ordemItemId} className="item-comparacao">
                        <h3 className="item-comparacao-titulo">
                            Item {idx + 1}: {items[0].descricao} ({items[0].quantidade} un.)
                        </h3>

                        <div className="comparacao-grid">
                            {items.map((item, cidx) => {
                                const sel = seleccoes[ordemItemId];
                                const isSeleccionada = sel?.cotacaoId === item.cotacaoId && sel?.cotacaoItemId === item.id;
                                const totalItem = calcularTotal(item);

                                return (
                                    <div
                                        key={item.id}
                                        className={`card-cotacao ${isSeleccionada ? "seleccionada" : ""}`}
                                    >
                                        <div className="card-cabecalho">
                                            <h4 className="fornecedor-nome">
                                                Fornecedor {String.fromCharCode(65 + cidx)}
                                            </h4>
                                        </div>

                                        <div className="card-detalhes">
                                            <div className="detalhe-linha">
                                                <span className="detalhe-label">Preço unit:</span>
                                                <span className="detalhe-valor">{formatarMoeda(item.preco_unitario)}</span>
                                            </div>
                                            <div className="detalhe-linha">
                                                <span className="detalhe-label">Total:</span>
                                                <span className="detalhe-valor detalhe-destaque">{formatarMoeda(totalItem)}</span>
                                            </div>
                                            <div className="detalhe-linha">
                                                <span className="detalhe-label">Entrega:</span>
                                                <span className="detalhe-valor">{item.prazo_entrega_dias || "—"} dias</span>
                                            </div>
                                            <div className="detalhe-linha">
                                                <span className="detalhe-label">Termos:</span>
                                                <span className="detalhe-valor">{item.condicoes_pagamento || "—"}</span>
                                            </div>
                                        </div>

                                        <div className="card-pdf">
                                            <span className="pdf-icone">📄</span>
                                            <div className="pdf-botoes">
                                                <button
                                                    className="btn-pdf"
                                                    disabled={!item.file_url}
                                                    onClick={() => item.file_url && window.open(item.file_url, "_blank")}
                                                >
                                                    Ver
                                                </button>
                                                <button
                                                    className="btn-pdf"
                                                    disabled={!item.file_url}
                                                    onClick={() => {
                                                        if (item.file_url) {
                                                            const a = document.createElement("a");
                                                            a.href = item.file_url;
                                                            a.download = item.file_name || "cotacao";
                                                            a.click();
                                                        }
                                                    }}
                                                >
                                                    Baixar
                                                </button>
                                            </div>
                                        </div>

                                        <button
                                            className={`btn-seleccionar ${isSeleccionada ? "seleccionado" : ""}`}
                                            onClick={() => seleccionarCotacao(ordemItemId, item.cotacaoId, item.id)}
                                        >
                                            {isSeleccionada ? "✓ SELECIONADO" : "SELECIONAR"}
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ))}
            </div>

            <div className="rodape">
                <p>Total estimado: <strong>{formatarMoeda(calcularTotalGeral())}</strong></p>
                <div className="botoes">
                    <button className="btn-rascunho">Voltar</button>
                    <button className="btn-submeter" onClick={salvarSeleccao} disabled={loading}>
                        Salvar Seleção
                    </button>
                </div>
            </div>
        </div>
    );
}