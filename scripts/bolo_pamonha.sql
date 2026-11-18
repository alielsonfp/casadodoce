-- Bolo de pamonha (por kg, como os outros bolos): Cliente R$ 55,00 e Revenda R$ 41,56 (Graciele, 18/11).
-- Pode rodar de novo: produto que já existe é pulado.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/bolo_pamonha.sql

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'BOLO DE PAMONHA', '', '', '', '', 'R$ 55,00', 55, 'kg', 'Bolos', 'Bolos', 'Cliente', 0, 1, 'bolo de pamonha', 'bolos', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'BOLO DE PAMONHA' AND canal = 'Cliente');

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'BOLO DE PAMONHA', '', '', '', '', 'R$ 41,56', 41.56, 'kg', 'Bolos', 'Bolos', 'Revenda', 0, 1, 'bolo de pamonha', 'bolos', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'BOLO DE PAMONHA' AND canal = 'Revenda');

-- Conferência: tem que listar 2 linhas (Cliente R$ 55,00 e Revenda R$ 41,56), kg, ativo 1
SELECT id, nome, preco, unidade, canal, ativo FROM produtos WHERE nome = 'BOLO DE PAMONHA' ORDER BY canal;
