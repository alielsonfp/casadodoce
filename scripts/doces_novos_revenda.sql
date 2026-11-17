-- Doces dos catálogos de Doces que faltavam no sistema (aprovado pela Graciele em 04/11/2026).
-- Revenda: Unicórnio 3,40, Trufa à Francesa 3,06, Bombom sem lactose 4,25 (catálogo de Revenda).
-- Cliente: Unicórnio 4,00 e Bombom sem lactose 5,00 (catálogo de Cliente); a Trufa à Francesa de Cliente já existe (id 415).
-- Pode rodar de novo: produto que já existe (mesmo nome e canal) é pulado.
-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/doces_novos_revenda.sql

INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo, nome_normalizado, classe_normalizada, recheio_normalizado, personalizado, preco_tipo, atualizado_em)
SELECT v.nome, '', '', v.recheio, '', v.preco, v.valor, '', v.classe, 'Doces', v.canal, 0, 1, v.norm, v.classe_norm, v.recheio_norm, 0, 'fixo', datetime('now', 'localtime')
FROM (
  SELECT 'UNICÓRNIO' AS nome, 'unicornio' AS norm, 'DOCES INFANTIS' AS classe, 'doces infantis' AS classe_norm, '' AS recheio, '' AS recheio_norm, 'Revenda' AS canal, 'R$ 3,40' AS preco, 3.4 AS valor
  UNION ALL SELECT 'UNICÓRNIO', 'unicornio', 'DOCES INFANTIS', 'doces infantis', '', '', 'Cliente', 'R$ 4,00', 4
  UNION ALL SELECT 'BOMBOM SEM LACTOSE', 'bombom sem lactose', 'BOMBOM SEM LACTOSE', 'bombom sem lactose', '', '', 'Revenda', 'R$ 4,25', 4.25
  UNION ALL SELECT 'BOMBOM SEM LACTOSE', 'bombom sem lactose', 'BOMBOM SEM LACTOSE', 'bombom sem lactose', '', '', 'Cliente', 'R$ 5,00', 5
  UNION ALL SELECT 'TRUFA À FRANCESA', 'trufa a francesa', 'TRUFA À FRANCESA', 'trufa a francesa',
    'Sabores: ao leite, avelã, café, maracujá, pistache', 'sabores: ao leite, avela, cafe, maracuja, pistache', 'Revenda', 'R$ 3,06', 3.06
) v
WHERE NOT EXISTS (SELECT 1 FROM produtos p WHERE p.nome = v.nome AND p.canal = v.canal);
