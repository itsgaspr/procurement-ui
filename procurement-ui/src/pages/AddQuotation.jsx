import { useState, useEffect, useRef } from "react";
import { apiUrl } from "../config/api";
const MAX_FILE_BYTES = 10 * 1024 * 1024;
const TIPOS_FICHEIRO = ["application/pdf", "image/jpeg", "image/png", "image/gif", "image/webp"];

const FORNECEDORES_SUGESTAO = [
    { nome: "Moz Auto Peças Lda", nuit: "400123456", telefone: "+258 84 123 4567", morada: "Av. Guerra Popular, 100, Maputo", email: "contato@mozauto.mz" },
    { nome: "Pneus & Suspensão", nuit: "400234567", telefone: "+258 82 234 5678", morada: "Rua da Indústria, 50, Maputo", email: "vendas@pneumaticos.mz" },
    { nome: "Combustíveis Premium", nuit: "400345678", telefone: "+258 87 345 6789", morada: "Zona Industrial, Matola", email: "admin@combustivel.mz" },
    { nome: "Equipamentos Industriais", nuit: "400456789", telefone: "+258 84 456 7890", morada: "Porto de Maputo", email: "export@industrial.mz" },
    { nome: "Local Supplier (NUIT opt)", nuit: "", telefone: "+258 82 500 0000", morada: "Mercado Municipal, Inhambane", email: "" },
];

