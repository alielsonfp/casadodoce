-- Copinho trufado no canal Cliente: o catálogo tem 12 sabores a R$ 2,50, o sistema só tinha 8.
-- Faltavam Uva preto, Cereja preto, Maracujá e Morango preto (no Revenda os 12 já existem).
-- Maracujá e Morango preto levam "(COPINHO TRUFADO)" no nome, como Coco, Café, Nozes e Morango branco,
-- para não se confundir com outros produtos de maracujá e com o morango ao leite (doce especial).
-- Pode rodar de novo: produto que já existe é pulado.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/copinho_trufado_cliente.sql

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'UVA PRETO', '', '', '', '', 'R$ 2,50', 2.5, '', 'COPINHO TRUFADO', 'Doces', 'Cliente', 0, 1, 'uva preto', 'copinho trufado', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'UVA PRETO' AND canal = 'Cliente' AND classe = 'COPINHO TRUFADO');

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'CEREJA PRETO', '', '', '', '', 'R$ 2,50', 2.5, '', 'COPINHO TRUFADO', 'Doces', 'Cliente', 0, 1, 'cereja preto', 'copinho trufado', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'CEREJA PRETO' AND canal = 'Cliente' AND classe = 'COPINHO TRUFADO');

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'MARACUJÁ (COPINHO TRUFADO)', '', '', '', '', 'R$ 2,50', 2.5, '', 'COPINHO TRUFADO', 'Doces', 'Cliente', 0, 1, 'maracuja (copinho trufado)', 'copinho trufado', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'MARACUJÁ (COPINHO TRUFADO)' AND canal = 'Cliente');

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'MORANGO PRETO (COPINHO TRUFADO)', '', '', '', '', 'R$ 2,50', 2.5, '', 'COPINHO TRUFADO', 'Doces', 'Cliente', 0, 1, 'morango preto (copinho trufado)', 'copinho trufado', '', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'MORANGO PRETO (COPINHO TRUFADO)' AND canal = 'Cliente');

-- Conferência: tem que listar 12 sabores, todos R$ 2,50
SELECT id, nome, preco, ativo FROM produtos WHERE canal = 'Cliente' AND classe = 'COPINHO TRUFADO' ORDER BY nome;
