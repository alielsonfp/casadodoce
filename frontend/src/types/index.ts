export type UserRole = 'admin' | 'operador' | 'cozinha';

export interface User {
  id: string;
  nome: string;
  email: string;
  perfil: UserRole;
  ativo?: number;
  ultimo_login?: string;
}

export type OrderStatus =
  | 'Aguardando Pagamento'
  | 'Em Produção'
  | 'Pronto'
  | 'Pronto para Retirada'
  | 'Saiu para Entrega'
  | 'Entregue'
  | 'Cancelado';

export interface Order {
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

export interface Product {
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
  ativo: number;
  atualizado_em?: string;
}

export interface CartItem {
  produto_id?: number | null;
  nome: string;
  tamanho?: string;
  unidade?: string;
  preco: string;
  preco_numerico?: number;
  preco_tipo?: 'fixo' | 'estimado' | 'sob_consulta';
  quantidade: number;
  subtotal: number;
  observacao?: string;
  avulso?: boolean;
}

export interface Cart {
  chave: string;
  conversation_id?: string;
  telefone?: string;
  cliente?: string;
  endereco?: string;
  itens_json: string;
  total_parcial: number;
  data_encomenda?: string;
  retirada_ou_entrega?: string;
  periodo_entrega?: string;
  horario_entrega?: string;
  loja?: string;
  canal?: string;
  status: 'aberto' | 'abandonado' | 'convertido' | 'aguardando_cadastro';
  fechado_pelo_consultor?: number;
  ultima_atualizacao?: string;
}

export interface CatalogPDF {
  chave: string;
  titulo: string;
  canal: 'Cliente' | 'Revenda';
  nome_arquivo?: string;
  google_drive_id?: string;
  link_download?: string;
  link_visualizacao?: string;
  r2_object_key?: string;
  url_publica: string;
  tamanho_bytes?: number;
  tamanho_formatado?: string;
  atualizado_em?: string;
}

export interface StoreStatus {
  aberto_agora: boolean;
  horario_atual: string;
  dia_semana: string;
  mensagem: string;
  proxima_abertura: string;
}

export interface DashboardStats {
  pedidos_por_status: Array<{ status: string; count: number; total_valor: number }>;
  hoje: { pedidos: number; faturamento: number };
  carrinhos: Array<{ status: string; count: number; total_parcial: number }>;
  status_loja?: StoreStatus;
}

export interface Customer {
  id: number;
  nome: string;
  telefone: string;
  telefone_clean?: string;
  telefone_sufixo8?: string;
  endereco?: string;
  tipo_pessoa?: 'PF' | 'PJ' | string;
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
  criado_em?: string;
  atualizado_em?: string;
  total_pedidos?: number;
  telefones_extras?: string[];
}

// Número que pediu pelo WhatsApp e não tem cadastro (GET /api/admin/clientes-sem-cadastro)
export interface ConversaSemCadastro {
  telefone: string;
  nome: string;
  canal: string;
  status: string;
  total: number;
  ultima_atualizacao: string;
  conversation_id: string | null;
}
