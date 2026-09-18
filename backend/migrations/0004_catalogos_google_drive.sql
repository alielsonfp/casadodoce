-- 0004_catalogos_google_drive.sql
-- Atualiza a tabela catalogos_pdf com suporte completo aos links e metadados oficiais do Google Drive

-- 1. Criação ou adição de novas colunas (já inclusas em 0001_schema.sql)
-- ALTER TABLE catalogos_pdf ADD COLUMN nome_arquivo TEXT;
-- ALTER TABLE catalogos_pdf ADD COLUMN google_drive_id TEXT;
-- ALTER TABLE catalogos_pdf ADD COLUMN link_download TEXT;
-- ALTER TABLE catalogos_pdf ADD COLUMN link_visualizacao TEXT;
-- ALTER TABLE catalogos_pdf ADD COLUMN tamanho_formatado TEXT;

-- 2. Carga dos 11 Catálogos Oficiais da Casa do Doce
INSERT OR REPLACE INTO catalogos_pdf (
  chave, titulo, canal, nome_arquivo, google_drive_id, link_download, link_visualizacao, r2_object_key, url_publica, tamanho_bytes, tamanho_formatado, atualizado_em
) VALUES
('bolos_cliente', 'Catálogo de Bolos', 'Cliente', 'Catalogo_Bolos_Cliente.pdf', '1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi', 'https://drive.google.com/uc?export=download&id=1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi', 'https://drive.google.com/file/d/1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi/view?usp=drivesdk', 'catalogos/Catalogo_Bolos_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi', 21147729, '20.17 MB', datetime('now', 'localtime')),

('bolos_revenda', 'Catálogo de Bolos (Revenda)', 'Revenda', 'Catalogo_Bolos_Revenda.pdf', '1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu', 'https://drive.google.com/uc?export=download&id=1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu', 'https://drive.google.com/file/d/1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu/view?usp=drivesdk', 'catalogos/Catalogo_Bolos_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu', 21451196, '20.46 MB', datetime('now', 'localtime')),

('cestas_cliente', 'Catálogo de Cestas', 'Cliente', 'Catalogo_Cestas_Cliente.pdf', '1PmGsSMAGSQyu9w90lhp67wk5PUuUw-NF', 'https://drive.google.com/uc?export=download&id=1PmGsSMAGSQyu9w90lhp67wk5PUuUw-NF', 'https://drive.google.com/file/d/1PmGsSMAGSQyu9w90lhp67wk5PUuUw-NF/view?usp=drivesdk', 'catalogos/Catalogo_Cestas_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1PmGsSMAGSQyu9w90lhp67wk5PUuUw-NF', 44544476, '42.48 MB', datetime('now', 'localtime')),

('cestas_revenda', 'Catálogo de Cestas (Revenda)', 'Revenda', 'Catalogo_Cestas_Revenda.pdf', '1tsa2MTWT2wzoX6HTY3R48pnneR_bOiEa', 'https://drive.google.com/uc?export=download&id=1tsa2MTWT2wzoX6HTY3R48pnneR_bOiEa', 'https://drive.google.com/file/d/1tsa2MTWT2wzoX6HTY3R48pnneR_bOiEa/view?usp=drivesdk', 'catalogos/Catalogo_Cestas_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=1tsa2MTWT2wzoX6HTY3R48pnneR_bOiEa', 44544370, '42.48 MB', datetime('now', 'localtime')),

('doces_cliente', 'Catálogo de Doces', 'Cliente', 'Catalogo_Doces_Cliente.pdf', '1LnYYB9Wb0syEcur2UKNcS6WJDR1gf7ig', 'https://drive.google.com/uc?export=download&id=1LnYYB9Wb0syEcur2UKNcS6WJDR1gf7ig', 'https://drive.google.com/file/d/1LnYYB9Wb0syEcur2UKNcS6WJDR1gf7ig/view?usp=drivesdk', 'catalogos/Catalogo_Doces_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1LnYYB9Wb0syEcur2UKNcS6WJDR1gf7ig', 42998115, '41.01 MB', datetime('now', 'localtime')),

('doces_revenda', 'Catálogo de Doces (Revenda)', 'Revenda', 'Catalogo_Doces_Revenda.pdf', '10u-IaX3vblkM1r-pQpQzAKYy5LuHW2m6', 'https://drive.google.com/uc?export=download&id=10u-IaX3vblkM1r-pQpQzAKYy5LuHW2m6', 'https://drive.google.com/file/d/10u-IaX3vblkM1r-pQpQzAKYy5LuHW2m6/view?usp=drivesdk', 'catalogos/Catalogo_Doces_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=10u-IaX3vblkM1r-pQpQzAKYy5LuHW2m6', 46740684, '44.58 MB', datetime('now', 'localtime')),

('linha_presente_cliente', 'Catálogo Linha Presente', 'Cliente', 'Catalogo_LinhaPresente_Cliente.pdf', '1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg', 'https://drive.google.com/uc?export=download&id=1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg', 'https://drive.google.com/file/d/1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg/view?usp=drivesdk', 'catalogos/Catalogo_LinhaPresente_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg', 2261446, '2.16 MB', datetime('now', 'localtime')),

('salgados_cliente', 'Catálogo de Salgados', 'Cliente', 'Catalogo_Salgados_Cliente.pdf', '1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR', 'https://drive.google.com/uc?export=download&id=1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR', 'https://drive.google.com/file/d/1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR/view?usp=drivesdk', 'catalogos/Catalogo_Salgados_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR', 1426839, '1.36 MB', datetime('now', 'localtime')),

('salgados_revenda', 'Catálogo de Salgados (Revenda)', 'Revenda', 'Catalogo_Salgados_Revenda.pdf', '1Y6ZyJfvrlCUtllcU5pxVVscl-VBJ1Dsx', 'https://drive.google.com/uc?export=download&id=1Y6ZyJfvrlCUtllcU5pxVVscl-VBJ1Dsx', 'https://drive.google.com/file/d/1Y6ZyJfvrlCUtllcU5pxVVscl-VBJ1Dsx/view?usp=drivesdk', 'catalogos/Catalogo_Salgados_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=1Y6ZyJfvrlCUtllcU5pxVVscl-VBJ1Dsx', 40473607, '38.60 MB', datetime('now', 'localtime')),

('tortas_cliente', 'Catálogo de Tortas', 'Cliente', 'Catalogo_Tortas_Cliente.pdf', '1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2', 'https://drive.google.com/uc?export=download&id=1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2', 'https://drive.google.com/file/d/1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2/view?usp=drivesdk', 'catalogos/Catalogo_Tortas_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2', 21216371, '20.23 MB', datetime('now', 'localtime')),

('tortas_revenda', 'Catálogo de Tortas (Revenda)', 'Revenda', 'Catalogo_Tortas_Revenda.pdf', '1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy', 'https://drive.google.com/uc?export=download&id=1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy', 'https://drive.google.com/file/d/1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy/view?usp=drivesdk', 'catalogos/Catalogo_Tortas_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy', 21216133, '20.23 MB', datetime('now', 'localtime'));
