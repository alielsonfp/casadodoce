-- 0006_produtos_nome_normalizado.sql
-- Adiciona colunas normalizadas para busca eficiente sem acentos e case-insensitive no SQLite/D1

ALTER TABLE produtos ADD COLUMN nome_normalizado TEXT;
ALTER TABLE produtos ADD COLUMN classe_normalizada TEXT;
ALTER TABLE produtos ADD COLUMN recheio_normalizado TEXT;

CREATE INDEX IF NOT EXISTS idx_produtos_nome_norm ON produtos(nome_normalizado);
CREATE INDEX IF NOT EXISTS idx_produtos_busca_norm ON produtos(canal, ativo, nome_normalizado);
