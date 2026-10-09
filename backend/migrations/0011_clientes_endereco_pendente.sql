-- 0011_clientes_endereco_pendente.sql
-- Marca clientes cadastrados sem validar o CEP (APIs de CEP fora do ar).
-- A equipe completa o endereço pelo painel e a marcação é removida.

ALTER TABLE clientes ADD COLUMN endereco_pendente INTEGER NOT NULL DEFAULT 0;
