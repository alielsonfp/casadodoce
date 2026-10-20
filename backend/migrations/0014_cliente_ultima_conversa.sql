-- 0014_cliente_ultima_conversa.sql
-- Última conversa do Chatvolt em que o cliente foi consultado/cadastrado.
-- Na aprovação/revogação de Revenda pelo painel, a API grava o "canal" dela.
-- Rodar UMA vez no remoto, ANTES do deploy (ALTER TABLE repetido dá "duplicate column name"):
--   npx wrangler d1 execute casadodoce-db --remote --file=migrations/0014_cliente_ultima_conversa.sql

ALTER TABLE clientes ADD COLUMN ultima_conversa_id TEXT;

INSERT OR IGNORE INTO d1_migrations (name) VALUES ('0014_cliente_ultima_conversa.sql');
