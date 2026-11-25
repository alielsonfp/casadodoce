-- Linha Presente 2027 (PDF "2027 Linha presente - Clientes", 24/11): só o que mudou em relação ao sistema.
-- Pode rodar de novo: os UPDATEs dão o mesmo resultado e os INSERTs pulam o que já existe.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/linha_presente_2027.sql

-- Mini trufas 2,90 -> 3,50 (as da linha Doces já foram no SQL de 18/11)
UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND catalogo = 'Linha Presente' AND nome = 'MINI TRUFAS';

-- Caixa bolachas decoradas 29,90 -> 32,00
UPDATE produtos SET preco = 'R$ 32,00', preco_numerico = 32, atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND catalogo = 'Linha Presente' AND nome = 'CAIXA BOLACHAS DECORADAS (160g)';

-- Voucher Doce Café 69,90 -> 75,00
UPDATE produtos SET preco = 'R$ 75,00', preco_numerico = 75, atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND nome = 'Voucher Doce Café (café colonial)';

-- Cookies da casa (gotas de chocolate) volta ao catálogo a 11,50; cookies de chocolate saiu do catálogo
UPDATE produtos SET preco = 'R$ 11,50', preco_numerico = 11.5, ativo = 1, atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND catalogo = 'Linha Presente' AND nome = 'COOKIES DA CASA (100g)';
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND catalogo = 'Linha Presente' AND nome = 'COOKIES DE CHOCOLATE (100g)';

-- Cookies gourmet (novo): avelã, brigadeiro, maracujá ou red velvet 9,50; pistache 10,50 (a unidade)
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'COOKIES GOURMET', '', '', 'Avelã; Brigadeiro; Maracujá; Red velvet', '', 'R$ 9,50', 9.5, '', 'Linha Presente', 'Linha Presente', 'Cliente', 0, 1, 'cookies gourmet', 'linha presente', 'avela; brigadeiro; maracuja; red velvet', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'COOKIES GOURMET' AND canal = 'Cliente');

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT 'COOKIES GOURMET PISTACHE', '', '', 'Pistache', '', 'R$ 10,50', 10.5, '', 'Linha Presente', 'Linha Presente', 'Cliente', 0, 1, 'cookies gourmet pistache', 'linha presente', 'pistache', 0, 'fixo', datetime('now', 'localtime')
WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE nome = 'COOKIES GOURMET PISTACHE' AND canal = 'Cliente');

-- Conferência: 8 linhas com os preços novos (cookies de chocolate com ativo 0)
SELECT id, nome, preco, ativo FROM produtos
WHERE canal = 'Cliente' AND nome IN ('MINI TRUFAS', 'CAIXA BOLACHAS DECORADAS (160g)', 'Voucher Doce Café (café colonial)', 'COOKIES DA CASA (100g)', 'COOKIES DE CHOCOLATE (100g)', 'COOKIES GOURMET', 'COOKIES GOURMET PISTACHE')
  AND (catalogo = 'Linha Presente' OR nome LIKE 'Voucher%')
ORDER BY nome;
