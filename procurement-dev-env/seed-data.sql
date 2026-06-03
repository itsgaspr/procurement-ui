-- =====================================================
-- PROCUREMENT & WAREHOUSE SCHEMA - DEV ENVIRONMENT
-- =====================================================

-- Departamentos
CREATE TABLE departamento (
  departamento_id SERIAL PRIMARY KEY,
  nome VARCHAR(150) NOT NULL,
  descricao TEXT,
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Fornecedores (Suppliers)
CREATE TABLE supplier (
  id SERIAL PRIMARY KEY,
  nome VARCHAR(255) NOT NULL,
  nuit VARCHAR(11),
  telefone VARCHAR(20) NOT NULL,
  morada VARCHAR(255) NOT NULL,
  email VARCHAR(150),
  contato_principal VARCHAR(100),
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Órdenes de Compra (Purchase Orders)
CREATE TABLE purchase_order (
  id SERIAL PRIMARY KEY,
  numero VARCHAR(50) UNIQUE NOT NULL,
  departamento_id INT,
  status VARCHAR(50) DEFAULT 'RASCUNHO',
  requisitante_id INT DEFAULT 1,
  data_requisicao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  data_entrega_esperada DATE,
  observacoes TEXT,
  fornecedor_id INT,
  fornecedores_ids JSON,
  valor_total DECIMAL(12,2) DEFAULT 0,
  moeda VARCHAR(3) DEFAULT 'MZN',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (departamento_id) REFERENCES departamento(departamento_id) ON DELETE SET NULL,
  FOREIGN KEY (fornecedor_id) REFERENCES supplier(id) ON DELETE SET NULL
);

-- Items da Ordem de Compra
CREATE TABLE purchase_order_item (
  id SERIAL PRIMARY KEY,
  ordem_id INT NOT NULL,
  codigo_item VARCHAR(50),
  descricao VARCHAR(255) NOT NULL,
  quantidade INT NOT NULL,
  quantidade_recebida INT DEFAULT 0,
  preco_unitario DECIMAL(10,2) NOT NULL,
  total_linha DECIMAL(12,2),
  iva_aplicado BOOLEAN DEFAULT false,
  iva_percentagem DECIMAL(5,2),
  cotacao_id INT,
  cotacao_item_id INT,
  status VARCHAR(50) DEFAULT 'PENDENTE',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ordem_id) REFERENCES purchase_order(id) ON DELETE CASCADE
);

-- Cotações (Quotations)
CREATE TABLE procurement_quotation (
  id SERIAL PRIMARY KEY,
  ordem_id INT NOT NULL,
  fornecedor_id INT NOT NULL,
  moeda VARCHAR(3) DEFAULT 'MZN',
  prazo_entrega_dias INT,
  condicoes_pagamento VARCHAR(100),
  observacoes TEXT,
  file_url VARCHAR(500),
  file_name VARCHAR(255),
  file_size INT,
  file_mime_type VARCHAR(50),
  file_uploaded_at TIMESTAMP,
  file_uploaded_by INT,
  status VARCHAR(50) DEFAULT 'PENDENTE',
  valor_total DECIMAL(12,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ordem_id) REFERENCES purchase_order(id) ON DELETE CASCADE,
  FOREIGN KEY (fornecedor_id) REFERENCES supplier(id) ON DELETE CASCADE
);

-- Items da Cotação
CREATE TABLE procurement_quotation_item (
  id SERIAL PRIMARY KEY,
  cotacao_id INT NOT NULL,
  ordem_item_id INT,
  descricao VARCHAR(255),
  quantidade INT,
  preco_unitario DECIMAL(10,2),
  total_linha DECIMAL(12,2),
  iva_aplicado BOOLEAN DEFAULT false,
  iva_percentagem DECIMAL(5,2),
  selecionado BOOLEAN DEFAULT false,
  file_url VARCHAR(500),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (cotacao_id) REFERENCES procurement_quotation(id) ON DELETE CASCADE,
  FOREIGN KEY (ordem_item_id) REFERENCES purchase_order_item(id) ON DELETE SET NULL
);

-- Pagamentos
CREATE TABLE procurement_payment (
  id SERIAL PRIMARY KEY,
  ordem_id INT NOT NULL,
  fornecedor_id INT NOT NULL,
  referencia_fatura VARCHAR(50),
  valor DECIMAL(12,2),
  data_pagamento DATE,
  metodo_pagamento VARCHAR(50),
  status VARCHAR(50) DEFAULT 'PENDENTE',
  observacoes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ordem_id) REFERENCES purchase_order(id) ON DELETE CASCADE,
  FOREIGN KEY (fornecedor_id) REFERENCES supplier(id) ON DELETE CASCADE
);

