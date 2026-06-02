import Footer from "./Footer";

export default function SideBar({ setPage }) {
    return (
        <div className="sidebar">
            <div className="logo">
                <h1>
                    SmartBP
                </h1>
                <p>
                    procurement menu
                </p>
            </div>
            <div className="navbar">
                <button onClick={() => setPage("new-order")}>
                    Nova Compra
                </button>

                <button onClick={() => setPage("add-quotation")}>
                    Adicionar Cotacao
                </button>

                <button onClick={() => setPage("compare-quotation")}>
                    Comparar & Seleccionar Cotacoes
                </button>

                <button onClick={() => setPage("list-orders")}>
                    Listar Compras
                </button>

                <button onClick={() => setPage("warehouse")}>
                    Dashboard & alertas
                </button>
            </div>
            <Footer />
        </div>
    )
}