-- 0003_clientes.sql: Gestão Completa de Clientes da Casa do Doce

CREATE TABLE IF NOT EXISTS clientes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  telefone TEXT NOT NULL,
  telefone_clean TEXT NOT NULL,
  telefone_sufixo8 TEXT NOT NULL,
  endereco TEXT DEFAULT '',
  criado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  atualizado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

CREATE INDEX IF NOT EXISTS idx_clientes_sufixo8 ON clientes(telefone_sufixo8);
CREATE INDEX IF NOT EXISTS idx_clientes_clean ON clientes(telefone_clean);
CREATE INDEX IF NOT EXISTS idx_clientes_nome ON clientes(nome);

-- Inserção de clientes base para compatibilidade com registros do Chatvolt
INSERT INTO clientes (id, nome, telefone, telefone_clean, telefone_sufixo8, endereco)
VALUES 
  (8888, 'AUTO POSTO OENNING', '4898682253', '4898682253', '98682253', 'Rua Coronel Marcos Rovaris, 450 - Centro - Criciúma/SC'),
  (15655, 'PADARIA BOM GOSTO', '48999891275', '48999891275', '99891275', 'Avenida Governador Ivo Silveira, 410 - Centro - Içara/SC'),
  (17120, 'Alielson Fereira Pequeno', '11999998888', '11999998888', '99998888', 'Rua de Testes, 100 - Centro - Criciúma/SC (registro de teste)'),
  (17124, 'PADARIA MODELO LTDA', '48999887766', '48999887766', '99887766', 'Rua Marechal Deodoro, 100 - Centro - Criciúma/SC')
ON CONFLICT(id) DO NOTHING;
