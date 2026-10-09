-- 0008_personalizado.sql
-- Produtos personalizados (bento cake, torta decorada, cesta personalizada,
-- barra com mensagem, linha presente personalizada).
--
-- DOCUMENTAÇÃO: estas colunas JÁ FORAM APLICADAS manualmente no D1 remoto
-- (via console). Este arquivo existe só para registrar o schema. Não rodar
-- os ALTER TABLE abaixo de novo no remoto: dá "duplicate column name".
-- Em bancos novos/locais (recriados a partir de 0001..0007), execute-os.
--
-- No remoto esta migration foi marcada como aplicada em d1_migrations:
--   INSERT OR IGNORE INTO d1_migrations (name) VALUES ('0008_personalizado.sql');
--
-- ALTER TABLE produtos ADD COLUMN personalizado INTEGER DEFAULT 0;
-- ALTER TABLE produtos ADD COLUMN tipo_personalizado TEXT;
--
-- Valores válidos de tipo_personalizado: bento_cake, torta_decorada,
-- cesta_personalizada, barra_com_mensagem, linha_presente_personalizada.

SELECT 1;
