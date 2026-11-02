-- 0004_catalogos_google_drive.sql
-- Atualiza a tabela catalogos_pdf com suporte completo aos links e metadados oficiais do Google Drive
-- Priorizando versões comprimidas (compressed) para máxima velocidade de download no WhatsApp

-- 1. Criação ou adição de novas colunas (já inclusas em 0001_schema.sql)
-- ALTER TABLE catalogos_pdf ADD COLUMN nome_arquivo TEXT;
-- ALTER TABLE catalogos_pdf ADD COLUMN google_drive_id TEXT;
-- ALTER TABLE catalogos_pdf ADD COLUMN link_download TEXT;
-- ALTER TABLE catalogos_pdf ADD COLUMN link_visualizacao TEXT;
-- ALTER TABLE catalogos_pdf ADD COLUMN tamanho_formatado TEXT;

-- 2. Carga dos 11 Catálogos Oficiais da Casa do Doce (comprimidos onde disponível)
INSERT OR REPLACE INTO catalogos_pdf (
  chave, titulo, canal, nome_arquivo, google_drive_id, link_download, link_visualizacao, r2_object_key, url_publica, tamanho_bytes, tamanho_formatado, atualizado_em
) VALUES
('bolos_cliente', 'Catálogo de Bolos', 'Cliente', 'Catalogo_Bolos_Cliente.pdf', '1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi', 'https://drive.google.com/uc?export=download&id=1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi', 'https://drive.google.com/file/d/1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi/view?usp=drivesdk', 'catalogos/Catalogo_Bolos_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi', 21147729, '20.17 MB', datetime('now', 'localtime')),

('bolos_revenda', 'Catálogo de Bolos (Revenda)', 'Revenda', 'Catalogo_Bolos_Revenda.pdf', '1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu', 'https://drive.google.com/uc?export=download&id=1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu', 'https://drive.google.com/file/d/1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu/view?usp=drivesdk', 'catalogos/Catalogo_Bolos_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu', 21451196, '20.46 MB', datetime('now', 'localtime')),

('cestas_cliente', 'Catálogo de Cestas', 'Cliente', 'Catalogo_Cestas_Cliente_compressed.pdf', '1K75mmUtaOTzXiPtgl5Poo2x7ZiRZLcib', 'https://drive.google.com/uc?export=download&id=1K75mmUtaOTzXiPtgl5Poo2x7ZiRZLcib', 'https://drive.google.com/file/d/1K75mmUtaOTzXiPtgl5Poo2x7ZiRZLcib/view?usp=drivesdk', 'catalogos/Catalogo_Cestas_Cliente_compressed.pdf', 'https://drive.google.com/uc?export=download&id=1K75mmUtaOTzXiPtgl5Poo2x7ZiRZLcib', 2406003, '2.29 MB', datetime('now', 'localtime')),

('cestas_revenda', 'Catálogo de Cestas (Revenda)', 'Revenda', 'Catalogo_Cestas_Revenda_compressed.pdf', '1fhjk8d1pgIR2JcU9gnVHm4Ll4HC19flp', 'https://drive.google.com/uc?export=download&id=1fhjk8d1pgIR2JcU9gnVHm4Ll4HC19flp', 'https://drive.google.com/file/d/1fhjk8d1pgIR2JcU9gnVHm4Ll4HC19flp/view?usp=drivesdk', 'catalogos/Catalogo_Cestas_Revenda_compressed.pdf', 'https://drive.google.com/uc?export=download&id=1fhjk8d1pgIR2JcU9gnVHm4Ll4HC19flp', 2409342, '2.30 MB', datetime('now', 'localtime')),

('doces_cliente', 'Catálogo de Doces', 'Cliente', 'Catalogo_Doces_Cliente_compressed.pdf', '1pRanRe70yblr7u2ATlW304tnru8GOeoV', 'https://drive.google.com/uc?export=download&id=1pRanRe70yblr7u2ATlW304tnru8GOeoV', 'https://drive.google.com/file/d/1pRanRe70yblr7u2ATlW304tnru8GOeoV/view?usp=drivesdk', 'catalogos/Catalogo_Doces_Cliente_compressed.pdf', 'https://drive.google.com/uc?export=download&id=1pRanRe70yblr7u2ATlW304tnru8GOeoV', 1632975, '1.56 MB', datetime('now', 'localtime')),

