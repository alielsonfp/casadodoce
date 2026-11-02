-- 0019_catalogo_natal_pdf.sql
-- Adiciona o Catálogo de Natal em PDF para Cliente e Revenda integrado ao Google Drive

INSERT OR REPLACE INTO catalogos_pdf (
  chave, titulo, canal, nome_arquivo, google_drive_id, link_download, link_visualizacao, r2_object_key, url_publica, tamanho_bytes, tamanho_formatado, atualizado_em
) VALUES
('natal_cliente', 'Catálogo de Natal', 'Cliente', 'Catalogo_Natal.pdf', '1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 'https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 'https://drive.google.com/file/d/1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl/view?usp=sharing', 'catalogos/Catalogo_Natal.pdf', 'https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 5634004, '5.37 MB', datetime('now', 'localtime')),
('natal_revenda', 'Catálogo de Natal (Revenda)', 'Revenda', 'Catalogo_Natal.pdf', '1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 'https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 'https://drive.google.com/file/d/1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl/view?usp=sharing', 'catalogos/Catalogo_Natal.pdf', 'https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl', 5634004, '5.37 MB', datetime('now', 'localtime'));
