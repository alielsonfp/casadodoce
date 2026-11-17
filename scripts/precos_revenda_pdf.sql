-- Revenda: preços do banco iguais aos dos PDFs de Revenda no Drive (conferidos em 04/11/2026).
-- Tortas, bolos, salgados e cestas já batiam com os PDFs; só estes doces estavam diferentes.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/precos_revenda_pdf.sql

-- MAÇÃ DO AMOR: 3,70 -> 10,00 (PDF: R$ 10,00 UNI)
UPDATE produtos SET preco = 'R$ 10,00', preco_numerico = 10, atualizado_em = datetime('now', 'localtime') WHERE id = 603 AND canal = 'Revenda' AND nome = 'MAÇA DO AMOR';
-- MORANGO DO AMOR: 3,70 -> 10,00 (PDF: R$ 10,00 UNI)
UPDATE produtos SET preco = 'R$ 10,00', preco_numerico = 10, atualizado_em = datetime('now', 'localtime') WHERE id = 604 AND canal = 'Revenda' AND nome = 'MORANGO DO AMOR';
-- NOZES OU DOCE DE LEITE: 2,55 -> 4,15 (no PDF é o BEM CASADO, sabores nozes ou doce de leite)
UPDATE produtos SET preco = 'R$ 4,15', preco_numerico = 4.15, atualizado_em = datetime('now', 'localtime') WHERE id = 655 AND canal = 'Revenda' AND nome = 'NOZES OU DOCE DE LEITE';