('doces_revenda', 'Catálogo de Doces (Revenda)', 'Revenda', 'Catalogo_Doces_Revenda_compressed.pdf', '1gSgSRtgoGVNxNMaFUhquZsAeH67H2Xa8', 'https://drive.google.com/uc?export=download&id=1gSgSRtgoGVNxNMaFUhquZsAeH67H2Xa8', 'https://drive.google.com/file/d/1gSgSRtgoGVNxNMaFUhquZsAeH67H2Xa8/view?usp=drivesdk', 'catalogos/Catalogo_Doces_Revenda_compressed.pdf', 'https://drive.google.com/uc?export=download&id=1gSgSRtgoGVNxNMaFUhquZsAeH67H2Xa8', 1726863, '1.65 MB', datetime('now', 'localtime')),

('linha_presente_cliente', 'Catálogo Linha Presente', 'Cliente', 'Catalogo_LinhaPresente_Cliente.pdf', '1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg', 'https://drive.google.com/uc?export=download&id=1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg', 'https://drive.google.com/file/d/1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg/view?usp=drivesdk', 'catalogos/Catalogo_LinhaPresente_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg', 2261446, '2.16 MB', datetime('now', 'localtime')),

('salgados_cliente', 'Catálogo de Salgados', 'Cliente', 'Catalogo_Salgados_Cliente.pdf', '1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR', 'https://drive.google.com/uc?export=download&id=1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR', 'https://drive.google.com/file/d/1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR/view?usp=drivesdk', 'catalogos/Catalogo_Salgados_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR', 1426839, '1.36 MB', datetime('now', 'localtime')),

('salgados_revenda', 'Catálogo de Salgados (Revenda)', 'Revenda', 'Catalogo_Salgados_Revenda_compressed.pdf', '1Gz6MoqBlfTWGYiEfiLc43yQlVDAfMuN_', 'https://drive.google.com/uc?export=download&id=1Gz6MoqBlfTWGYiEfiLc43yQlVDAfMuN_', 'https://drive.google.com/file/d/1Gz6MoqBlfTWGYiEfiLc43yQlVDAfMuN_/view?usp=drivesdk', 'catalogos/Catalogo_Salgados_Revenda_compressed.pdf', 'https://drive.google.com/uc?export=download&id=1Gz6MoqBlfTWGYiEfiLc43yQlVDAfMuN_', 1465625, '1.40 MB', datetime('now', 'localtime')),

('tortas_cliente', 'Catálogo de Tortas', 'Cliente', 'Catalogo_Tortas_Cliente.pdf', '1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2', 'https://drive.google.com/uc?export=download&id=1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2', 'https://drive.google.com/file/d/1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2/view?usp=drivesdk', 'catalogos/Catalogo_Tortas_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2', 21216371, '20.23 MB', datetime('now', 'localtime')),

('tortas_revenda', 'Catálogo de Tortas (Revenda)', 'Revenda', 'Catalogo_Tortas_Revenda.pdf', '1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy', 'https://drive.google.com/uc?export=download&id=1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy', 'https://drive.google.com/file/d/1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy/view?usp=drivesdk', 'catalogos/Catalogo_Tortas_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy', 21216133, '20.23 MB', datetime('now', 'localtime')),

('natal_cliente', 'Catálogo de Natal', 'Cliente', 'Catalogo_Natal.pdf', '1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 'https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 'https://drive.google.com/file/d/1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl/view?usp=sharing', 'catalogos/Catalogo_Natal.pdf', 'https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 5634004, '5.37 MB', datetime('now', 'localtime')),

('natal_revenda', 'Catálogo de Natal (Revenda)', 'Revenda', 'Catalogo_Natal.pdf', '1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 'https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 'https://drive.google.com/file/d/1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl/view?usp=sharing', 'catalogos/Catalogo_Natal.pdf', 'https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 5634004, '5.37 MB', datetime('now', 'localtime'));
