-- 0016_padroniza_retirada_ou_entrega.sql
-- O chatbot gravava "entrega"/"retirada" em minúsculo e o painel compara com
-- "Entrega"/"Retirada" (pedido de entrega aparecia como retirada e o cupom
-- saía sem endereço). A API passa a gravar padronizado; isto corrige o que já existe.
--   npx wrangler d1 execute casadodoce-db --remote --file=migrations/0016_padroniza_retirada_ou_entrega.sql

UPDATE pedidos SET retirada_ou_entrega = 'Entrega' WHERE LOWER(TRIM(retirada_ou_entrega)) = 'entrega' AND retirada_ou_entrega != 'Entrega';
UPDATE pedidos SET retirada_ou_entrega = 'Retirada' WHERE LOWER(TRIM(retirada_ou_entrega)) = 'retirada' AND retirada_ou_entrega != 'Retirada';
UPDATE carrinhos SET retirada_ou_entrega = 'Entrega' WHERE LOWER(TRIM(retirada_ou_entrega)) = 'entrega' AND retirada_ou_entrega != 'Entrega';
UPDATE carrinhos SET retirada_ou_entrega = 'Retirada' WHERE LOWER(TRIM(retirada_ou_entrega)) = 'retirada' AND retirada_ou_entrega != 'Retirada';

INSERT OR IGNORE INTO d1_migrations (name) VALUES ('0016_padroniza_retirada_ou_entrega.sql');
