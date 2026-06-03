# Procurement & Warehouse — Desafio Técnico Frontend

Interface de gestão de compras e armazém desenvolvida como desafio técnico. O backend e a base de dados foram fornecidos pelo avaliador via Docker; o trabalho desenvolvido é exclusivamente o frontend em React.

---

## Stack

| Camada | Tecnologia |
|---|---|
| Frontend | React 18 + Vite |
| Estilo | CSS modular (sem UI library) |
| Backend (fornecido) | Node.js + Express + PostgreSQL via Docker |

---

## Como correr o projecto

### Pré-requisitos

- Node.js >= 18
- Docker + Docker Compose
- npm

### 1. Iniciar o backend (fornecido)

```bash
cd procurement-dev-env
sudo docker compose up
```

### 2. Iniciar o frontend

```bash
cd procurement-ui
npm install
npm run dev
```

Abrir em `http://localhost:5173`

---

## Estrutura de ficheiros

```
procurement-ui/
├── index.html
├── index.css
├── vite.config.js
├── public/
│   ├── favicon.svg
│   └── icons.svg
└── src/
    ├── main.jsx
    ├── App.jsx                      # Layout principal + navegação
    ├── config/
    │   └── api.js                   # Base URL e helper apiUrl()
    ├── components/
    │   ├── AppConteiner.jsx         # Contentor principal da aplicação
    │   ├── SideBar.jsx              # Navegação lateral
    │   ├── mainContent.jsx          # Área de conteúdo activo
    │   └── Footer.jsx
    └── pages/
        ├── ListOrders.jsx           # Listar ordens com filtros
        ├── NewOrder.jsx             # Criar requisição de compra
        ├── AddQuotation.jsx         # Adicionar cotação + upload PDF
        ├── CompareQoutations.jsx    # Comparar & selecionar cotações
        └── DashboardAlerts.jsx      # Dashboard + alertas de stock
```

---

## Ecrãs implementados

| Ecrã | Descrição |
|---|---|
| Listar Ordens | Tabela com filtros por status |
| Nova Requisição | Formulário com items dinâmicos |
| Adicionar Cotação | Form fornecedor + upload PDF/Imagem |
| Comparar Cotações | Tabela comparativa 3 colunas com seleção mista |
| Armazém | Dashboard com alertas e stock actual |

---

## Endpoints consumidos

```
GET    /procurement/orders                        # Listar ordens
POST   /procurement/orders                        # Criar ordem
GET    /procurement/orders/:id/quotations         # Listar cotações agrupadas por item
POST   /procurement/orders/:id/quotations         # Criar cotação + upload ficheiro
PUT    /procurement/orders/:id/quotations/select  # Guardar seleção mista
GET    /warehouse/items                           # Stock actual
GET    /warehouse/alerts                          # Alertas activos
```

---

## Decisões técnicas

### Seleção mista de fornecedores
O requisito central é poder seleccionar items de fornecedores diferentes na mesma ordem — filtro de óleo do Fornecedor A (melhor preço) e velas do Fornecedor C (entrega mais rápida). O estado de selecção é mantido como `{ [ordem_item_id]: { cotacaoId, cotacaoItemId } }`, com granularidade por item sem perder a referência à cotação de origem. A lógica está implementada no frontend; o `PUT /select` foi comentado na entrega por um conflito de rotas no servidor Docker fornecido que não foi possível resolver no tempo disponível.

### Agrupamento no frontend
A API devolve um array de cotações com items aninhados (`cotacao.items[]`). O frontend agrupa por `ordem_item_id` em memória, construindo a vista comparativa em colunas sem chamadas adicionais ao servidor.

### Mock data para dados auxiliares
Departamentos e sugestões de fornecedores são objectos locais. Decisão consciente — departamentos são dados de configuração estática e as sugestões servem apenas para melhorar a UX do formulário. Em produção seriam substituídos por endpoints dedicados.

### Routing por conditional rendering
Em vez de React Router, a navegação é gerida por estado no componente raiz. A UI tem uma sidebar com links verticais e uma área de conteúdo principal que renderiza o ecrã activo. Suficiente para a estrutura de navegação deste projecto e sem dependências adicionais.

### Sem UI library
Todo o estilo em CSS próprio — sem Tailwind, Material UI ou similares.