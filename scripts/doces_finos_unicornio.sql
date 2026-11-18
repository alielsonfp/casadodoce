-- Respostas da Graciele (18/11/2026):
-- 1. Doces finos: um produto só para todos os modelos ("nome para todos"); o modelo vai na observação.
--    Cliente R$ 3,50 (catálogo 2027 de Cliente), Revenda R$ 2,55 (catálogo de Revenda).
-- 2. Unicórnio fora de linha: desativado também no Revenda (no Cliente já estava).
-- Pode rodar de novo.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/doces_finos_unicornio.sql

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'DOCE FINO', '', '', 'Modelos do catálogo (informar o modelo na observação)', '', 'R$ 3,50', 3.5, 'unidade', 'DOCES FINOS', 'Doces', 'Cliente', 0, 1, 'doce fino', 'doces finos', 'modelos do catalogo (informar o modelo na observacao)', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'DOCE FINO' AND canal = 'Cliente');

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'DOCE FINO', '', '', 'Modelos do catálogo (informar o modelo na observação)', '', 'R$ 2,55', 2.55, 'unidade', 'DOCES FINOS', 'Doces', 'Revenda', 0, 1, 'doce fino', 'doces finos', 'modelos do catalogo (informar o modelo na observacao)', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'DOCE FINO' AND canal = 'Revenda');

UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime')
WHERE nome = 'UNICÓRNIO' AND classe = 'DOCES INFANTIS';

-- Conferência: DOCE FINO ativo nos 2 canais (3,50 e 2,55); UNICÓRNIO com ativo 0 nos 2
SELECT id, nome, preco, canal, ativo FROM produtos WHERE nome IN ('DOCE FINO', 'UNICÓRNIO') ORDER BY nome, canal;
