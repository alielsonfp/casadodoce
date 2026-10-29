-- Catálogo normal (canal Cliente) com os valores do catálogo de Natal, aprovado pela Graciele em 29/10/2026.
-- Bentô cake: 26,00 e sem lactose 29,50 (confirmado pela Graciele); Kit Bento Cake continua 30,50.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/precos_catalogo_normal_natal.sql

-- ALFAJOR (80g): 7,50 -> 8,00
UPDATE produtos SET preco = 'R$ 8,00', preco_numerico = 8, atualizado_em = datetime('now', 'localtime') WHERE id = 391 AND nome = 'ALFAJOR (80g)';
-- CAIXA BOLACHAS DECORADAS (160g): 26,00 -> 32,00
UPDATE produtos SET preco = 'R$ 32,00', preco_numerico = 32, atualizado_em = datetime('now', 'localtime') WHERE id = 423 AND nome = 'CAIXA BOLACHAS DECORADAS (160g)';
-- BOLACHA ESPECIAL (100g): 10,00 -> 12,00
UPDATE produtos SET preco = 'R$ 12,00', preco_numerico = 12, atualizado_em = datetime('now', 'localtime') WHERE id = 428 AND nome = 'BOLACHA ESPECIAL (100g)';
-- PÃO DE MEL (60g) R$ 7,00 -> PÃO DE MEL (80g) R$ 7,50
UPDATE produtos SET nome = 'PÃO DE MEL (80g)', nome_normalizado = 'pao de mel (80g)', preco = 'R$ 7,50', preco_numerico = 7.5, atualizado_em = datetime('now', 'localtime') WHERE id = 392 AND nome = 'PÃO DE MEL (60g)';
-- BENTÔ CAKE: 29,50 -> 26,00
UPDATE produtos SET preco = 'R$ 26,00', preco_numerico = 26, atualizado_em = datetime('now', 'localtime') WHERE id = 248 AND nome = 'BENTÔ CAKE';
-- BENTÔ CAKE - Sem Lactose: 30,50 -> 29,50
UPDATE produtos SET preco = 'R$ 29,50', preco_numerico = 29.5, atualizado_em = datetime('now', 'localtime') WHERE id = 249 AND nome = 'BENTÔ CAKE - Sem Lactose';
