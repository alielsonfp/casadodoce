export interface Env {
  DB: D1Database;
  BUCKET_MIDIA?: R2Bucket;
  KV_CACHE: KVNamespace;
  ASSETS?: Fetcher;
  CHATVOLT_API_KEY: string;
  JWT_SECRET: string;
  BASE_URL_MIDIA: string;
  ADMIN_EMAIL?: string;
}

export type UserRole = 'admin' | 'operador' | 'cozinha';

export interface Usuario {
  id: string;
  nome: string;
  email: string;
  senha_hash?: string;
  salt?: string;
  perfil: UserRole;
  ativo: number;
  criado_em?: string;
  ultimo_login?: string;
}

export interface AuthJWTPayload {
  id: string;
  nome: string;
  email: string;
  perfil: UserRole;
  exp?: number;
  iat?: number;
}

export interface Produto {
  id: number;
  nome: string;
  tamanho: string;
  massa: string;
  recheio: string;
  cobertura: string;
  preco: string;
  preco_numerico: number;
  unidade: string;
  classe: string;
  catalogo: string;
  canal: 'Cliente' | 'Revenda';
  sob_consulta: number;
  ativo: number;
  atualizado_em?: string;
}

export interface ItemCarrinho {
  nome: string;
  tamanho?: string;
  preco: string;
  preco_numerico?: number;
  quantidade: number;
  subtotal: number;
  observacao?: string;
}

export interface Carrinho {
  chave: string;
  conversation_id?: string;
  telefone?: string;
  cliente?: string;
  endereco?: string;
  itens_json: string;
  total_parcial: number;
  data_encomenda?: string;
  retirada_ou_entrega?: string;
  loja?: string;
  status: 'aberto' | 'abandonado' | 'convertido';
  ultima_atualizacao?: string;
}

export type OrderStatus =
  | 'Aguardando Pagamento'
  | 'Em Produção'
  | 'Pronto'
  | 'Pronto para Retirada'
  | 'Saiu para Entrega'
  | 'Entregue'
  | 'Cancelado';

export interface Pedido {
  id_pedido: string;
  conversation_id?: string;
  telefone: string;
  cliente: string;
  endereco?: string;
  itens_lista: string;
  total_final: number;
  data_hora: string;
  status: OrderStatus;
  data_encomenda?: string;
  retirada_ou_entrega?: string;
  loja?: string;
  observacoes?: string;
  criado_por?: string;
}

export interface CatalogoPDF {
  chave: string;
  titulo: string;
  canal: string;
  r2_object_key: string;
  url_publica: string;
  tamanho_bytes?: number;
  atualizado_em?: string;
}
