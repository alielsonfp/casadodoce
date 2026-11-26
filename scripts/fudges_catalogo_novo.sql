-- Fudges: vale o catálogo novo (Graciele, 26/11): R$ 10,00 a unidade, acima de 20 unidades.
-- Sai o cadastro de R$ 9,00 e o de R$ 10,00 passa a se chamar só FUDGES. O mínimo de 20 é
-- conferido pelo sistema (QUANTIDADES_MINIMAS em carrinhoLote.ts). Pode rodar de novo.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/fudges_catalogo_novo.sql

UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND nome = 'FUDGES' AND preco_numerico = 9;

UPDATE produtos SET nome = 'FUDGES', nome_normalizado = 'fudges', atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND nome = 'FUDGES (a unidade)' AND preco_numerico = 10;

-- Conferência: um FUDGES ativo a R$ 10,00
SELECT id, nome, preco, canal, ativo FROM produtos WHERE nome LIKE 'FUDGES%' ORDER BY canal, ativo DESC;
