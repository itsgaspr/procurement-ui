import { useState, useEffect } from "react";
import { apiUrl } from "../config/api";

function formatarMoeda(valor) {
    return new Intl.NumberFormat("pt-MZ", {
        style: "currency",
        currency: "MZN",
    }).format(valor || 0);
}

export default function CompareQuotations() {
    const [cotacoes, setCotacoes] = useState([]);
    const [seleccoes, setSeleccoes] = useState({});
    const [loading, setLoading] = useState(true);
    const [mensagem, setMensagem] = useState("");
    const [tipoMensagem, setTipoMensagem] = useState("");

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
                
                // Extrai ID da ordem da URL
                const pathname = window.location.pathname;
                const partes = pathname.split("/").filter(p => p);
                const indiceOrders = partes.indexOf("orders");
                const ordenId = indiceOrders >= 0 && indiceOrders < partes.length - 1 
                    ? partes[indiceOrders + 1] 
                    : "1"; // Default para testes

                console.log("A buscar cotações da ordem:", ordenId);

                const res = await fetch(apiUrl(`/procurement/orders/${ordenId}/quotations`));

                if (!res.ok) {
                    console.error("Erro na resposta:", res.status);
                    mostrarMensagem("Falha ao carregar cotações.", "erro");
                    return;
                }

                const dados = await res.json();
                console.log("Cotações carregadas:", dados);

                setCotacoes(dados);

                // Inicializa seleções vazias
                const inicialSeleccoes = {};
                if (dados.length > 0 && dados[0].items) {
                    dados[0].items.forEach((item) => {
                        inicialSeleccoes[item.ordem_item_id] = null;
                    });
                }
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

    function seleccionarCotacao(ordemItemId, cotacaoId) {
        setSeleccoes({
            ...seleccoes,
            [ordemItemId]: cotacaoId,
        });
    }

    // Agrupa items por ordem_item_id
    function obterItemsAgrupadosPorOrdemItem() {
        if (cotacoes.length === 0) return new Map();

        const grupos = new Map();

        cotacoes.forEach((cotacao) => {
            cotacao.items.forEach((item) => {
                if (!grupos.has(item.ordem_item_id)) {
                    grupos.set(item.ordem_item_id, []);
                }
                grupos.get(item.ordem_item_id).push({
                    ...item,
                    fornecedor_id: cotacao.fornecedor_id,
                    prazo_entrega_dias: cotacao.prazo_entrega_dias,
                    condicoes_pagamento: cotacao.condicoes_pagamento,
                    cotacao_id: cotacao.id,
                });
            });
        });

        return grupos;
    }

    function calcularTotal(item) {
        const preco = Number(item.preco_unitario) || 0;
        const qtd = Number(item.quantidade) || 1;
        const iva = item.iva_aplicado ? 1 + (Number(item.iva_percentagem) || 0) / 100 : 1;
        return preco * qtd * iva;
    }

    function calcularTotalGeral() {
        let total = 0;
        const grupos = obterItemsAgrupadosPorOrdemItem();

        grupos.forEach((items) => {
            if (items.length > 0) {
                const itemSelecionado = items.find(
                    (it) => it.cotacao_id === seleccoes[items[0].ordem_item_id]
                );
                if (itemSelecionado) {
                    total += calcularTotal(itemSelecionado);
                }
            }
        });

        return total;
    }

    function salvarSeleccao() {
        const todasSeleccionadas = Object.values(seleccoes).every(
            (s) => s !== null
        );
        if (!todasSeleccionadas) {
            mostrarMensagem("Selecciona uma cotação para cada item.", "erro");
            return;
        }

        const selections = [];
        Object.entries(seleccoes).forEach(([itemId, cotacaoId]) => {
            if (cotacaoId !== null) {
                selections.push({
                    orderItemId: Number(itemId),
                    quotationId: cotacaoId,
                });
            }
        });

        console.log("Seleção guardada:", selections);
        mostrarMensagem("✓ Seleção guardada com sucesso!", "sucesso");

        // TODO: Quando o backend implementar PUT /procurement/orders/:id/quotations/select
        // descomentar o código abaixo:
        /*
        try {
            setLoading(true);
            const ordenId = "1";
            const resposta = await fetch(
                apiUrl(`/procurement/orders/${ordenId}/quotations/select`),
                {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ selections }),
                }
            );

            if (resposta.ok) {
                mostrarMensagem("Salvo no backend!", "sucesso");
            }
        } finally {
            setLoading(false);
        }
        */
    }

    if (loading) {
        return (
            <div className="form">
                <p className="info-carga">A carregar cotações...</p>
            </div>
        );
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

    const gruposItems = obterItemsAgrupadosPorOrdemItem();
    const primeiroItem = Array.from(gruposItems.values())[0][0];
    const numeroPO = primeiroItem?.ordem_id || "???";

    return (
        <div className="form">
            <div className="form-cabecalho-fixo">
                <h1 className="form-titulo">Comparação de Cotações — PO-{numeroPO}</h1>
                {mensagem !== "" && (
                    <p className={`form-mensagem ${tipoMensagem}`}>{mensagem}</p>
                )}
            </div>

            {/* Tabela de comparação por item */}
            <div className="secao-itens">
                {Array.from(gruposItems.entries()).map(([ordemItemId, items], idx) => {
                    if (items.length === 0) return null;

                    return (
                        <div key={ordemItemId} className="item-comparacao">
                            <h3 className="item-comparacao-titulo">
                                Item {idx + 1}: {items[0].descricao} ({items[0].quantidade} un.)
                            </h3>

                            <div className="comparacao-grid">
                                {items.map((item, cidx) => {
                                    const isSeleccionada = seleccoes[ordemItemId] === item.cotacao_id;
                                    const totalItem = calcularTotal(item);

                                    return (
                                        <div
                                            key={`${ordemItemId}-${cidx}`}
                                            className={`card-cotacao ${
                                                isSeleccionada ? "seleccionada" : ""
                                            }`}
                                        >
                                            <div className="card-cabecalho">
                                                <h4 className="fornecedor-nome">
                                                    Fornecedor {String.fromCharCode(65 + cidx)}
                                                </h4>
                                            </div>

                                            <div className="card-detalhes">
                                                <div className="detalhe-linha">
                                                    <span className="detalhe-label">
                                                        Preço unit:
                                                    </span>
                                                    <span className="detalhe-valor">
                                                        {formatarMoeda(item.preco_unitario)}
                                                    </span>
                                                </div>

                                                <div className="detalhe-linha">
                                                    <span className="detalhe-label">
                                                        Total:
                                                    </span>
                                                    <span className="detalhe-valor detalhe-destaque">
                                                        {formatarMoeda(totalItem)}
                                                    </span>
                                                </div>

                                                <div className="detalhe-linha">
                                                    <span className="detalhe-label">
                                                        Entrega:
                                                    </span>
                                                    <span className="detalhe-valor">
                                                        {item.prazo_entrega_dias || "—"} dias
                                                    </span>
                                                </div>

                                                <div className="detalhe-linha">
                                                    <span className="detalhe-label">
                                                        Termos:
                                                    </span>
                                                    <span className="detalhe-valor">
                                                        {item.condicoes_pagamento || "—"}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* PDF/Imagem */}
                                            <div className="card-pdf">
                                                <span className="pdf-icone">📄</span>
                                                <div className="pdf-botoes">
                                                    <button className="btn-pdf">
                                                        Ver
                                                    </button>
                                                    <button className="btn-pdf">
                                                        Baixar
                                                    </button>
                                                </div>
                                            </div>

                                            {/* Botão de seleção */}
                                            <button
                                                className={`btn-seleccionar ${
                                                    isSeleccionada ? "seleccionado" : ""
                                                }`}
                                                onClick={() =>
                                                    seleccionarCotacao(ordemItemId, item.cotacao_id)
                                                }
                                            >
                                                {isSeleccionada ? "✓ SELECIONADO" : "SELECIONAR"}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* Rodapé */}
            <div className="rodape">
                <p>
                    Total estimado:{" "}
                    <strong>{formatarMoeda(calcularTotalGeral())}</strong>
                </p>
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