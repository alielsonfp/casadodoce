-- Bolo de pamonha é sem lactose e sem farinha de trigo (Graciele, 26/11): mesmo nome e classe dos
-- outros bolos especiais, para "bolo de pamonha sem leite e sem trigo" e "bolo sem glúten" acharem.
-- Preços não mudam (Cliente R$ 55,00 / Revenda R$ 41,56). Pode rodar de novo.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/bolo_pamonha_sem_lactose.sql

UPDATE produtos SET
  nome = 'BOLO DE PAMONHA SEM LACTOSE SEM FARINHA DE TRIGO',
  nome_normalizado = 'bolo de pamonha sem lactose sem farinha de trigo',
  massa = 'Massa de pamonha sem lactose sem farinha de trigo.',
  classe = 'Bolos Especiais (sem lactose/ sem trigo)',
  classe_normalizada = 'bolos especiais (sem lactose/ sem trigo)',
  atualizado_em = datetime('now', 'localtime')
WHERE nome IN ('BOLO DE PAMONHA', 'BOLO DE PAMONHA SEM LACTOSE SEM FARINHA DE TRIGO');

-- Conferência: 2 linhas (Cliente R$ 55,00 e Revenda R$ 41,56) com o nome novo
SELECT id, nome, preco, classe, canal, ativo FROM produtos WHERE nome LIKE 'BOLO DE PAMONHA%' ORDER BY canal;
