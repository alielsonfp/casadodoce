-- Doces especiais: saem de "Consulte" e passam a ter o preço dos catálogos de Doces (Cliente e Revenda), 04/11/2026.
-- Morango ao leite e morango branco ganham tamanho: o cadastro atual vira M e entra um P (como os doces simples).
-- A linha genérica "DOCES ESPECIAIS" (ids 80 e 605) continua "Consulte".
-- Pode rodar de novo: os UPDATE repetem o mesmo valor e o P só entra se ainda não existir.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/doces_especiais_revenda.sql

-- Revenda
UPDATE produtos SET preco = 'R$ 3,40', preco_numerico = 3.4, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE id IN (606, 609, 613, 614) AND canal = 'Revenda';
UPDATE produtos SET preco = 'R$ 3,23', preco_numerico = 3.23, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE id = 612 AND canal = 'Revenda' AND nome = 'ABACAXI';
UPDATE produtos SET tamanho = 'M', preco = 'R$ 3,32', preco_numerico = 3.32, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE id IN (610, 611) AND canal = 'Revenda';

-- Cliente
UPDATE produtos SET preco = 'R$ 4,00', preco_numerico = 4, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE id IN (81, 84, 88, 89) AND canal = 'Cliente';
UPDATE produtos SET preco = 'R$ 3,80', preco_numerico = 3.8, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE id = 87 AND canal = 'Cliente' AND nome = 'ABACAXI';
UPDATE produtos SET tamanho = 'M', preco = 'R$ 3,90', preco_numerico = 3.9, sob_consulta = 0, preco_tipo = 'fixo', atualizado_em = datetime('now', 'localtime') WHERE id IN (85, 86) AND canal = 'Cliente';

-- Morango P (tamanho festa, mini): cópia do M com tamanho e preço do P
INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT m.nome, 'P', m.massa, m.recheio, m.cobertura,
  CASE m.canal WHEN 'Revenda' THEN 'R$ 2,30' ELSE 'R$ 2,70' END,
  CASE m.canal WHEN 'Revenda' THEN 2.3 ELSE 2.7 END,
  m.unidade, m.classe, m.catalogo, m.canal, 0, 1, m.nome_normalizado, m.classe_normalizada, m.recheio_normalizado, 0, 'fixo', datetime('now', 'localtime')
FROM produtos m
WHERE m.id IN (85, 86, 610, 611)
  AND NOT EXISTS (SELECT 1 FROM produtos p WHERE p.nome = m.nome AND p.canal = m.canal AND p.tamanho = 'P');
