-- 0010_clientes_telefones.sql
-- Telefones adicionais por cliente (o principal continua em clientes.telefone)

CREATE TABLE IF NOT EXISTS clientes_telefones (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  cliente_id INTEGER NOT NULL,
  telefone TEXT NOT NULL,
  telefone_clean TEXT NOT NULL,
  telefone_sufixo8 TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_clientes_telefones_sufixo8 ON clientes_telefones(telefone_sufixo8);
CREATE INDEX IF NOT EXISTS idx_clientes_telefones_cliente ON clientes_telefones(cliente_id);
