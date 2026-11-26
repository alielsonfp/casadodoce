-- Auditoria do catálogo (26/11): nomes que faziam o sistema pegar o produto errado ou perguntar
-- sem necessidade. Busca pelos nomes (não pelos ids) e pode rodar de novo.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/auditoria_catalogo_26nov.sql

-- 1. Bolos de pote cadastrados só com o sabor ("MORANGO 1kg" pegava o bolo de pote no lugar da torta)
UPDATE produtos SET nome = 'BOLO DE POTE 4 LEITES', nome_normalizado = 'bolo de pote 4 leites', atualizado_em = datetime('now', 'localtime')
WHERE nome = '4 LEITES' AND classe LIKE '%POTE%';
UPDATE produtos SET nome = 'BOLO DE POTE BRIGADEIRO COM MORANGO', nome_normalizado = 'bolo de pote brigadeiro com morango', atualizado_em = datetime('now', 'localtime')
WHERE nome = 'BRIGADEIRO COM MORANGO' AND classe LIKE '%POTE%';
UPDATE produtos SET nome = 'BOLO DE POTE MORANGO', nome_normalizado = 'bolo de pote morango', atualizado_em = datetime('now', 'localtime')
WHERE nome = 'MORANGO' AND classe LIKE '%POTE%';
UPDATE produtos SET nome = 'BOLO DE POTE BRIGADEIRO SEM LACTOSE SEM FARINHA DE TRIGO', nome_normalizado = 'bolo de pote brigadeiro sem lactose sem farinha de trigo', atualizado_em = datetime('now', 'localtime')
WHERE nome = 'BRIGADEIRO SEM LACTOSE / SEM TRIGO' AND classe LIKE '%POTE%';
UPDATE produtos SET nome = 'BOLO DE POTE LIMÃO SEM LACTOSE SEM FARINHA DE TRIGO', nome_normalizado = 'bolo de pote limao sem lactose sem farinha de trigo', atualizado_em = datetime('now', 'localtime')
WHERE nome = 'LIMÃO SEM LACTOSE / SEM TRIGO' AND classe LIKE '%POTE%';

-- 2. Torta sem "TORTA" no nome
UPDATE produtos SET nome = 'TORTA LEITE NINHO E CREME DE AVELÃ', nome_normalizado = 'torta leite ninho e creme de avela', atualizado_em = datetime('now', 'localtime')
WHERE nome = 'LEITE NINHO E CREME DE AVELÃ' AND catalogo = 'Tortas';

-- 3. Cup cake: a Linha Presente tinha cópias ("CUP CAKE" duas vezes, a pergunta era "R$ 7,00 ou
-- R$ 11,50?") do CUP CAKE G (R$ 11,50) e CUP CAKE P (R$ 7,00) do catálogo de bolos: as cópias saem
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime')
WHERE nome IN ('CUP CAKE', 'CUP CAKE GRANDE', 'CUP CAKE PEQUENO') AND catalogo = 'Linha Presente' AND canal = 'Cliente'
  AND EXISTS (SELECT 1 FROM produtos b WHERE b.ativo = 1 AND b.canal = 'Cliente' AND b.nome IN ('CUP CAKE G', 'CUP CAKE P') AND b.preco_numerico = produtos.preco_numerico);

-- 4. Bisnaga: a de R$ 11,50 é a opção sem lactose
UPDATE produtos SET nome = 'BISNAGA DE BRIGADEIRO SEM LACTOSE (30g)', nome_normalizado = 'bisnaga de brigadeiro sem lactose (30g)', atualizado_em = datetime('now', 'localtime')
WHERE nome IN ('BISNAGA DE BRIGADEIRO (30g)', 'BISNAGA DE BRIGADEIRO SEM LACTOSE (30g)') AND canal = 'Cliente' AND preco_numerico = 11.5;

-- 5. Cadastros duplicados (mesmo nome, tamanho, preço, classe e canal): fica o mais antigo
UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime')
WHERE ativo = 1 AND EXISTS (
  SELECT 1 FROM produtos o
  WHERE o.ativo = 1 AND o.id < produtos.id AND o.canal = produtos.canal AND o.nome = produtos.nome
    AND IFNULL(o.tamanho, '') = IFNULL(produtos.tamanho, '') AND IFNULL(o.preco, '') = IFNULL(produtos.preco, '')
    AND IFNULL(o.classe, '') = IFNULL(produtos.classe, '')
);

-- Conferência
SELECT id, nome, preco, canal, ativo FROM produtos
WHERE nome LIKE 'BOLO DE POTE%' OR nome LIKE 'TORTA LEITE NINHO%' OR nome LIKE 'CUP CAKE%' OR nome LIKE 'BISNAGA%' OR nome LIKE 'MINI ASSADO SEM LACTOSE%'
ORDER BY canal, nome, id;
