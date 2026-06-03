-- =====================================================
-- SEED DATA - DEV ENVIRONMENT
-- =====================================================

-- Insert Suppliers
INSERT INTO supplier (nome, nuit, telefone, morada, email, contato_principal, ativo) VALUES
('Moz Auto Peças Lda', '400123456', '+258 84 123 4567', 'Av. Guerra Popular, 100, Maputo', 'contato@mozauto.mz', 'João Silva', true),
('Pneus & Suspensão', '400234567', '+258 82 234 5678', 'Rua da Indústria, 50, Maputo', 'vendas@pneumaticos.mz', 'Maria Costa', true),
('Combustíveis Premium', '400345678', '+258 87 345 6789', 'Zona Industrial, Matola', 'admin@combustivel.mz', 'Pedro Mabote', true),
('Equipamentos Industriais', '400456789', '+258 84 456 7890', 'Porto de Maputo', 'export@industrial.mz', 'Manuel Neves', true),
('Local Supplier (NUIT opt)', NULL, '+258 82 500 0000', 'Mercado Municipal, Inhambane', NULL, 'Zé da Loja', true);

-- Insert Warehouse Items
INSERT INTO warehouse_item (codigo, nome, descricao, categoria, quantidade_minima, quantidade_maxima, unidade_medida, preco_unitario) VALUES
('FIL-001', 'Filtro de Óleo', 'Filtro de óleo para motores diesel', 'Filtros', 20, 100, 'unidade', 150.00),
('FIL-002', 'Filtro de Ar', 'Filtro de ar primário', 'Filtros', 15, 60, 'unidade', 145.00),
('SPARK-01', 'Velas de Ignição', 'Kit com 8 velas de ignição', 'Componentes', 5, 30, 'unidade', 50.00),
('COMB-100', 'Diesel 2D', 'Combustível diesel para frotas', 'Combustível', 1000, 5000, 'litro', 10.50),
('OLEO-SAE40', 'Óleo Motor SAE 40', 'Óleo mineral SAE 40', 'Óleos', 50, 200, 'litro', 25.00),
('CORREIA-001', 'Correia de Distribuição', 'Correia de distribuição padrão', 'Correias', 3, 15, 'unidade', 450.00),
('BATERIA-12V', 'Bateria 12V 100Ah', 'Bateria automotiva padrão', 'Baterias', 5, 20, 'unidade', 800.00),
('PASTILHA-FREIO', 'Pastilhas de Freio', 'Kit pastilhas dianteiras', 'Freios', 10, 40, 'unidade', 120.00);

-- Insert Purchase Order (RASCUNHO)
INSERT INTO purchase_order (numero, departamento_id, status, data_entrega_esperada, observacoes, valor_total) VALUES
('PO-2026-0001', 1, 'RASCUNHO', '2026-06-15', 'Requisição para manutenção periódica', 0);

-- Insert Items for Order
INSERT INTO purchase_order_item (ordem_id, codigo_item, descricao, quantidade, preco_unitario, iva_aplicado, iva_percentagem, status) VALUES
(1, 'FIL-001', 'Filtro de Óleo', 12, 150.00, true, 16, 'PENDENTE'),
(1, 'FIL-002', 'Filtro de Ar', 8, 145.00, true, 16, 'PENDENTE'),
(1, 'SPARK-01', 'Velas de Ignição', 24, 50.00, true, 16, 'PENDENTE');

-- Insert Quotations (3 mandatory)
INSERT INTO procurement_quotation (ordem_id, fornecedor_id, moeda, prazo_entrega_dias, condicoes_pagamento, valor_total, status) VALUES
(1, 1, 'MZN', 2, '30 Net', 4825.00, 'VALIDADA'),
(1, 2, 'MZN', 3, '15 Net', 4650.00, 'VALIDADA'),
(1, 3, 'MZN', 1, '7 Net', 5100.00, 'VALIDADA');

-- Insert Quotation Items
INSERT INTO procurement_quotation_item (cotacao_id, ordem_item_id, descricao, quantidade, preco_unitario, iva_aplicado, iva_percentagem) VALUES
-- Quotation 1 (Moz Auto Peças)
(1, 1, 'Filtro de Óleo (marca A)', 12, 150.00, true, 16),
(1, 2, 'Filtro de Ar (marca A)', 8, 145.00, true, 16),
(1, 3, 'Velas de Ignição (kit)', 24, 50.00, true, 16),

