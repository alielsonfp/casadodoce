-- Morango cravejado (doce especial, sem tamanho) a R$ 8,00 no Cliente e no Revenda.
-- A busca também acha "cravejado de morango".
-- Pode rodar de novo: produto que já existe é pulado.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/morango_cravejado.sql

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'MORANGO CRAVEJADO', '', '', '', '', 'R$ 8,00', 8, '', 'DOCES ESPECIAIS', 'Doces', 'Cliente', 0, 1, 'morango cravejado', 'doces especiais', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'MORANGO CRAVEJADO' AND canal = 'Cliente');

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'MORANGO CRAVEJADO', '', '', '', '', 'R$ 8,00', 8, '', 'DOCES ESPECIAIS', 'Doces', 'Revenda', 0, 1, 'morango cravejado', 'doces especiais', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'MORANGO CRAVEJADO' AND canal = 'Revenda');

-- Conferência: tem que listar 2 linhas (Cliente e Revenda), R$ 8,00, ativo 1
SELECT id, nome, preco, canal, ativo FROM produtos WHERE nome = 'MORANGO CRAVEJADO' ORDER BY canal;
