-- Quindim do canal Cliente vira um produto só com dois tamanhos, como o brigadeiro.
-- Antes: QUINDIM (R$ 3,00, sem tamanho) e QUINDIM GRANDE (50g) (R$ 6,50, sem tamanho).
-- O Intérprete manda "quindim" com tamanho G e o sistema ignorava o tamanho: cobrava R$ 3,00.
-- Depois: QUINDIM P = R$ 3,00 e QUINDIM G (50g) = R$ 6,50. "Quindim" sozinho pergunta o tamanho.
-- Revenda não muda. Pode rodar de novo.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/quindim_tamanhos.sql

UPDATE produtos SET tamanho = 'P', atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND nome = 'QUINDIM' AND COALESCE(tamanho, '') = '' AND preco_numerico = 3;

UPDATE produtos SET nome = 'QUINDIM', tamanho = 'G', massa = 'Grande (50g)', nome_normalizado = 'quindim', atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND nome = 'QUINDIM GRANDE (50g)';

-- Conferência: devem sair QUINDIM P R$ 3,00 e QUINDIM G R$ 6,50 (Cliente) e o da Revenda sem mudança
SELECT id, canal, nome, tamanho, massa, preco FROM produtos WHERE nome_normalizado LIKE '%quindim%' ORDER BY canal, tamanho;
