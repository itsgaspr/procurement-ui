import Footer from "./Footer";

export default function SideBar() {
    return(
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
            <button>
                Nova Compra
            </button>
            <button>
                Adicionar Cotacao
            </button>
            <button>
                Comparar & Seleccionar Cotacoes
            </button>
            <button>
                Listar Ordens
            </button>
            <button>
                Dasboard & alertas
            </button>
        </div>
        <Footer/>
        </div>
    )
}