-- Quotation 2 (Pneus & Suspensão) - MAIS BARATO
(2, 1, 'Filtro de Óleo (marca B)', 12, 145.00, true, 16),
(2, 2, 'Filtro de Ar (marca B)', 8, 140.00, true, 16),
(2, 3, 'Velas de Ignição (kit premium)', 24, 52.50, true, 16),

-- Quotation 3 (Combustíveis Premium) - DELIVERY RÁPIDO
(3, 1, 'Filtro de Óleo (marca C premium)', 12, 160.00, true, 16),
(3, 2, 'Filtro de Ar (marca C premium)', 8, 155.00, true, 16),
(3, 3, 'Velas de Ignição (kit premium plus)', 24, 55.00, true, 16);

-- Insert Purchase Order (AGUARDANDO_COTACOES)
INSERT INTO purchase_order (numero, departamento_id, status, data_entrega_esperada, valor_total) VALUES
('PO-2026-0002', 2, 'AGUARDANDO_COTACOES', '2026-06-20', 0);

-- Insert Items for Order 2
INSERT INTO purchase_order_item (ordem_id, codigo_item, descricao, quantidade, preco_unitario, iva_aplicado, iva_percentagem) VALUES
(2, 'CORREIA-001', 'Correia de Distribuição', 5, 450.00, true, 16),
(2, 'BATERIA-12V', 'Bateria 12V 100Ah', 3, 800.00, true, 16);

-- Insert Purchase Order (APROVADA_CONTABILIDADE)
INSERT INTO purchase_order (numero, departamento_id, status, data_entrega_esperada, fornecedor_id, valor_total) VALUES
('PO-2026-0003', 3, 'APROVADA_CONTABILIDADE', '2026-06-10', 2, 2500.00);

-- Insert Items for Order 3 (already received)
INSERT INTO purchase_order_item (ordem_id, codigo_item, descricao, quantidade, quantidade_recebida, preco_unitario, iva_aplicado, iva_percentagem, status) VALUES
(3, 'PASTILHA-FREIO', 'Pastilhas de Freio', 20, 20, 120.00, true, 16, 'RECEBIDA');

-- Insert 1 Quotation for Order 3 (just for reference)
INSERT INTO procurement_quotation (ordem_id, fornecedor_id, moeda, prazo_entrega_dias, condicoes_pagamento, valor_total, status) VALUES
(3, 2, 'MZN', 2, '30 Net', 2500.00, 'SELECIONADA');

-- Insert Items for Quotation 4
INSERT INTO procurement_quotation_item (cotacao_id, ordem_item_id, descricao, quantidade, preco_unitario, iva_aplicado, iva_percentagem, selecionado) VALUES
(4, 6, 'Pastilhas de Freio', 20, 120.00, true, 16, true);

-- Insert some warehouse transactions
INSERT INTO warehouse_transaction (artigo_id, tipo_movimento, quantidade, referencia_documento, usuario_id, observacoes) VALUES
(1, 'ENTRADA', 50, 'PO-2026-0001', 1, 'Recebimento inicial'),
(2, 'ENTRADA', 40, 'PO-2026-0001', 1, 'Recebimento inicial'),
(1, 'SAIDA', 10, 'REQ-INT-001', 1, 'Uso em manutenção veículo A'),
(3, 'ENTRADA', 100, 'PO-2025-0890', 1, 'Stock anterior');

-- Insert some warehouse alerts
INSERT INTO warehouse_alert (artigo_id, tipo_alerta, status) VALUES
(1, 'STOCK_CRITICO', 'ATIVO'),
(7, 'REABASTECIMENTO_NECESSARIO', 'ATIVO');

-- Verify data inserted
SELECT COUNT(*) as total_suppliers FROM supplier;
SELECT COUNT(*) as total_orders FROM purchase_order;
SELECT COUNT(*) as total_quotations FROM procurement_quotation;
SELECT COUNT(*) as total_warehouse_items FROM warehouse_item;
