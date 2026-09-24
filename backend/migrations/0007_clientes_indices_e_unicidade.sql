-- 0007_clientes_indices_e_unicidade.sql
-- Índices para performance e integridade de CPF e CNPJ únicos (quando preenchidos)

CREATE UNIQUE INDEX IF NOT EXISTS idx_clientes_cpf_unique ON clientes(cpf) WHERE cpf IS NOT NULL AND cpf != '';
CREATE UNIQUE INDEX IF NOT EXISTS idx_clientes_cnpj_unique ON clientes(cnpj) WHERE cnpj IS NOT NULL AND cnpj != '';
CREATE INDEX IF NOT EXISTS idx_clientes_documento ON clientes(documento);
CREATE INDEX IF NOT EXISTS idx_clientes_cidade_uf ON clientes(cidade, uf);
