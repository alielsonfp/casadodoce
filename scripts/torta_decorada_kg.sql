-- Torta decorada não tem tamanho P/M/G: o catálogo diz só "TORTAS DECORADAS (CONSULTE MODELOS)" e torta é por kg.
-- A P de cada canal vira "TORTA DECORADA" (por kg, preço sob consulta); M e G são desativadas.
-- Pode rodar de novo.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/torta_decorada_kg.sql

UPDATE produtos SET nome = 'TORTA DECORADA', nome_normalizado = 'torta decorada', tamanho = '', unidade = 'kg',
  atualizado_em = datetime('now', 'localtime')
WHERE classe = 'TORTAS DECORADAS' AND nome = 'TORTA DECORADA P';

UPDATE produtos SET ativo = 0, atualizado_em = datetime('now', 'localtime')
WHERE classe = 'TORTAS DECORADAS' AND nome IN ('TORTA DECORADA M', 'TORTA DECORADA G');

-- Conferência: TORTA DECORADA ativa (kg) no Cliente e no Revenda; M e G com ativo 0
SELECT id, nome, tamanho, unidade, preco, canal, ativo FROM produtos WHERE classe = 'TORTAS DECORADAS' ORDER BY canal, ativo DESC, nome;
