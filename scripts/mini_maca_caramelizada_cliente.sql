-- Cliente: a MINI MAÇÃ CARAMELIZADA (R$ 4,00) estava na classe "COPINHOS DE COLHER".
-- No catálogo 2027 ela é da linha Mini maçã caramelizada, como no Revenda. Na classe errada,
-- "mini maçã do amor" perguntava entre a Maçã do Amor e o Morango do Amor grandes (R$ 10,00).
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/mini_maca_caramelizada_cliente.sql

UPDATE produtos SET classe = 'MINI MAÇÃ CARAMELIZADA', classe_normalizada = 'mini maca caramelizada', atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND nome = 'MINI MAÇÃ CARAMELIZADA';

-- Conferência: mesma classe nos dois canais
SELECT id, nome, preco, classe, canal, ativo FROM produtos WHERE nome = 'MINI MAÇÃ CARAMELIZADA' ORDER BY canal;
