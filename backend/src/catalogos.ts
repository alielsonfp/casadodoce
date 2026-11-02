export interface CatalogoDef {
  chave: string;
  titulo: string;
  canal: 'Cliente' | 'Revenda';
  nome_arquivo: string;
  google_drive_id: string;
  r2_object_key: string;
  drive_url: string;
  drive_view_url: string;
  tamanho: string;
  size_bytes: number;
}

export const CATALOGOS_CANONICOS: Record<string, CatalogoDef> = {
  'doces_cliente': {
    chave: 'doces_cliente',
    titulo: 'Catálogo de Doces',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_Doces_Cliente_compressed.pdf',
    google_drive_id: '1pRanRe70yblr7u2ATlW304tnru8GOeoV',
    r2_object_key: 'catalogos/Catalogo_Doces_Cliente_compressed.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1pRanRe70yblr7u2ATlW304tnru8GOeoV',
    drive_view_url: 'https://drive.google.com/file/d/1pRanRe70yblr7u2ATlW304tnru8GOeoV/view?usp=drivesdk',
    tamanho: '1.56 MB',
    size_bytes: 1632975
  },
  'bolos_cliente': {
    chave: 'bolos_cliente',
    titulo: 'Catálogo de Bolos',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_Bolos_Cliente.pdf',
    google_drive_id: '1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi',
    r2_object_key: 'catalogos/Catalogo_Bolos_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi',
    drive_view_url: 'https://drive.google.com/file/d/1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi/view?usp=drivesdk',
    tamanho: '20.17 MB',
    size_bytes: 21147729
  },
  'tortas_cliente': {
    chave: 'tortas_cliente',
    titulo: 'Catálogo de Tortas',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_Tortas_Cliente.pdf',
    google_drive_id: '1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2',
    r2_object_key: 'catalogos/Catalogo_Tortas_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2',
    drive_view_url: 'https://drive.google.com/file/d/1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2/view?usp=drivesdk',
    tamanho: '20.23 MB',
    size_bytes: 21216371
  },
  'salgados_cliente': {
    chave: 'salgados_cliente',
    titulo: 'Catálogo de Salgados',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_Salgados_Cliente.pdf',
    google_drive_id: '1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR',
    r2_object_key: 'catalogos/Catalogo_Salgados_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR',
    drive_view_url: 'https://drive.google.com/file/d/1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR/view?usp=drivesdk',
    tamanho: '1.36 MB',
    size_bytes: 1426839
  },
  'cestas_cliente': {
    chave: 'cestas_cliente',
    titulo: 'Catálogo de Cestas',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_Cestas_Cliente_compressed.pdf',
    google_drive_id: '1K75mmUtaOTzXiPtgl5Poo2x7ZiRZLcib',
    r2_object_key: 'catalogos/Catalogo_Cestas_Cliente_compressed.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1K75mmUtaOTzXiPtgl5Poo2x7ZiRZLcib',
    drive_view_url: 'https://drive.google.com/file/d/1K75mmUtaOTzXiPtgl5Poo2x7ZiRZLcib/view?usp=drivesdk',
    tamanho: '2.29 MB',
    size_bytes: 2406003
  },
  'linha_presente_cliente': {
    chave: 'linha_presente_cliente',
    titulo: 'Catálogo Linha Presente',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_LinhaPresente_Cliente.pdf',
    google_drive_id: '1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg',
    r2_object_key: 'catalogos/Catalogo_LinhaPresente_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg',
    drive_view_url: 'https://drive.google.com/file/d/1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg/view?usp=drivesdk',
    tamanho: '2.16 MB',
    size_bytes: 2261446
  },
  'doces_revenda': {
    chave: 'doces_revenda',
    titulo: 'Catálogo de Doces (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Doces_Revenda_compressed.pdf',
    google_drive_id: '1gSgSRtgoGVNxNMaFUhquZsAeH67H2Xa8',
    r2_object_key: 'catalogos/Catalogo_Doces_Revenda_compressed.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1gSgSRtgoGVNxNMaFUhquZsAeH67H2Xa8',
    drive_view_url: 'https://drive.google.com/file/d/1gSgSRtgoGVNxNMaFUhquZsAeH67H2Xa8/view?usp=drivesdk',
    tamanho: '1.65 MB',
    size_bytes: 1726863
  },
  'bolos_revenda': {
    chave: 'bolos_revenda',
    titulo: 'Catálogo de Bolos (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Bolos_Revenda.pdf',
    google_drive_id: '1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu',
    r2_object_key: 'catalogos/Catalogo_Bolos_Revenda.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu',
    drive_view_url: 'https://drive.google.com/file/d/1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu/view?usp=drivesdk',
    tamanho: '20.46 MB',
    size_bytes: 21451196
  },
  'tortas_revenda': {
    chave: 'tortas_revenda',
    titulo: 'Catálogo de Tortas (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Tortas_Revenda.pdf',
    google_drive_id: '1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy',
    r2_object_key: 'catalogos/Catalogo_Tortas_Revenda.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy',
    drive_view_url: 'https://drive.google.com/file/d/1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy/view?usp=drivesdk',
    tamanho: '20.23 MB',
    size_bytes: 21216133
  },
  'salgados_revenda': {
    chave: 'salgados_revenda',
    titulo: 'Catálogo de Salgados (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Salgados_Revenda_compressed.pdf',
    google_drive_id: '1Gz6MoqBlfTWGYiEfiLc43yQlVDAfMuN_',
    r2_object_key: 'catalogos/Catalogo_Salgados_Revenda_compressed.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1Gz6MoqBlfTWGYiEfiLc43yQlVDAfMuN_',
    drive_view_url: 'https://drive.google.com/file/d/1Gz6MoqBlfTWGYiEfiLc43yQlVDAfMuN_/view?usp=drivesdk',
    tamanho: '1.40 MB',
    size_bytes: 1465625
  },
  'cestas_revenda': {
    chave: 'cestas_revenda',
    titulo: 'Catálogo de Cestas (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Cestas_Revenda_compressed.pdf',
    google_drive_id: '1fhjk8d1pgIR2JcU9gnVHm4Ll4HC19flp',
    r2_object_key: 'catalogos/Catalogo_Cestas_Revenda_compressed.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1fhjk8d1pgIR2JcU9gnVHm4Ll4HC19flp',
    drive_view_url: 'https://drive.google.com/file/d/1fhjk8d1pgIR2JcU9gnVHm4Ll4HC19flp/view?usp=drivesdk',
    tamanho: '2.30 MB',
    size_bytes: 2409342
  },
  'natal_cliente': {
    chave: 'natal_cliente',
    titulo: 'Catálogo de Natal',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_Natal.pdf',
    google_drive_id: '1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl',
    r2_object_key: 'catalogos/Catalogo_Natal.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl',
    drive_view_url: 'https://drive.google.com/file/d/1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl/view?usp=sharing',
    tamanho: '5.37 MB',
    size_bytes: 5634004
  },
  'natal_revenda': {
    chave: 'natal_revenda',
    titulo: 'Catálogo de Natal (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Natal.pdf',
    google_drive_id: '1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl',
    r2_object_key: 'catalogos/Catalogo_Natal.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl',
    drive_view_url: 'https://drive.google.com/file/d/1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl/view?usp=sharing',
    tamanho: '5.37 MB',
    size_bytes: 5634004
  }
};

// Aliases comuns para garantir flexibilidade total nas chamadas do chatbot
CATALOGOS_CANONICOS['linha_presente'] = CATALOGOS_CANONICOS['linha_presente_cliente'];
CATALOGOS_CANONICOS['presente'] = CATALOGOS_CANONICOS['linha_presente_cliente'];
CATALOGOS_CANONICOS['tortas'] = CATALOGOS_CANONICOS['tortas_cliente'];
CATALOGOS_CANONICOS['bolos'] = CATALOGOS_CANONICOS['bolos_cliente'];
CATALOGOS_CANONICOS['doces'] = CATALOGOS_CANONICOS['doces_cliente'];
CATALOGOS_CANONICOS['salgados'] = CATALOGOS_CANONICOS['salgados_cliente'];
CATALOGOS_CANONICOS['cestas'] = CATALOGOS_CANONICOS['cestas_cliente'];
CATALOGOS_CANONICOS['natal'] = CATALOGOS_CANONICOS['natal_cliente'];