-- Armazém: Artigos/Produtos
CREATE TABLE warehouse_item (
  id SERIAL PRIMARY KEY,
  codigo VARCHAR(50) UNIQUE NOT NULL,
  nome VARCHAR(255) NOT NULL,
  descricao TEXT,
  categoria VARCHAR(100),
  quantidade_atual INT DEFAULT 0,
  quantidade_minima INT,
  quantidade_maxima INT,
  preco_unitario DECIMAL(10,2),
  unidade_medida VARCHAR(20),
  localizacao_armazem VARCHAR(100),
  ativo BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Transações de Armazém
CREATE TABLE warehouse_transaction (
  id SERIAL PRIMARY KEY,
  artigo_id INT NOT NULL,
  tipo_movimento VARCHAR(50),
  quantidade INT,
  data_movimento TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  referencia_documento VARCHAR(100),
  usuario_id INT,
  observacoes TEXT,
  FOREIGN KEY (artigo_id) REFERENCES warehouse_item(id) ON DELETE CASCADE
);

-- Alertas de Armazém
CREATE TABLE warehouse_alert (
  id SERIAL PRIMARY KEY,
  artigo_id INT NOT NULL,
  tipo_alerta VARCHAR(50),
  status VARCHAR(50) DEFAULT 'ATIVO',
  data_criacao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  data_resolucao TIMESTAMP,
  FOREIGN KEY (artigo_id) REFERENCES warehouse_item(id) ON DELETE CASCADE
);

-- =====================================================
-- ÍNDICES
-- =====================================================

CREATE INDEX idx_order_status ON purchase_order(status);
CREATE INDEX idx_order_departamento ON purchase_order(departamento_id);
CREATE INDEX idx_quotation_ordem ON procurement_quotation(ordem_id);
CREATE INDEX idx_quotation_status ON procurement_quotation(status);
CREATE INDEX idx_quotation_item_selecionado ON procurement_quotation_item(selecionado);
CREATE INDEX idx_warehouse_codigo ON warehouse_item(codigo);

-- =====================================================
-- TRIGGERS: AUTO-UPDATE TIMESTAMP
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_departamento_updated_at
BEFORE UPDATE ON departamento
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_purchase_order_updated_at
BEFORE UPDATE ON purchase_order
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_procurement_quotation_updated_at
BEFORE UPDATE ON procurement_quotation
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_warehouse_item_updated_at
BEFORE UPDATE ON warehouse_item
FOR EACH ROW
EXECUTE FUNCTION update_updated_at_column();

-- =====================================================
-- SEED: DEPARTAMENTOS (inserir antes de purchase_order)
-- =====================================================

INSERT INTO departamento (departamento_id, nome, descricao) VALUES
  (1, 'Oficina', 'Departamento de oficina e manutenção'),
  (2, 'Tecnologias de Informação', 'Departamento de TI e sistemas'),
  (3, 'Recursos Humanos', 'Gestão de pessoas e recrutamento'),
  (4, 'Financeiro', 'Contabilidade, pagamentos e orçamentos'),
  (5, 'Operações', 'Logística e operações gerais'),
  (6, 'Administração', 'Serviços administrativos e secretariado');

-- Garante que a sequência começa após os IDs inseridos manualmente
SELECT setval('departamento_departamento_id_seq', (SELECT MAX(departamento_id) FROM departamento));