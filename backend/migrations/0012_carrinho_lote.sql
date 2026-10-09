-- 0012_carrinho_lote.sql
-- Validação/gravação de itens em lote no carrinho do chatbot.
-- Rodar UMA vez no remoto (ALTER TABLE repetido dá "duplicate column name"):
--   npx wrangler d1 execute casadodoce-db --remote --file=migrations/0012_carrinho_lote.sql

-- 1) dados da encomenda que antes só iam para a observação, e o canal do carrinho
--    (um carrinho de Revenda não pode receber item com preço de Cliente)
ALTER TABLE carrinhos ADD COLUMN canal TEXT;
ALTER TABLE carrinhos ADD COLUMN periodo_entrega TEXT;
ALTER TABLE carrinhos ADD COLUMN horario_entrega TEXT;

-- 2) agrupamento de variações no catálogo (ex.: TORTA DECORADA P/M/G no mesmo
--    grupo "TORTA DECORADA"). Ficam vazios até a revisão comercial; enquanto
--    isso a API bloqueia a ambiguidade em vez de escolher o primeiro cadastro.
--    tipo_variacao: livre (ex.: tamanho, quantidade_doces); valor_variacao: o rótulo da opção.
ALTER TABLE produtos ADD COLUMN grupo_variacao TEXT;
ALTER TABLE produtos ADD COLUMN tipo_variacao TEXT;
ALTER TABLE produtos ADD COLUMN valor_variacao TEXT;
CREATE INDEX IF NOT EXISTS idx_produtos_grupo_variacao ON produtos(canal, grupo_variacao);

-- 3) idempotência: a mesma mensagem do cliente não grava itens duas vezes.
--    resposta_json guarda a resposta original, devolvida de novo na repetição.
CREATE TABLE IF NOT EXISTS chatbot_operacoes (
  conversation_id TEXT NOT NULL,
  source_message_id TEXT NOT NULL,
  tipo_operacao TEXT NOT NULL,
  request_id TEXT,
  resposta_json TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  PRIMARY KEY (conversation_id, source_message_id, tipo_operacao)
);

INSERT OR IGNORE INTO d1_migrations (name) VALUES ('0012_carrinho_lote.sql');