function formatarTamanho(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatarMoeda(valor, moeda) {
    return `${Number(valor).toLocaleString("pt-MZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${moeda}`;
}

function ficheiroValido(file) {
    if (!file) return { ok: false, erro: "O ficheiro da cotação é obrigatório (PDF ou imagem)." };
    if (file.size > MAX_FILE_BYTES) {
        return { ok: false, erro: "O ficheiro não pode ser maior que 10 MB." };
    }
    const tipoOk = TIPOS_FICHEIRO.includes(file.type) || file.type.startsWith("image/");
    if (!tipoOk) {
        return { ok: false, erro: "Apenas PDF ou imagem (JPEG, PNG, GIF, WebP) são permitidos." };
    }
    return { ok: true };
}

export default function AddQuotation() {
    const inputFicheiroRef = useRef(null);

    const [ordens, setOrdens] = useState([]);
    const [ordemId, setOrdemId] = useState("");
    const [numeroOrdem, setNumeroOrdem] = useState("");
    const [indiceCotacao, setIndiceCotacao] = useState(1);

    const [fornecedorNome, setFornecedorNome] = useState("");
    const [fornecedorNuit, setFornecedorNuit] = useState("");
    const [fornecedorTelefone, setFornecedorTelefone] = useState("");
    const [fornecedorMorada, setFornecedorMorada] = useState("");
    const [fornecedorEmail, setFornecedorEmail] = useState("");
    const [sugestoesNome, setSugestoesNome] = useState([]);

    const [moeda, setMoeda] = useState("MZN");
    const [prazoEntregaDias, setPrazoEntregaDias] = useState(3);
    const [condicoesPagamento, setCondicoesPagamento] = useState("30 Net");
    const [observacoes, setObservacoes] = useState("");

    const [itens, setItens] = useState([]);
    const [ficheiro, setFicheiro] = useState(null);
    const [arrastarActivo, setArrastarActivo] = useState(false);

    const [loadingOrdens, setLoadingOrdens] = useState(true);
    const [loadingOrdem, setLoadingOrdem] = useState(false);
    const [loading, setLoading] = useState(false);
    const [mensagem, setMensagem] = useState("");
    const [tipoMensagem, setTipoMensagem] = useState("");

    function mostrarMensagem(texto, tipo) {
        setMensagem(texto);
        setTipoMensagem(tipo);
        setTimeout(function () {
            setMensagem("");
            setTipoMensagem("");
        }, 4000);
    }

    useEffect(function () {
        async function carregarOrdens() {
            try {
                setLoadingOrdens(true);
                const res = await fetch(apiUrl("/procurement/orders"));
                if (!res.ok) throw new Error("Falha ao carregar ordens");
                const data = await res.json();
                setOrdens(data);
            } catch {
                mostrarMensagem("Não foi possível carregar as ordens. Verifica se a API está activa.", "erro");
            } finally {
                setLoadingOrdens(false);
            }
        }
        carregarOrdens();
    }, []);

    useEffect(function () {
        if (ordemId === "") {
            setItens([]);
            setNumeroOrdem("");
            setIndiceCotacao(1);
            return;
        }

        async function carregarOrdem() {
            try {
                setLoadingOrdem(true);
                const [resOrdem, resCotacoes] = await Promise.all([
                    fetch(apiUrl(`/procurement/orders/${ordemId}`)),
                    fetch(apiUrl(`/procurement/orders/${ordemId}/quotations`)),
                ]);
                if (!resOrdem.ok) throw new Error("Ordem não encontrada");

                const ordem = await resOrdem.json();
                const cotacoes = resCotacoes.ok ? await resCotacoes.json() : [];

                setNumeroOrdem(ordem.numero || `PO #${ordemId}`);
                setIndiceCotacao(cotacoes.length + 1);

                const itensOrdem = (ordem.items || []).map(function (item) {
                    return {
                        ordemItemId: item.id,
                        descricao: item.descricao,
                        quantidade: Number(item.quantidade) || 1,
                        preco_unitario: Number(item.preco_unitario) || 0,
                        iva_aplicado: Boolean(item.iva_aplicado),
                        iva_percentagem: Number(item.iva_percentagem) || 0,
                    };
                });
                setItens(itensOrdem);
            } catch {
                mostrarMensagem("Erro ao carregar itens da ordem.", "erro");
                setItens([]);
            } finally {
                setLoadingOrdem(false);
            }
        }
        carregarOrdem();
    }, [ordemId]);

    function actualizarSugestoes(nome) {
        setFornecedorNome(nome);
        if (nome.length < 2) {
            setSugestoesNome([]);
            return;
        }
        const filtrados = FORNECEDORES_SUGESTAO.filter(function (f) {
            return f.nome.toLowerCase().includes(nome.toLowerCase());
        });
        setSugestoesNome(filtrados);
    }

    function seleccionarFornecedor(fornecedor) {
        setFornecedorNome(fornecedor.nome);
        setFornecedorNuit(fornecedor.nuit || "");
        setFornecedorTelefone(fornecedor.telefone);
        setFornecedorMorada(fornecedor.morada);
        setFornecedorEmail(fornecedor.email || "");
        setSugestoesNome([]);
    }

    function actualizarPrecoItem(ordemItemId, preco) {
        setItens(function (lista) {
            return lista.map(function (item) {
                if (item.ordemItemId === ordemItemId) {
                    return { ...item, preco_unitario: preco };
                }
                return item;
            });
        });
    }

    function calcularTotal() {
        let total = 0;
        for (let i = 0; i < itens.length; i++) {
            const subtotal = itens[i].quantidade * Number(itens[i].preco_unitario);
            if (itens[i].iva_aplicado) {
                const iva = 1 + (itens[i].iva_percentagem || 16) / 100;
                total += subtotal * iva;
            } else {
                total += subtotal;
            }
        }
        return total;
    }

    function aplicarFicheiro(file) {
        const validacao = ficheiroValido(file);
        if (!validacao.ok) {
            mostrarMensagem(validacao.erro, "erro");
            return;
        }
        setFicheiro(file);
    }

    function onFicheiroChange(e) {
        const file = e.target.files?.[0];
        if (file) aplicarFicheiro(file);
        e.target.value = "";
    }

    function onDragOver(e) {
        e.preventDefault();
        setArrastarActivo(true);
    }

    function onDragLeave(e) {
        e.preventDefault();
        setArrastarActivo(false);
    }

    function onDrop(e) {
        e.preventDefault();
        setArrastarActivo(false);
        const file = e.dataTransfer.files?.[0];
        if (file) aplicarFicheiro(file);
    }

    function limparFormulario() {
        setFornecedorNome("");
        setFornecedorNuit("");
        setFornecedorTelefone("");
        setFornecedorMorada("");
        setFornecedorEmail("");
        setMoeda("MZN");
        setPrazoEntregaDias(3);
        setCondicoesPagamento("30 Net");
        setObservacoes("");
        setFicheiro(null);
        setSugestoesNome([]);
    }

    function validarCampos(enviar) {
        if (ordemId === "") {
            mostrarMensagem("Selecciona uma ordem de compra.", "erro");
            return false;
        }
        if (fornecedorNome.trim() === "") {
            mostrarMensagem("O nome do fornecedor é obrigatório.", "erro");
            return false;
        }
        if (fornecedorTelefone.trim() === "") {
            mostrarMensagem("O telefone do fornecedor é obrigatório.", "erro");
            return false;
        }
        if (fornecedorMorada.trim() === "") {
            mostrarMensagem("A morada do fornecedor é obrigatória.", "erro");
            return false;
        }
        if (itens.length === 0) {
            mostrarMensagem("A ordem não tem itens para cotar.", "erro");
            return false;
        }
        for (let i = 0; i < itens.length; i++) {
            if (Number(itens[i].preco_unitario) < 0) {
                mostrarMensagem("Todos os preços unitários devem ser válidos.", "erro");
                return false;
            }
        }
        if (enviar) {
            const validacao = ficheiroValido(ficheiro);
            if (!validacao.ok) {
                mostrarMensagem(validacao.erro, "erro");
                return false;
            }
        }
        return true;
    }

    function construirFormData() {
        const itensPayload = itens.map(function (item) {
            return {
                ordemItemId: item.ordemItemId,
                descricao: item.descricao,
                quantidade: item.quantidade,
                precoUnitario: Number(item.preco_unitario),
                ivaAplicado: item.iva_aplicado,
                ivaPercentagem: item.iva_percentagem,
            };
        });

        const formData = new FormData();
        formData.append("fornecedorNome", fornecedorNome.trim());
        formData.append("fornecedorTelefone", fornecedorTelefone.trim());
        formData.append("fornecedorMorada", fornecedorMorada.trim());
        if (fornecedorNuit.trim()) formData.append("fornecedorNuit", fornecedorNuit.trim());
        if (fornecedorEmail.trim()) formData.append("fornecedorEmail", fornecedorEmail.trim());
        formData.append("moeda", moeda);
        formData.append("prazoEntregaDias", String(prazoEntregaDias));
        formData.append("condicoesPagamento", condicoesPagamento.trim());
        if (observacoes.trim()) formData.append("observacoes", observacoes.trim());
        formData.append("itens", JSON.stringify(itensPayload));
        if (ficheiro) formData.append("ficheiro", ficheiro);
        return formData;
    }

    async function submeter(enviar) {
        if (!validarCampos(enviar)) return;

        try {
            setLoading(true);
            setMensagem("");
            const resposta = await fetch(apiUrl(`/procurement/orders/${ordemId}/quotations`), {
                method: "POST",
                body: construirFormData(),
            });

            if (resposta.ok) {
                mostrarMensagem(
                    enviar ? "Cotação enviada com sucesso!" : "Rascunho da cotação guardado.",
                    "sucesso"
                );
                limparFormulario();
                const resCotacoes = await fetch(apiUrl(`/procurement/orders/${ordemId}/quotations`));
                if (resCotacoes.ok) {
                    const cotacoes = await resCotacoes.json();
                    setIndiceCotacao(cotacoes.length + 1);
                }
            } else {
                const err = await resposta.json().catch(function () { return {}; });
                mostrarMensagem(err.error || "Erro ao guardar a cotação.", "erro");
            }
        } catch {
            mostrarMensagem("Sem ligação à API. Verifica se o ambiente de desenvolvimento está activo.", "erro");
        } finally {
            setLoading(false);
        }
    }

    return (
        <div className="form">
            <div className="form-cabecalho-fixo">
                <h1 className="form-titulo">
                    Adicionar Cotação #{indiceCotacao}
                    {numeroOrdem !== "" && (
                        <span className="form-subtitulo"> — {numeroOrdem}</span>
                    )}
                </h1>
                {mensagem !== "" && (
                    <p className={`form-mensagem ${tipoMensagem}`}>{mensagem}</p>
                )}
            </div>

            <div className="campo">
                <label>Ordem de compra *</label>
                <select
                    value={ordemId}
                    onChange={function (e) { setOrdemId(e.target.value); }}
                    disabled={loadingOrdens}
                >
                    <option value="">
                        {loadingOrdens ? "A carregar..." : "-- Selecciona a ordem --"}
                    </option>
                    {ordens.map(function (ordem) {
                        return (
                            <option key={ordem.id} value={ordem.id}>
                                {ordem.numero} — {ordem.status}
                            </option>
                        );
                    })}
                </select>
            </div>

            {loadingOrdem && ordemId !== "" && (
                <p className="info-carga">A carregar itens da ordem...</p>
            )}

            <div className="secao-form">
                <h2 className="secao-form-titulo">Fornecedor</h2>

                <div className="campo campo-fornecedor">
                    <label>Nome *</label>
                    <div className="input-com-sugestao">
                        <input
                            type="text"
                            placeholder="Nome do fornecedor"
                            value={fornecedorNome}
                            onChange={function (e) { actualizarSugestoes(e.target.value); }}
                            autoComplete="off"
                        />
                        {sugestoesNome.length > 0 && (
                            <ul className="lista-sugestoes">
                                {sugestoesNome.map(function (f) {
                                    return (
                                        <li key={f.nome}>
                                            <button
                                                type="button"
                                                onClick={function () { seleccionarFornecedor(f); }}
                                            >
                                                {f.nome}
                                            </button>
                                        </li>
                                    );
                                })}
                            </ul>
                        )}
                    </div>
                </div>

                <div className="campo">
                    <label>NUIT (opcional)</label>
                    <input
                        type="text"
                        value={fornecedorNuit}
                        onChange={function (e) { setFornecedorNuit(e.target.value); }}
                    />
                </div>

                <div className="campo">
                    <label>Telefone *</label>
                    <input
                        type="tel"
                        value={fornecedorTelefone}
                        onChange={function (e) { setFornecedorTelefone(e.target.value); }}
                    />
                </div>

                <div className="campo">
                    <label>Morada *</label>
                    <input
                        type="text"
                        value={fornecedorMorada}
                        onChange={function (e) { setFornecedorMorada(e.target.value); }}
                    />
                </div>

                <div className="campo">
                    <label>Email (opcional)</label>
                    <input
                        type="email"
                        value={fornecedorEmail}
                        onChange={function (e) { setFornecedorEmail(e.target.value); }}
                    />
                </div>
            </div>

            <div className="secao-form">
                <h2 className="secao-form-titulo">Detalhes</h2>

                <div className="campo">
                    <label>Moeda</label>
                    <select value={moeda} onChange={function (e) { setMoeda(e.target.value); }}>
                        <option value="MZN">MZN</option>
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                    </select>
                </div>

                <div className="campo">
                    <label>Prazo entrega (dias)</label>
                    <input
                        type="number"
                        min="1"
                        value={prazoEntregaDias}
                        onChange={function (e) { setPrazoEntregaDias(Number(e.target.value)); }}
                    />
                </div>

                <div className="campo">
                    <label>Pagamento</label>
                    <input
                        type="text"
                        placeholder="ex: 30 Net"
                        value={condicoesPagamento}
                        onChange={function (e) { setCondicoesPagamento(e.target.value); }}
                    />
                </div>

                <div className="campo">
                    <label>Observações</label>
                    <textarea
                        placeholder="Notas internas (opcional)"
                        value={observacoes}
                        onChange={function (e) { setObservacoes(e.target.value); }}
                    />
                </div>
            </div>

            <div className="secao-itens">
                <div className="secao-itens-topo">
                    <h2>Itens (da ordem)</h2>
                </div>

                {ordemId !== "" && itens.length === 0 && !loadingOrdem && (
                    <p className="info-carga">Esta ordem não tem itens.</p>
                )}

                {itens.map(function (item) {
                    return (
                        <div key={item.ordemItemId} className="item-card item-card-cotacao">
                            <div className="item-nome">
                                <label>{item.descricao}</label>
                                <span className="item-qtd-label">Qtd: {item.quantidade}</span>
                            </div>
                            <div className="item-detalhes">
                                <label>
                                    Preço unit:
                                    <input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={item.preco_unitario}
                                        onChange={function (e) {
                                            actualizarPrecoItem(item.ordemItemId, e.target.value);
                                        }}
                                    />
                                    {moeda}
                                </label>
                                {item.iva_aplicado && (
                                    <span className="item-iva-badge">IVA {item.iva_percentagem}%</span>
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="secao-form secao-upload">
                <h2 className="secao-form-titulo">PDF / Imagem da cotação *</h2>
                <p className="upload-ajuda">Máximo 10 MB — PDF, JPEG, PNG, GIF ou WebP</p>

                <div
                    className={`upload-zona ${arrastarActivo ? "upload-zona--activa" : ""} ${ficheiro ? "upload-zona--com-ficheiro" : ""}`}
                    onDragOver={onDragOver}
                    onDragLeave={onDragLeave}
                    onDrop={onDrop}
                    onClick={function () { inputFicheiroRef.current?.click(); }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={function (e) {
                        if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            inputFicheiroRef.current?.click();
                        }
                    }}
                >
                    <input
                        ref={inputFicheiroRef}
                        type="file"
                        accept="application/pdf,image/*"
                        className="upload-input-oculto"
                        onChange={onFicheiroChange}
                    />
                    {ficheiro ? (
                        <div className="upload-ficheiro-info">
                            <span className="upload-icone">✓</span>
                            <span className="upload-nome">{ficheiro.name}</span>
                            <span className="upload-tamanho">({formatarTamanho(ficheiro.size)})</span>
                            <button
                                type="button"
                                className="upload-remover"
                                onClick={function (e) {
                                    e.stopPropagation();
                                    setFicheiro(null);
                                }}
                            >
                                Remover
                            </button>
                        </div>
                    ) : (
                        <p className="upload-texto">
                            Arrasta o ficheiro aqui ou <strong>escolhe um ficheiro</strong>
                        </p>
                    )}
                </div>
            </div>

            <div className="rodape">
                <p>
                    Total: <strong>{formatarMoeda(calcularTotal(), moeda)}</strong>
                </p>
                <div className="botoes">
                    <button
                        type="button"
                        className="btn-cancelar"
                        onClick={limparFormulario}
                        disabled={loading}
                    >
                        Cancelar
                    </button>
                    <button
                        type="button"
                        className="btn-rascunho"
                        onClick={function () { submeter(false); }}
                        disabled={loading || ordemId === ""}
                    >
                        {loading ? "A guardar..." : "Salvar Rascunho"}
                    </button>
                    <button
                        type="button"
                        className="btn-submeter"
                        onClick={function () { submeter(true); }}
                        disabled={loading || ordemId === ""}
                    >
                        {loading ? "A enviar..." : "Enviar"}
                    </button>
                </div>
            </div>
        </div>
    );
}
