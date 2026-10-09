-- 0009_preco_tipo.sql
-- Classificação de preço por produto: fixo | estimado | sob_consulta.
-- Aplicado manualmente no console do D1 (dash Cloudflare). Rodar o ALTER só uma vez.

ALTER TABLE produtos ADD COLUMN preco_tipo TEXT;

-- 1) padrão: tem preço fechado e não é sob consulta -> fixo
UPDATE produtos SET preco_tipo = 'fixo' WHERE sob_consulta = 0 AND preco_numerico > 0;

-- 2) vendidos por quilo -> estimado (preço do catálogo é por kg)
UPDATE produtos SET preco_tipo = 'estimado' WHERE LOWER(unidade) = 'kg';

-- 3) Monte Seu Presente P/M/G -> estimado (produtos + embalagem, calculado no pedido)
UPDATE produtos SET preco_tipo = 'estimado' WHERE id IN (871, 872, 873);

-- 4) sob consulta: tortas decoradas, cestas personalizadas, doces especiais (Cliente/Revenda), caixas 447-450
UPDATE produtos SET preco_tipo = 'sob_consulta'
WHERE id BETWEEN 859 AND 870 OR id BETWEEN 80 AND 89 OR id BETWEEN 605 AND 614 OR id BETWEEN 447 AND 450;

-- 5) personalizados com preço fixo (bentô cake, kit bentô, barra 50g)
UPDATE produtos SET personalizado = 1, preco_tipo = 'fixo', sob_consulta = 0
WHERE id IN (248, 249, 250, 389, 856, 857, 858);

-- 6) não personalizados: doces especiais, caixas 447-450 e embalagens 438-446
UPDATE produtos SET personalizado = 0
WHERE id BETWEEN 80 AND 89 OR id BETWEEN 605 AND 614 OR id BETWEEN 447 AND 450 OR id BETWEEN 438 AND 446;

INSERT OR IGNORE INTO d1_migrations (name) VALUES ('0009_preco_tipo.sql');
