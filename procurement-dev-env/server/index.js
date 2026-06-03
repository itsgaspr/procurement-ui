// =====================================================
// PROCUREMENT & WAREHOUSE - DEV API SERVER
// Simple Express.js API for Frontend Development
// =====================================================

const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;
const uploadsDir = path.join(__dirname, '..', 'uploads');

fs.mkdirSync(uploadsDir, { recursive: true });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(uploadsDir));

// File upload setup
const upload = multer({
  dest: uploadsDir,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf' || file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF or image files allowed'));
    }
  }
});

// Database connection
const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'procurement_user',
  password: process.env.DB_PASSWORD || 'procurement_pass',
  database: process.env.DB_NAME || 'procurement_dev'
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Procurement API running' });
});

// =====================================================
// PURCHASE ORDERS
// =====================================================

// List all purchase orders
app.get('/procurement/orders', async (req, res) => {
  try {
    const { status, departamento_id } = req.query;
    let query = 'SELECT * FROM purchase_order WHERE 1=1';
    const params = [];

    if (status) {
      query += ' AND status = $' + (params.length + 1);
      params.push(status);
    }
    if (departamento_id) {
      query += ' AND departamento_id = $' + (params.length + 1);
      params.push(departamento_id);
    }

    query += ' ORDER BY created_at DESC LIMIT 50';
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single purchase order
app.get('/procurement/orders/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const order = await pool.query('SELECT * FROM purchase_order WHERE id = $1', [id]);
    const items = await pool.query('SELECT * FROM purchase_order_item WHERE ordem_id = $1', [id]);
    const quotations = await pool.query('SELECT * FROM procurement_quotation WHERE ordem_id = $1', [id]);

    if (order.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json({
      ...order.rows[0],
      items: items.rows,
      quotations: quotations.rows
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create purchase order
app.post('/procurement/orders', async (req, res) => {
  try {
    const { departamento_id, data_entrega_esperada, observacoes, items } = req.body;

    // Generate order number
    const result = await pool.query('SELECT COUNT(*) as count FROM purchase_order');
    const numero = `PO-2026-${String(result.rows[0].count + 1).padStart(4, '0')}`;

    // Insert order
    const orderResult = await pool.query(
      'INSERT INTO purchase_order (numero, departamento_id, data_entrega_esperada, observacoes, status) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [numero, departamento_id || 1, data_entrega_esperada, observacoes, 'RASCUNHO']
    );

    const orderId = orderResult.rows[0].id;

    // Insert items if provided
    if (items && items.length > 0) {
      for (const item of items) {
        await pool.query(
          'INSERT INTO purchase_order_item (ordem_id, codigo_item, descricao, quantidade, preco_unitario, iva_aplicado, iva_percentagem) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [orderId, item.codigo_item, item.descricao, item.quantidade, item.preco_unitario, item.iva_aplicado || false, item.iva_percentagem || 0]
        );
      }
    }

    res.status(201).json({
      ...orderResult.rows[0],
      items: items || []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update purchase order
app.put('/procurement/orders/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const { status, data_entrega_esperada, observacoes } = req.body;

    const result = await pool.query(
      'UPDATE purchase_order SET status = $1, data_entrega_esperada = $2, observacoes = $3 WHERE id = $4 RETURNING *',
      [status, data_entrega_esperada, observacoes, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Submit order
app.put('/procurement/orders/:id/submit', async (req, res) => {
  try {
    const id = req.params.id;
    const result = await pool.query(
      'UPDATE purchase_order SET status = $1 WHERE id = $2 RETURNING *',
      ['AGUARDANDO_COTACOES', id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Add item to order
app.post('/procurement/orders/:id/items', async (req, res) => {
  try {
    const orderId = req.params.id;
    const { codigo_item, descricao, quantidade, preco_unitario, iva_aplicado, iva_percentagem } = req.body;

    const result = await pool.query(
      'INSERT INTO purchase_order_item (ordem_id, codigo_item, descricao, quantidade, preco_unitario, iva_aplicado, iva_percentagem) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [orderId, codigo_item, descricao, quantidade, preco_unitario, iva_aplicado || false, iva_percentagem || 0]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete item from order
app.delete('/procurement/orders/:id/items/:itemId', async (req, res) => {
  try {
    const itemId = req.params.itemId;
    await pool.query('DELETE FROM purchase_order_item WHERE id = $1', [itemId]);
    res.json({ message: 'Item deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// =====================================================
// QUOTATIONS
// =====================================================

// List quotations for order
app.get('/procurement/orders/:id/quotations', async (req, res) => {
  try {
    const orderId = req.params.id;
    const quotations = await pool.query(
      'SELECT * FROM procurement_quotation WHERE ordem_id = $1',
      [orderId]
    );

    // Get items for each quotation
    const quotationsWithItems = await Promise.all(
      quotations.rows.map(async (q) => {
        const items = await pool.query(
          'SELECT * FROM procurement_quotation_item WHERE cotacao_id = $1',
          [q.id]
        );
        return { ...q, items: items.rows };
      })
    );

    res.json(quotationsWithItems);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Create quotation (with optional file)
app.post('/procurement/orders/:id/quotations', upload.single('ficheiro'), async (req, res) => {
  try {
    const orderId = req.params.id;
    const { fornecedorNome, fornecedorNuit, fornecedorTelefone, fornecedorMorada, fornecedorEmail, moeda, prazoEntregaDias, condicoesPagamento, observacoes, itens } = req.body;

    // Get or create supplier
    let fornecedorId;
    const supplierCheck = await pool.query(
      'SELECT id FROM supplier WHERE nome = $1',
      [fornecedorNome]
    );

    if (supplierCheck.rows.length > 0) {
      fornecedorId = supplierCheck.rows[0].id;
    } else {
      const newSupplier = await pool.query(
        'INSERT INTO supplier (nome, nuit, telefone, morada, email) VALUES ($1, $2, $3, $4, $5) RETURNING id',
        [fornecedorNome, fornecedorNuit || null, fornecedorTelefone, fornecedorMorada, fornecedorEmail || null]
      );
      fornecedorId = newSupplier.rows[0].id;
    }

    // Insert quotation
    const quotationResult = await pool.query(
      'INSERT INTO procurement_quotation (ordem_id, fornecedor_id, moeda, prazo_entrega_dias, condicoes_pagamento, observacoes, status, file_name, file_url, file_size, file_mime_type, file_uploaded_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) RETURNING *',
      [
        orderId,
        fornecedorId,
        moeda || 'MZN',
        prazoEntregaDias,
        condicoesPagamento,
        observacoes,
        'VALIDADA',
        req.file?.originalname || null,
        req.file ? `/uploads/${req.file.filename}` : null,
        req.file?.size || null,
        req.file?.mimetype || null,
        req.file ? new Date() : null
      ]
    );

    const cotacaoId = quotationResult.rows[0].id;

    // Insert quotation items
    if (itens && typeof itens === 'string') {
      const itensParsed = JSON.parse(itens);
      for (const item of itensParsed) {
        await pool.query(
          'INSERT INTO procurement_quotation_item (cotacao_id, ordem_item_id, descricao, quantidade, preco_unitario, iva_aplicado, iva_percentagem) VALUES ($1, $2, $3, $4, $5, $6, $7)',
          [cotacaoId, item.ordemItemId, item.descricao, item.quantidade, item.precoUnitario, item.ivaAplicado || false, item.ivaPercentagem || 0]
        );
      }
    }

    res.status(201).json(quotationResult.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update quotation
app.put('/procurement/orders/:id/quotations/:quotationId', async (req, res) => {
  try {
    const quotationId = req.params.quotationId;
    const { moeda, prazo_entrega_dias, condicoes_pagamento, observacoes, status } = req.body;

    const result = await pool.query(
      'UPDATE procurement_quotation SET moeda = $1, prazo_entrega_dias = $2, condicoes_pagamento = $3, observacoes = $4, status = $5 WHERE id = $6 RETURNING *',
      [moeda, prazo_entrega_dias, condicoes_pagamento, observacoes, status, quotationId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete quotation
app.delete('/procurement/orders/:id/quotations/:quotationId', async (req, res) => {
  try {
    const quotationId = req.params.quotationId;
    await pool.query('DELETE FROM procurement_quotation WHERE id = $1', [quotationId]);
    res.json({ message: 'Quotation deleted' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Download quotation file
app.get('/procurement/orders/:id/quotations/:quotationId/file', async (req, res) => {
  try {
    const quotationId = req.params.quotationId;
    const result = await pool.query('SELECT file_url, file_name, file_size, file_mime_type FROM procurement_quotation WHERE id = $1', [quotationId]);

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    const fileUrl = result.rows[0].file_url;
    if (!fileUrl) {
      return res.status(404).json({ error: 'No file attached' });
    }

    // For dev, just return file info
    res.json({
      file_url: fileUrl,
      file_name: result.rows[0].file_name,
      file_size: result.rows[0].file_size,
      file_mime_type: result.rows[0].file_mime_type,
      download_url: fileUrl
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Replace quotation file
app.put('/procurement/orders/:id/quotations/:quotationId/file', upload.single('ficheiro'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'File is required' });
    }

    const result = await pool.query(
      'UPDATE procurement_quotation SET file_name = $1, file_url = $2, file_size = $3, file_mime_type = $4, file_uploaded_at = CURRENT_TIMESTAMP WHERE id = $5 AND ordem_id = $6 RETURNING *',
      [req.file.originalname, `/uploads/${req.file.filename}`, req.file.size, req.file.mimetype, req.params.quotationId, req.params.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Quotation not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Mixed vendor selection
app.put('/procurement/orders/:id/quotations/select', async (req, res) => {
  try {
    const orderId = req.params.id;
    const { selections } = req.body;

    // Update quotation items as selected
    for (const selection of selections) {
      // Mark all items as not selected
      await pool.query('UPDATE procurement_quotation_item SET selecionado = false WHERE ordem_item_id = $1', [selection.orderItemId]);

      // Mark selected item
      await pool.query('UPDATE procurement_quotation_item SET selecionado = true WHERE id = $1', [selection.quotationItemId]);

      // Update order item with selected quotation
      await pool.query(
        'UPDATE purchase_order_item SET cotacao_id = $1, cotacao_item_id = $2 WHERE id = $3',
        [selection.quotationId, selection.quotationItemId, selection.orderItemId]
      );
    }

    // Update order status
    await pool.query('UPDATE purchase_order SET status = $1 WHERE id = $2', ['APROVADA_PROCUREMENT', orderId]);

    res.json({ message: 'Selection saved' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// =====================================================
// APPROVALS
// =====================================================

app.put('/procurement/orders/:id/approve/procurement', async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE purchase_order SET status = $1 WHERE id = $2 RETURNING *',
      ['APROVADA_PROCUREMENT', req.params.id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/procurement/orders/:id/approve/admin', async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE purchase_order SET status = $1 WHERE id = $2 RETURNING *',
      ['APROVADA_ADMIN', req.params.id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/procurement/orders/:id/approve/accounting', async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE purchase_order SET status = $1 WHERE id = $2 RETURNING *',
      ['APROVADA_CONTABILIDADE', req.params.id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/procurement/orders/:id/reject', async (req, res) => {
  try {
    const result = await pool.query(
      'UPDATE purchase_order SET status = $1 WHERE id = $2 RETURNING *',
      ['REJEITADA', req.params.id]
    );
    res.json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// =====================================================
// WAREHOUSE
// =====================================================

// List warehouse items
app.get('/warehouse/items', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM warehouse_item WHERE ativo = true ORDER BY codigo');
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get warehouse item details
app.get('/warehouse/items/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const item = await pool.query('SELECT * FROM warehouse_item WHERE id = $1', [id]);

    if (item.rows.length === 0) {
      return res.status(404).json({ error: 'Warehouse item not found' });
    }

    const transactions = await pool.query(
      'SELECT * FROM warehouse_transaction WHERE artigo_id = $1 ORDER BY data_movimento DESC',
      [id]
    );
    const alerts = await pool.query(
      'SELECT * FROM warehouse_alert WHERE artigo_id = $1 ORDER BY data_criacao DESC',
      [id]
    );

    res.json({
      ...item.rows[0],
      transactions: transactions.rows,
      alerts: alerts.rows
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get warehouse alerts
app.get('/warehouse/alerts', async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT wa.*, wi.nome FROM warehouse_alert wa JOIN warehouse_item wi ON wa.artigo_id = wi.id WHERE wa.status = $1',
      ['ATIVO']
    );
    res.json(result.rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Record warehouse transaction
app.post('/warehouse/transactions', async (req, res) => {
  try {
    const { artigo_id, tipo_movimento, quantidade, referencia_documento } = req.body;

    // Update quantity
    if (tipo_movimento === 'ENTRADA') {
      await pool.query(
        'UPDATE warehouse_item SET quantidade_atual = quantidade_atual + $1 WHERE id = $2',
        [quantidade, artigo_id]
      );
    } else if (tipo_movimento === 'SAIDA') {
      await pool.query(
        'UPDATE warehouse_item SET quantidade_atual = quantidade_atual - $1 WHERE id = $2',
        [quantidade, artigo_id]
      );
    }

    // Record transaction
    const result = await pool.query(
      'INSERT INTO warehouse_transaction (artigo_id, tipo_movimento, quantidade, referencia_documento, usuario_id) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [artigo_id, tipo_movimento, quantidade, referencia_documento, 1]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// GET /procurement/orders/:id/quotations
app.get('/procurement/orders/:id/quotations', async (req, res) => {
  const { id } = req.params;

  try {
    const orderResult = await pool.query(
      `SELECT id, numero, status FROM purchase_order WHERE id = $1`,
      [id]
    );

    if (orderResult.rows.length === 0) {
      return res.status(404).json({ message: 'Ordem de compra não encontrada.' });
    }

    const result = await pool.query(
      `SELECT
        poi.id                        AS order_item_id,
        poi.descricao                 AS item_descricao,
        poi.quantidade                AS item_quantidade,
        poi.codigo_item,

        pq.id                         AS cotacao_id,
        pq.status                     AS cotacao_status,
        pq.prazo_entrega_dias,
        pq.condicoes_pagamento,
        pq.moeda,
        pq.file_url,
        pq.file_name,
        pq.file_mime_type,

        s.id                          AS fornecedor_id,
        s.nome                        AS fornecedor_nome,

        pqi.id                        AS cotacao_item_id,
        pqi.preco_unitario,
        pqi.total_linha,
        pqi.iva_aplicado,
        pqi.iva_percentagem,
        pqi.selecionado

      FROM purchase_order_item poi
      LEFT JOIN procurement_quotation_item pqi
        ON pqi.ordem_item_id = poi.id
      LEFT JOIN procurement_quotation pq
        ON pq.id = pqi.cotacao_id AND pq.ordem_id = $1
      LEFT JOIN supplier s
        ON s.id = pq.fornecedor_id
      WHERE poi.ordem_id = $1
      ORDER BY poi.id, pq.fornecedor_id`,
      [id]
    );

    const itemsMap = new Map();

    for (const row of result.rows) {
      if (!itemsMap.has(row.order_item_id)) {
        itemsMap.set(row.order_item_id, {
          orderItemId:   row.order_item_id,
          codigoItem:    row.codigo_item,
          descricao:     row.item_descricao,
          quantidade:    row.item_quantidade,
          cotacoes:      [],
        });
      }

      if (!row.cotacao_id) continue;

      const item = itemsMap.get(row.order_item_id);

      item.cotacoes.push({
        cotacaoId:          row.cotacao_id,
        cotacaoItemId:      row.cotacao_item_id,
        status:             row.cotacao_status,
        fornecedor: {
          id:   row.fornecedor_id,
          nome: row.fornecedor_nome,
        },
        precoUnitario:      row.preco_unitario,
        totalLinha:         row.total_linha,
        ivaAplicado:        row.iva_aplicado,
        ivaPercentagem:     row.iva_percentagem,
        prazoEntregaDias:   row.prazo_entrega_dias,
        condicoesPagamento: row.condicoes_pagamento,
        moeda:              row.moeda,
        selecionado:        row.selecionado,
        arquivo: row.file_url ? {
          url:      row.file_url,
          nome:     row.file_name,
          mimeType: row.file_mime_type,
        } : null,
      });
    }

    return res.status(200).json({
      ordem: orderResult.rows[0],
      items: Array.from(itemsMap.values()),
    });

  } catch (err) {
    console.error('[GET /procurement/orders/:id/quotations]', err);
    return res.status(500).json({ message: 'Erro interno do servidor.' });
  }
});


// PUT /procurement/orders/:id/quotations/select
app.put('/procurement/orders/:id/quotations/select', async (req, res) => {
  const { id } = req.params;
  const { selections } = req.body;

  if (!Array.isArray(selections) || selections.length === 0) {
    return res.status(400).json({ message: 'O campo "selections" é obrigatório e deve ser um array.' });
  }

  const client = await pool.connect();

  try {
    await client.query('BEGIN');

    const orderResult = await client.query(
      `SELECT id FROM purchase_order WHERE id = $1`,
      [id]
    );

    if (orderResult.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ message: 'Ordem de compra não encontrada.' });
    }

    for (const sel of selections) {
      const { orderItemId, quotationId, quotationItemId } = sel;

      if (!orderItemId || !quotationId || !quotationItemId) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          message: 'Cada seleção deve conter orderItemId, quotationId e quotationItemId.',
        });
      }

      await client.query(
        `UPDATE procurement_quotation_item
         SET selecionado = false
         WHERE ordem_item_id = $1`,
        [orderItemId]
      );

      await client.query(
        `UPDATE procurement_quotation_item
         SET selecionado = true
         WHERE id = $1 AND cotacao_id = $2`,
        [quotationItemId, quotationId]
      );

      await client.query(
        `UPDATE purchase_order_item
         SET cotacao_id = $1, cotacao_item_id = $2
         WHERE id = $3 AND ordem_id = $4`,
        [quotationId, quotationItemId, orderItemId, id]
      );
    }

    await client.query('COMMIT');

    return res.status(200).json({ message: 'Seleção salva com sucesso.' });

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('[PUT /procurement/orders/:id/quotations/select]', err);
    return res.status(500).json({ message: 'Erro interno do servidor.' });
  } finally {
    client.release();
  }
});

// =====================================================
// ERROR HANDLING
// =====================================================

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: err.message });
});

// Start server
app.listen(PORT, () => {
  console.log(`\n✅ Procurement API running on http://localhost:${PORT}`);
  console.log(`📊 Database: ${process.env.DB_NAME || 'procurement_dev'}`);
  console.log(`\n📚 Available endpoints:`);
  console.log(`   GET    /health`);
  console.log(`   GET    /procurement/orders`);
  console.log(`   POST   /procurement/orders`);
  console.log(`   GET    /procurement/orders/:id`);
  console.log(`   GET    /procurement/orders/:id/quotations`);
  console.log(`   POST   /procurement/orders/:id/quotations`);
  console.log(`   GET    /warehouse/items`);
  console.log(`   GET    /warehouse/alerts`);
  console.log(`\n🎨 Frontend ready to consume!\n`);
});
