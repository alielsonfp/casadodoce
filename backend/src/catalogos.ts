export interface CatalogoDef {
  chave: string;
  titulo: string;
  canal: 'Cliente' | 'Revenda';
  nome_arquivo: string;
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
    r2_object_key: 'catalogos/Catalogo_Doces_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1LnYYB9Wb0syEcur2UKNcS6WJDR1gf7ig',
    drive_view_url: 'https://drive.google.com/file/d/1LnYYB9Wb0syEcur2UKNcS6WJDR1gf7ig/view',
    tamanho: '41.0 MB',
    size_bytes: 43034880
  },
  'bolos_cliente': {
    chave: 'bolos_cliente',
    titulo: 'Catálogo de Bolos',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_Bolos_Cliente.pdf',
    r2_object_key: 'catalogos/Catalogo_Bolos_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi',
    drive_view_url: 'https://drive.google.com/file/d/1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi/view',
    tamanho: '20.2 MB',
    size_bytes: 21181234
  },
  'tortas_cliente': {
    chave: 'tortas_cliente',
    titulo: 'Catálogo de Tortas',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_Tortas_Cliente.pdf',
    r2_object_key: 'catalogos/Catalogo_Tortas_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2',
    drive_view_url: 'https://drive.google.com/file/d/1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2/view',
    tamanho: '20.2 MB',
    size_bytes: 21181234
  },
  'salgados_cliente': {
    chave: 'salgados_cliente',
    titulo: 'Catálogo de Salgados',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_Salgados_Cliente.pdf',
    r2_object_key: 'catalogos/Catalogo_Salgados_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR',
    drive_view_url: 'https://drive.google.com/file/d/1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR/view',
    tamanho: '1.4 MB',
    size_bytes: 1468006
  },
  'cestas_cliente': {
    chave: 'cestas_cliente',
    titulo: 'Catálogo de Cestas',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_Cestas_Cliente.pdf',
    r2_object_key: 'catalogos/Catalogo_Cestas_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1PmGsSMAGSQyu9w90lhp67wk5PUuUw-NF',
    drive_view_url: 'https://drive.google.com/file/d/1PmGsSMAGSQyu9w90lhp67wk5PUuUw-NF/view',
    tamanho: '42.5 MB',
    size_bytes: 44564480
  },
  'linha_presente_cliente': {
    chave: 'linha_presente_cliente',
    titulo: 'Catálogo Linha Presente',
    canal: 'Cliente',
    nome_arquivo: 'Catalogo_LinhaPresente_Cliente.pdf',
    r2_object_key: 'catalogos/Catalogo_LinhaPresente_Cliente.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg',
    drive_view_url: 'https://drive.google.com/file/d/1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg/view',
    tamanho: '2.2 MB',
    size_bytes: 2306867
  },
  'doces_revenda': {
    chave: 'doces_revenda',
    titulo: 'Catálogo de Doces (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Doces_Revenda.pdf',
    r2_object_key: 'catalogos/Catalogo_Doces_Revenda.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=10u-IaX3vblkM1r-pQpQzAKYy5LuHW2m6',
    drive_view_url: 'https://drive.google.com/file/d/10u-IaX3vblkM1r-pQpQzAKYy5LuHW2m6/view',
    tamanho: '44.6 MB',
    size_bytes: 46766489
  },
  'bolos_revenda': {
    chave: 'bolos_revenda',
    titulo: 'Catálogo de Bolos (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Bolos_Revenda.pdf',
    r2_object_key: 'catalogos/Catalogo_Bolos_Revenda.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu',
    drive_view_url: 'https://drive.google.com/file/d/1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu/view',
    tamanho: '20.5 MB',
    size_bytes: 21495808
  },
  'tortas_revenda': {
    chave: 'tortas_revenda',
    titulo: 'Catálogo de Tortas (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Tortas_Revenda.pdf',
    r2_object_key: 'catalogos/Catalogo_Tortas_Revenda.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy',
    drive_view_url: 'https://drive.google.com/file/d/1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy/view',
    tamanho: '20.2 MB',
    size_bytes: 21181234
  },
  'salgados_revenda': {
    chave: 'salgados_revenda',
    titulo: 'Catálogo de Salgados (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Salgados_Revenda.pdf',
    r2_object_key: 'catalogos/Catalogo_Salgados_Revenda.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1Y6ZyJfvrlCUtllcU5pxVVscl-VBJ1Dsx',
    drive_view_url: 'https://drive.google.com/file/d/1Y6ZyJfvrlCUtllcU5pxVVscl-VBJ1Dsx/view',
    tamanho: '38.6 MB',
    size_bytes: 40475033
  },
  'cestas_revenda': {
    chave: 'cestas_revenda',
    titulo: 'Catálogo de Cestas (Revenda)',
    canal: 'Revenda',
    nome_arquivo: 'Catalogo_Cestas_Revenda.pdf',
    r2_object_key: 'catalogos/Catalogo_Cestas_Revenda.pdf',
    drive_url: 'https://drive.google.com/uc?export=download&id=1tsa2MTWT2wzoX6HTY3R48pnneR_bOiEa',
    drive_view_url: 'https://drive.google.com/file/d/1tsa2MTWT2wzoX6HTY3R48pnneR_bOiEa/view',
    tamanho: '42.5 MB',
    size_bytes: 44564480
  }
};
