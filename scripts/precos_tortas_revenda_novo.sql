-- Tortas Revenda: preços do PDF novo "REVENDA TORTAS Casa do Doce.pdf" enviado pela Graciele (04/11/2026).
-- Conferido no PDF: o resto das tortas, bolos de pote e bentôs já estava igual.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/precos_tortas_revenda_novo.sql

UPDATE produtos SET preco = 'R$ 57,80', preco_numerico = 57.8, atualizado_em = datetime('now', 'localtime') WHERE id = 801 AND canal = 'Revenda' AND nome = 'TORTA BRIGADEIRO GOURMET';
UPDATE produtos SET preco = 'R$ 67,15', preco_numerico = 67.15, atualizado_em = datetime('now', 'localtime') WHERE id = 802 AND canal = 'Revenda' AND nome = 'TORTA CAFÉ DELÍCIA';
UPDATE produtos SET preco = 'R$ 63,15', preco_numerico = 63.15, atualizado_em = datetime('now', 'localtime') WHERE id = 803 AND canal = 'Revenda' AND nome = 'TORTA FERRERO';
UPDATE produtos SET preco = 'R$ 50,15', preco_numerico = 50.15, atualizado_em = datetime('now', 'localtime') WHERE id = 804 AND canal = 'Revenda' AND nome = 'TORTA LIMÃO';
UPDATE produtos SET preco = 'R$ 67,15', preco_numerico = 67.15, atualizado_em = datetime('now', 'localtime') WHERE id = 805 AND canal = 'Revenda' AND nome = 'TORTA MAGNIFICA';
UPDATE produtos SET preco = 'R$ 58,65', preco_numerico = 58.65, atualizado_em = datetime('now', 'localtime') WHERE id = 806 AND canal = 'Revenda' AND nome = 'TORTA MARTA ROCHA';
UPDATE produtos SET preco = 'R$ 58,65', preco_numerico = 58.65, atualizado_em = datetime('now', 'localtime') WHERE id = 807 AND canal = 'Revenda' AND nome = 'TORTA MESCLADA';
UPDATE produtos SET preco = 'R$ 58,65', preco_numerico = 58.65, atualizado_em = datetime('now', 'localtime') WHERE id = 808 AND canal = 'Revenda' AND nome = 'TORTA PRESTÍGIO';
UPDATE produtos SET preco = 'R$ 50,15', preco_numerico = 50.15, atualizado_em = datetime('now', 'localtime') WHERE id = 809 AND canal = 'Revenda' AND nome = 'TORTA QUATRO LEITES';
UPDATE produtos SET preco = 'R$ 67,15', preco_numerico = 67.15, atualizado_em = datetime('now', 'localtime') WHERE id = 810 AND canal = 'Revenda' AND nome = 'TORTA QUATRO LEITES TRUFADA';
-- TORTA CHEESECAKE DE MORANGO: 58,65 -> 67,15 (página 8 do PDF)
UPDATE produtos SET preco = 'R$ 67,15', preco_numerico = 67.15, atualizado_em = datetime('now', 'localtime') WHERE id = 820 AND canal = 'Revenda' AND nome = 'TORTA CHEESECAKE DE MORANGO';
-- bolo de pote BRIGADEIRO SEM LACTOSE / SEM TRIGO: 67,15 -> 58,65
UPDATE produtos SET preco = 'R$ 58,65', preco_numerico = 58.65, atualizado_em = datetime('now', 'localtime') WHERE id = 854 AND canal = 'Revenda' AND nome = 'BRIGADEIRO SEM LACTOSE / SEM TRIGO';
