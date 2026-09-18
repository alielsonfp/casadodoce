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
    nome_arquivo: 'Catalogo_Doces_Cliente.pdf',
    google_drive_id: '1LnYYB9Wb0syEcur2UKNcS6WJDR1gf7ig',
    r2_object_key: 'catalogos/Catalogo_Doces_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1LnYYB9Wb0syEcur2UKNcS6WJDR1gf7ig',
    drive_view_url: 'https://drive.google.com/file/d/1LnYYB9Wb0syEcur2UKNcS6WJDR1gf7ig/view?usp=drivesdk',
    tamanho: '41.01 MB',
    size_bytes: 42998115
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
    nome_arquivo: 'Catalogo_Cestas_Cliente.pdf',
    google_drive_id: '1PmGsSMAGSQyu9w90lhp67wk5PUuUw-NF',
    r2_object_key: 'catalogos/Catalogo_Cestas_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1PmGsSMAGSQyu9w90lhp67wk5PUuUw-NF',
    drive_view_url: 'https://drive.google.com/file/d/1PmGsSMAGSQyu9w90lhp67wk5PUuUw-NF/view?usp=drivesdk',
    tamanho: '42.48 MB',
    size_bytes: 44544476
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
    nome_arquivo: 'Catalogo_Doces_Revenda.pdf',
    google_drive_id: '10u-IaX3vblkM1r-pQpQzAKYy5LuHW2m6',
    r2_object_key: 'catalogos/Catalogo_Doces_Revenda.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=10u-IaX3vblkM1r-pQpQzAKYy5LuHW2m6',
    drive_view_url: 'https://drive.google.com/file/d/10u-IaX3vblkM1r-pQpQzAKYy5LuHW2m6/view?usp=drivesdk',
    tamanho: '44.58 MB',
    size_bytes: 46740684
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
    nome_arquivo: 'Catalogo_Salgados_Revenda.pdf',
    google_drive_id: '1Y6ZyJfvrlCUtllcU5pxVVscl-VBJ1Dsx',
    r2_object_key: 'catalogos/Catalogo_Salgados_Revenda.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1Y6ZyJfvrlCUtllcU5pxVVscl-VBJ1Dsx',
    drive_view_url: 'https://drive.google.com/file/d/1Y6ZyJfvrlCUtllcU5pxVVscl-VBJ1Dsx/view?usp=drivesdk',
    tamanho: '38.60 MB',
    size_bytes: 40473607
  },
  'cestas_revenda': {
    chave: 'cestas_revenda',
    titulo: 'Catálogo de Cestas (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Cestas_Revenda.pdf',
    google_drive_id: '1tsa2MTWT2wzoX6HTY3R48pnneR_bOiEa',
    r2_object_key: 'catalogos/Catalogo_Cestas_Revenda.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1tsa2MTWT2wzoX6HTY3R48pnneR_bOiEa',
    drive_view_url: 'https://drive.google.com/file/d/1tsa2MTWT2wzoX6HTY3R48pnneR_bOiEa/view?usp=drivesdk',
    tamanho: '42.48 MB',
    size_bytes: 44544370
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
