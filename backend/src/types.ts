export interface Env {
  DB: D1Database;
  BUCKET_MIDIA?: R2Bucket;
  KV_CACHE: KVNamespace;
  ASSETS?: Fetcher;
  CHATVOLT_API_KEY: string;
  // etapa do CRM de pedido fechado (Finalizado desde 27/11); vazia = API não move a conversa
  CHATVOLT_ETAPA_VENDA_FECHADA?: string;
  // etapa do CRM "Cadastro para finalizar pedido"; vazia = a API não transfere
  CHATVOLT_ETAPA_CADASTRO?: string;
  // etapa do CRM onde o consultor finaliza o pedido (webhook fecha o carrinho automaticamente)
  CHATVOLT_ETAPA_FECHAR_CONSULTOR?: string;
  // etapa "Revenda" do CRM (revendedor aprovado, humano, IA desligada); vazia = revendedor vai para o Comercial
  CHATVOLT_ETAPA_REVENDA?: string;
  // etapa do CRM onde o webhook consulta o cliente da conversa
  CHATVOLT_ETAPA_CONSULTAR_CLIENTE?: string;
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
  nome_normalizado?: string;
  tamanho: string;
  massa: string;
  recheio: string;
  recheio_normalizado?: string;
  cobertura: string;
  preco: string;
  preco_numerico: number;
  unidade: string;
  classe: string;
  classe_normalizada?: string;
  catalogo: string;
  canal: 'Cliente' | 'Revenda';
  sob_consulta: number;
  personalizado?: number;
  tipo_personalizado?: string | null;
  preco_tipo?: 'fixo' | 'estimado' | 'sob_consulta' | null;
  grupo_variacao?: string | null;
  tipo_variacao?: string | null;
  valor_variacao?: string | null;
  ativo: number;
  atualizado_em?: string;
}

export interface ItemCarrinho {
  produto_id?: number | null;
  nome: string;
  tamanho?: string;
  preco: string;
  preco_numerico?: number;
  quantidade: number;
  subtotal: number;
  observacao?: string;
  preco_tipo?: string;
  unidade?: string;
  personalizado?: boolean;
  tipo_personalizado?: string | null;
  aprovado?: boolean;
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
  periodo_entrega?: string;
  horario_entrega?: string;
  canal?: string;
  // aguardando_cadastro: o fechamento pediu cadastro; o cadastro fecha o pedido
  status: 'aberto' | 'abandonado' | 'convertido' | 'aguardando_cadastro';
  fechado_pelo_consultor?: number;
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
  periodo_entrega?: string;
  horario_entrega?: string;
  loja?: string;
  observacoes?: string;
  criado_por?: string;
}

export interface Cliente {
  id: number;
  nome: string;
  telefone: string;
  telefone_clean?: string;
  telefone_sufixo8?: string;
  endereco?: string;
  tipo_pessoa?: string;
  razao_social?: string;
  nome_fantasia?: string;
  documento?: string;
  cpf?: string;
  cnpj?: string;
  data_nascimento?: string;
  email?: string;
  cep?: string;
  logradouro?: string;
  numero?: string;
  complemento?: string;
  bairro?: string;
  cidade?: string;
  estado?: string;
  uf?: string;
  edificio?: string;
  apartamento?: string;
  bloco?: string;
  endereco_pendente?: number;
  revenda_aprovada?: number;
  revenda_aprovada_em?: string | null;
  revenda_aprovada_por?: string | null;
  revenda_observacao?: string | null;
  ultima_conversa_id?: string | null;
  criado_em?: string;
  atualizado_em?: string;
  total_pedidos?: number;
  tipo_match?: string;
  telefones_extras?: string[];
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

