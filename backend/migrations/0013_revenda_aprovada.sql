-- 0013_revenda_aprovada.sql
-- Autorização comercial para o canal Revenda, separada do tipo jurídico (PF/PJ).
-- PJ não é mais revenda automática: só quem tem revenda_aprovada = 1 usa preço,
-- catálogo e carrinho de Revenda. Um ambulante pode ser PF aprovado.
-- Rodar UMA vez no remoto (ALTER TABLE repetido dá "duplicate column name"):
--   npx wrangler d1 execute casadodoce-db --remote --file=migrations/0013_revenda_aprovada.sql

ALTER TABLE clientes ADD COLUMN revenda_aprovada INTEGER NOT NULL DEFAULT 0;
ALTER TABLE clientes ADD COLUMN revenda_aprovada_em TEXT;
ALTER TABLE clientes ADD COLUMN revenda_aprovada_por TEXT; -- usuarios.id (TEXT)
ALTER TABLE clientes ADD COLUMN revenda_observacao TEXT;

CREATE INDEX IF NOT EXISTS idx_clientes_revenda_aprovada ON clientes(revenda_aprovada);

-- Lista oficial de revendedores = os PJ existentes (a importação de 30/09 só
-- marcou como PJ os revendedores). Vale só para quem já está cadastrado quando
-- esta migração roda: PJ cadastrado depois começa como Cliente até a aprovação.
UPDATE clientes SET
  revenda_aprovada = 1,
  revenda_aprovada_em = datetime('now', 'localtime'),
  revenda_observacao = 'Migração 0013: PJ já cadastrado = revendedor'
WHERE UPPER(tipo_pessoa) = 'PJ';

INSERT OR IGNORE INTO d1_migrations (name) VALUES ('0013_revenda_aprovada.sql');
/*  */