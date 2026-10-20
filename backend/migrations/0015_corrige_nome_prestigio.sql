-- 0015_corrige_nome_prestigio.sql
-- Erro de digitação no cadastro: "PRESTIGÍO AO LEITE" -> "PRESTÍGIO AO LEITE"
-- (Cliente e Revenda, P e M). nome_normalizado já estava certo.
--   npx wrangler d1 execute casadodoce-db --remote --file=migrations/0015_corrige_nome_prestigio.sql

UPDATE produtos SET nome = 'PRESTÍGIO AO LEITE', atualizado_em = datetime('now', 'localtime')
WHERE nome = 'PRESTIGÍO AO LEITE';

INSERT OR IGNORE INTO d1_migrations (name) VALUES ('0015_corrige_nome_prestigio.sql');
