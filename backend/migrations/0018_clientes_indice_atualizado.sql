-- 0018_clientes_indice_atualizado.sql
-- A tela Clientes lista por atualizado_em DESC, id DESC (100 por página). Sem
-- índice, cada página ordenava a tabela inteira (~11 mil linhas lidas).

CREATE INDEX IF NOT EXISTS idx_clientes_atualizado ON clientes(atualizado_em, id);
