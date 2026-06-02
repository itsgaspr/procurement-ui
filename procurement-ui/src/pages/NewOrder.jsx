import { useState, useEffect } from "react";
import { apiUrl } from "../config/api";


export default function NewOrder() {

    const [departamentos, setDepartamentos] = useState([]);
    const [departamento_id, setDepartamento_id] = useState("");
    const [data_entrega_esperada, setData_entrega_esperada] = useState("");
    const [observacoes, setObservacoes] = useState("");
    const [items, setItems] = useState([
        {
            id: 1,
            descricao: "",
            quantidade: 1,
            preco_unitario: 0,
            iva_aplicado: false,
        },
    ]);
    const [loading, setLoading] = useState(false);
    const [mensagem, setMensagem] = useState("");
    const [tipoMensagem, setTipoMensagem] = useState("");

    function mostrarMensagem(texto, tipo) {
        setMensagem(texto);
        setTipoMensagem(tipo);
        setTimeout(() => {
            setMensagem("");
            setTipoMensagem("");
        }, 3000);
    }

    useEffect(function () {
        const departamentosMock = [
            { id: 1, nome: "Oficina" },
            { id: 2, nome: "RH" },
            { id: 3, nome: "Administrativo" },
            { id: 4, nome: "Operações" },
        ];
        
        fetch("/departamentos")
            .then(function (res) { return res.json(); })
            .then(function (data) { setDepartamentos(data); })
            .catch(function () { setDepartamentos(departamentosMock); });
    }, []);

    function adicionarItem() {
        const novoItem = {
            id: items.length + 1,
            descricao: "",
            quantidade: 1,
            preco_unitario: 0,
            iva_aplicado: false,
        };
        const novaLista = [...items, novoItem];
        setItems(novaLista);
    }

    function removerItem(id) {
        const novaLista = [];
        for (let i = 0; i < items.length; i++) {
            if (items[i].id !== id) {
                novaLista.push(items[i]);
            }
        }
        setItems(novaLista);
    }

    function actualizarItem(id, campo, valor) {
        const novaLista = [];
        for (let i = 0; i < items.length; i++) {
            if (items[i].id === id) {
                const itemActualizado = {
                    id: items[i].id,
                    descricao: items[i].descricao,
                    quantidade: items[i].quantidade,
                    preco_unitario: items[i].preco_unitario,
                    iva_aplicado: items[i].iva_aplicado,
                };
                itemActualizado[campo] = valor;
                novaLista.push(itemActualizado);
            } else {
                novaLista.push(items[i]);
            }
        }
        setItems(novaLista);
    }

    function calcularTotal() {
        let total = 0;
        for (let i = 0; i < items.length; i++) {
            const subtotal = items[i].quantidade * items[i].preco_unitario;
            if (items[i].iva_aplicado) {
                total = total + subtotal * 1.17;
            } else {
                total = total + subtotal;
            }
        }
        return total.toFixed(2);
    }

    async function submeter() {
        if (departamento_id === "") { mostrarMensagem("Selecciona um departamento.", "erro"); return; }
        if (data_entrega_esperada === "") { mostrarMensagem("Preenche a data de entrega.", "erro"); return; }
        for (let i = 0; i < items.length; i++) {
            if (items[i].descricao === "") { mostrarMensagem("Todos os itens precisam de uma descrição.", "erro"); return; }
        }

        const body = {
            departamento_id: Number(departamento_id),
            data_entrega_esperada: new Date(data_entrega_esperada).toISOString(),
            observacoes: observacoes,
            items: [],
        };
        for (let i = 0; i < items.length; i++) {
            body.items.push({
                descricao: items[i].descricao,
                quantidade: Number(items[i].quantidade),
                preco_unitario: Number(items[i].preco_unitario),
                iva_aplicado: items[i].iva_aplicado,
            });
        }

        try {
            setMensagem("");
            setTipoMensagem("");
            setLoading(true);
            const resposta = await fetch(apiUrl("/procurement/orders"), {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            if (resposta.ok) {
                mostrarMensagem("Requisição submetida com sucesso!", "sucesso");
            } else {
                mostrarMensagem("Erro ao submeter. Tenta novamente.", "erro");
            }
        } catch (e) {
            console.log(`ERRRRROOOOO: ${e}`)
            mostrarMensagem("Sem ligação à internet.", "erro");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="form">

            <div className="form-cabecalho-fixo">
                <h1 className="form-titulo">
                    Nova Requisição de Compra
                </h1>
                {mensagem !== "" && (
                    <p className={`form-mensagem ${tipoMensagem}`}>{mensagem}</p>
                )}
            </div>

            {/* Cabeçalho do formulário */}
            <div className="campo">
                <label>Departamento</label>
                <select value={departamento_id} onChange={function (e) { setDepartamento_id(e.target.value); }}>
                    <option value="">-- Selecciona --</option>
                    {departamentos.map(function (dep) {
                        return <option key={dep.id} value={dep.id}>{dep.nome}</option>;
                    })}
                </select>
            </div>

            <div className="campo">
                <label>Data de Entrega</label>
                <input
                    type="date"
                    value={data_entrega_esperada}
                    onChange={function (e) { setData_entrega_esperada(e.target.value); }}
                />
            </div>

            <div className="campo">
                <label>Observações</label>
                <textarea
                    placeholder="Escreva a sua observação aqui"
                    value={observacoes}
                    onChange={function (e) { setObservacoes(e.target.value); }}
                />
            </div>

            {/* Secção de itens */}
            <div className="secao-itens">
                <div className="secao-itens-topo">
                    <h2>Itens a Comprar</h2>
                    <button className="btn-adicionar" onClick={adicionarItem}>+ Adicionar Item</button>
                </div>

                {items.map(function (item, index) {
                    return (
                        <div key={item.id} className="item-card">

                            {/* Linha do nome */}
                            <div className="item-nome">
                                <label>Item {index + 1}</label>
                                <input
                                    type="text"
                                    placeholder="Nome do item"
                                    value={item.descricao}
                                    onChange={function (e) { actualizarItem(item.id, "descricao", e.target.value); }}
                                />
                            </div>

                            {/* Linha de qtd + preço + iva + remover */}
                            <div className="item-detalhes">
                                <label>
                                    Qtd:
                                    <input
                                        type="number"
                                        min="1"
                                        value={item.quantidade}
                                        onChange={function (e) { actualizarItem(item.id, "quantidade", e.target.value); }}
                                    />
                                </label>

                                <label>
                                    Preço unit:
                                    <input
                                        type="number"
                                        min="0"
                                        value={item.preco_unitario}
                                        onChange={function (e) { actualizarItem(item.id, "preco_unitario", e.target.value); }}
                                    />
                                    MZN
                                </label>

                                <label className="label-iva">
                                    <input
                                        type="checkbox"
                                        checked={item.iva_aplicado}
                                        onChange={function (e) { actualizarItem(item.id, "iva_aplicado", e.target.checked); }}
                                    />
                                    IVA 17%
                                </label>

                                <button
                                    className="btn-remover"
                                    onClick={function () { removerItem(item.id); }}
                                    disabled={items.length === 1}
                                >
                                    🗑️ Remover
                                </button>
                            </div>

                        </div>
                    );
                })}
            </div>

            {/* Rodapé */}
            <div className="rodape">
                <p>Total estimado: <strong>{calcularTotal()} MZN</strong></p>
                <div className="botoes">
                    <button className="btn-rascunho">Salvar Rascunho</button>
                    <button className="btn-submeter" onClick={submeter} disabled={loading}>
                        {loading ? "A submeter..." : "Submeter"}
                    </button>
                </div>
            </div>

        </div>
    );
}