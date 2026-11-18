-- Catálogos 2027 de Cliente, versão de 18/11/2026 (comparados com a versão de 11/11):
--   Doces:    Mini trufas 2,90 -> 3,50; Copinho trufado 2,50 -> 3,50
--   Salgados: Mini pão de queijo 1,00 -> 1,50; Saltenhas 15,00 -> 16,50; "CUCA" virou "CUCA DE CAMARÃO" (mesmo preço)
--   Bolos:    saiu o Pão de leite condensado (não estava cadastrado)
--   Tortas:   só a correção do texto "R$ 97,50,00" (preço igual)
-- Só canal Cliente. Pode rodar de novo.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/catalogo_cliente_18nov.sql

UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND classe = 'MINI TRUFAS';

UPDATE produtos SET preco = 'R$ 3,50', preco_numerico = 3.5, atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND classe = 'COPINHO TRUFADO';

UPDATE produtos SET preco = 'R$ 1,50', preco_numerico = 1.5, atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND nome = 'PÃO DE QUEIJO (Mini pão de queijo)';

UPDATE produtos SET preco = 'R$ 16,50', preco_numerico = 16.5, atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND nome LIKE 'SALTENHAS (%';

UPDATE produtos SET nome = 'CUCA DE CAMARÃO', nome_normalizado = 'cuca de camarao', atualizado_em = datetime('now', 'localtime')
WHERE canal = 'Cliente' AND nome = 'CUCA (Camarão com requeijão e creme de leite)';

-- Conferência: mini trufas e copinho 3,50; pão de queijo 1,50; saltenhas 16,50; cuca de camarão 145,00
SELECT nome, preco, classe, ativo FROM produtos
WHERE canal = 'Cliente' AND (classe IN ('MINI TRUFAS', 'COPINHO TRUFADO') OR nome LIKE 'SALTENHAS (%'
  OR nome IN ('PÃO DE QUEIJO (Mini pão de queijo)', 'CUCA DE CAMARÃO'))
ORDER BY classe, nome;
