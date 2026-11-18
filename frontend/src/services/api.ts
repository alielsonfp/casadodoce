import {
  Cart,
  CatalogPDF,
  ConversaSemCadastro,
  Customer,
  DashboardStats,
  Order,
  OrderStatus,
  Product,
  StoreStatus,
  User
} from '../types';

const BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

function getToken(): string | null {
  return localStorage.getItem('casadodoce_jwt_token');
}

export function setToken(token: string) {
  localStorage.setItem('casadodoce_jwt_token', token);
}

export function removeToken() {
  localStorage.removeItem('casadodoce_jwt_token');
  localStorage.removeItem('casadodoce_user');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    ...(options.headers || {})
  };

  if (token) {
    (headers as any)['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !(options.body instanceof ArrayBuffer) && !headers['Content-Type' as keyof typeof headers]) {
    (headers as any)['Content-Type'] = 'application/json';
  }

  const url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const response = await fetch(url, {
    ...options,
    headers
  });

  if (response.status === 401) {
    // Redireciona para login caso o token seja inválido/expirado
    if (!endpoint.includes('/api/auth/login')) {
      removeToken();
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.erro || `Erro HTTP ${response.status}: ${response.statusText}`);
  }

  return data as T;
}

export const api = {
  // 1. Auth
  async login(email: string, senha: string): Promise<{ token: string; usuario: User }> {
    const data = await request<{ sucesso: boolean; token: string; usuario: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, senha })
    });
    setToken(data.token);
    localStorage.setItem('casadodoce_user', JSON.stringify(data.usuario));
    return { token: data.token, usuario: data.usuario };
  },

  async getMe(): Promise<User> {
    const data = await request<{ sucesso: boolean; usuario: User }>('/api/auth/me');
    return data.usuario;
  },

  async changePassword(senhaAtual: string, novaSenha: string): Promise<void> {
    await request('/api/auth/alterar-senha', {
      method: 'POST',
      body: JSON.stringify({ senha_atual: senhaAtual, nova_senha: novaSenha })
    });
  },

  logout() {
    removeToken();
  },

  // 2. Dashboard Stats
  async getDashboardStats(): Promise<DashboardStats> {
    return await request<DashboardStats>('/api/admin/dashboard/stats');
  },

  // 3. Pedidos (Kanban)
  async getOrders(params?: {
    status?: string;
    data?: string;
    loja?: string;
    tipo?: string;
    termo?: string;
  }): Promise<{ total: number; pedidos: Order[] }> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v) query.append(k, v);
      });
    }
    const qStr = query.toString() ? `?${query.toString()}` : '';
    return await request<{ total: number; pedidos: Order[] }>(`/api/admin/pedidos${qStr}`);
  },

  async getOrderById(id: string): Promise<Order> {
    const data = await request<{ sucesso: boolean; pedido: Order }>(`/api/admin/pedidos/${id}`);
    return data.pedido;
  },

  async updateOrderStatus(id: string, status: OrderStatus, notificarCliente = false): Promise<void> {
    await request(`/api/admin/pedidos/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, notificar_cliente: notificarCliente })
    });
  },

  async createOrder(pedido: Partial<Order>): Promise<Order> {
    const data = await request<{ sucesso: boolean; pedido: Order }>('/api/admin/pedidos', {
      method: 'POST',
      body: JSON.stringify(pedido)
    });
    return data.pedido;
  },

  async deleteOrder(id: string): Promise<void> {
    await request(`/api/admin/pedidos/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
  },

  async downloadOrdersCsv(params?: { status?: string; data?: string; loja?: string; tipo?: string; termo?: string }): Promise<void> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '' && v !== 'todos' && v !== 'todas') query.append(k, String(v));
      });
    }
    const qStr = query.toString() ? `?${query.toString()}` : '';
    const token = getToken();
    const response = await fetch(`${BASE_URL}/api/admin/pedidos/exportar-csv${qStr}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });

    if (response.status === 401) {
      removeToken();
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    if (!response.ok) {
      throw new Error(`Falha ao baixar CSV de pedidos (HTTP ${response.status}).`);
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `pedidos_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  // 4. Carrinhos
  async getCarts(status = 'todos'): Promise<{ total: number; carrinhos: Cart[] }> {
    return await request<{ total: number; carrinhos: Cart[] }>(`/api/admin/carrinhos?status=${encodeURIComponent(status)}`);
  },

  async deleteCart(chave: string): Promise<void> {
    await request(`/api/admin/carrinhos/${encodeURIComponent(chave)}`, {
      method: 'DELETE'
    });
  },

  async updateCartManually(chave: string, dados: any): Promise<{ sucesso: boolean; mensagem: string; carrinho: Cart }> {
    return await request<{ sucesso: boolean; mensagem: string; carrinho: Cart }>(
      `/api/admin/carrinhos/${encodeURIComponent(chave)}`,
      {
        method: 'PUT',
        body: JSON.stringify(dados)
      }
    );
  },

  async closeCartManually(chave: string, dados: any): Promise<{ sucesso: boolean; id_pedido: string; pedido: Order }> {
    return await request<{ sucesso: boolean; id_pedido: string; pedido: Order }>(
      `/api/admin/carrinhos/${encodeURIComponent(chave)}/fechar`,
      {
        method: 'POST',
        body: JSON.stringify(dados)
      }
    );
  },

  // 5. Catálogo de Produtos (858 itens)
  async getProducts(params?: {
    termo?: string;
    canal?: string;
    catalogo?: string;
    classe?: string;
    ativo?: number;
    limite?: number;
    offset?: number;
  }): Promise<{ total: number; limite: number; offset: number; produtos: Product[] }> {
    const query = new URLSearchParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '') query.append(k, String(v));
      });
    }
    const qStr = query.toString() ? `?${query.toString()}` : '';
    return await request<{ total: number; limite: number; offset: number; produtos: Product[] }>(`/api/admin/produtos${qStr}`);
  },

  async createProduct(produto: Partial<Product>): Promise<Product> {
    const data = await request<{ sucesso: boolean; produto: Product }>('/api/admin/produtos', {
      method: 'POST',
      body: JSON.stringify(produto)
    });
    return data.produto;
  },

  async updateProduct(id: number, updates: Partial<Product>): Promise<Product> {
    const data = await request<{ sucesso: boolean; produto: Product }>(`/api/admin/produtos/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
    return data.produto;
  },

  async deleteProduct(id: number): Promise<void> {
    await request(`/api/admin/produtos/${id}`, {
      method: 'DELETE'
    });
  },

  async reindexProducts(): Promise<{ sucesso: boolean; total: number; atualizados: number; mensagem?: string }> {
    return await request<{ sucesso: boolean; total: number; atualizados: number; mensagem?: string }>('/api/admin/produtos/reindexar', {
      method: 'POST'
    });
  },

  // 6. Catálogos R2
  // Baixa o CSV de produtos. Usa fetch direto (a resposta não é JSON).
  async downloadProductsCsv(): Promise<void> {
    const token = getToken();
    const response = await fetch(`${BASE_URL}/api/admin/produtos/exportar`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });

    if (response.status === 401) {
      removeToken();
      window.dispatchEvent(new Event('auth:unauthorized'));
    }
    if (!response.ok) {
      throw new Error(`Falha ao baixar o CSV (HTTP ${response.status}).`);
    }

    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'produtos.csv';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  },

  async getCatalogs(): Promise<CatalogPDF[]> {
    const data = await request<{ sucesso: boolean; total: number; catalogos: CatalogPDF[] }>('/api/admin/catalogos');
    return data.catalogos;
  },

  async createCatalog(dados: {
    chave?: string;
    titulo: string;
    canal: 'Cliente' | 'Revenda';
    nome_arquivo?: string;
    google_drive_id?: string;
    link_visualizacao?: string;
    link_download?: string;
    url_publica?: string;
  }): Promise<{ sucesso: boolean; mensagem: string; catalogo: CatalogPDF }> {
    return await request<{ sucesso: boolean; mensagem: string; catalogo: CatalogPDF }>('/api/admin/catalogos', {
      method: 'POST',
      body: JSON.stringify(dados)
    });
  },

  async updateCatalog(
    chave: string,
    dados: Partial<CatalogPDF>
  ): Promise<{ sucesso: boolean; mensagem: string; catalogo: CatalogPDF }> {
    return await request<{ sucesso: boolean; mensagem: string; catalogo: CatalogPDF }>(
      `/api/admin/catalogos/${encodeURIComponent(chave)}`,
      {
        method: 'PUT',
        body: JSON.stringify(dados)
      }
    );
  },

  async deleteCatalog(chave: string): Promise<{ sucesso: boolean; mensagem: string }> {
    return await request<{ sucesso: boolean; mensagem: string }>(
      `/api/admin/catalogos/${encodeURIComponent(chave)}`,
      {
        method: 'DELETE'
      }
    );
  },

  async uploadCatalog(
    chave: string,
    file: File
  ): Promise<{
    sucesso: boolean;
    mensagem: string;
    url_publica: string;
    tamanho_bytes: number;
    tamanho_formatado?: string;
    nome_arquivo?: string;
  }> {
    const buffer = await file.arrayBuffer();
    const token = getToken();

    const headers: HeadersInit = {
      'Content-Type': 'application/pdf',
      'x-filename': encodeURIComponent(file.name)
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(
      `${BASE_URL}/api/admin/catalogos/${encodeURIComponent(chave)}/upload?filename=${encodeURIComponent(file.name)}`,
      {
        method: 'PUT',
        headers,
        body: buffer
      }
    );

    const resJson = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(resJson.erro || 'Falha no upload do catálogo para o Cloudflare R2.');
    }

    return resJson;
  },

  // 7. Horários e Configurações
  async getConfigs(): Promise<{ configuracoes: Record<string, string>; status_loja: StoreStatus }> {
    return await request<{ configuracoes: Record<string, string>; status_loja: StoreStatus }>('/api/admin/configuracoes');
  },

  async updateConfig(chave: string, valor: any, descricao?: string): Promise<void> {
    await request('/api/admin/configuracoes', {
      method: 'PUT',
      body: JSON.stringify({ chave, valor, descricao })
    });
  },

  // 8. Gestão de Usuários
  async getUsers(): Promise<User[]> {
    const data = await request<{ sucesso: boolean; total: number; usuarios: User[] }>('/api/admin/usuarios');
    return data.usuarios;
  },

  async createUser(usuario: { nome: string; email: string; senha: string; perfil: string }): Promise<User> {
    const data = await request<{ sucesso: boolean; usuario: User }>('/api/admin/usuarios', {
      method: 'POST',
      body: JSON.stringify(usuario)
    });
    return data.usuario;
  },

  async updateUser(id: string, updates: { nome?: string; perfil?: string; ativo?: number; senha?: string }): Promise<void> {
    await request(`/api/admin/usuarios/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(updates)
    });
  },

  // 9. Gestão de Clientes
  async getCustomers(params?: {
    termo?: string;
    limite?: number;
    offset?: number;
    tipo?: '' | 'PF' | 'PJ';
    revenda?: '' | 'sim' | 'nao';
    com_pedidos?: boolean;
  }): Promise<{ total: number; clientes: Customer[] }> {
    const searchParams = new URLSearchParams();
    if (params?.termo) searchParams.append('termo', params.termo);
    if (params?.limite) searchParams.append('limite', String(params.limite));
    if (params?.offset) searchParams.append('offset', String(params.offset));
    if (params?.tipo) searchParams.append('tipo', params.tipo);
    if (params?.revenda) searchParams.append('revenda', params.revenda);
    if (params?.com_pedidos) searchParams.append('com_pedidos', '1');

    const qs = searchParams.toString();
    const endpoint = `/api/admin/clientes${qs ? `?${qs}` : ''}`;
    return await request<{ total: number; clientes: Customer[] }>(endpoint);
  },

  async getCustomerById(id: number): Promise<{ cliente: Customer; pedidos: Order[] }> {
    return await request<{ cliente: Customer; pedidos: Order[] }>(`/api/admin/clientes/${id}`);
  },

  async getCustomersSummary(): Promise<{ total: number; revendedores: number; compradores: number }> {
    return await request<{ total: number; revendedores: number; compradores: number }>('/api/admin/clientes-resumo');
  },

  async getConversationsWithoutCustomer(dias = 30): Promise<{ total: number; conversas: ConversaSemCadastro[] }> {
    return await request<{ total: number; conversas: ConversaSemCadastro[] }>(`/api/admin/clientes-sem-cadastro?dias=${dias}`);
  },

  async createCustomer(cliente: Partial<Customer>): Promise<{ cliente: Customer; criado: boolean }> {
    return await request<{ sucesso: boolean; cliente: Customer; criado: boolean }>('/api/admin/clientes', {
      method: 'POST',
      body: JSON.stringify(cliente)
    });
  },

  async updateCustomer(id: number, cliente: Partial<Customer>): Promise<{ cliente: Customer }> {
    return await request<{ sucesso: boolean; cliente: Customer }>(`/api/admin/clientes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(cliente)
    });
  },

  async setCustomerRevenda(id: number, revenda_aprovada: boolean, observacao: string): Promise<{ cliente: Customer }> {
    return await request<{ sucesso: boolean; cliente: Customer }>(`/api/admin/clientes/${id}/revenda`, {
      method: 'PATCH',
      body: JSON.stringify({ revenda_aprovada, observacao })
    });
  },

  async deleteCustomer(id: number): Promise<void> {
    await request(`/api/admin/clientes/${id}`, {
      method: 'DELETE'
    });
  },

  async lookupCep(cep: string): Promise<{ ok: boolean; endereco?: any; motivo?: string }> {
    const limpo = (cep || '').replace(/\D/g, '');
    if (limpo.length !== 8) return { ok: false, motivo: 'CEP deve ter 8 dígitos.' };
    try {
      const res = await fetch(`https://viacep.com.br/ws/${limpo}/json/`);
      const data = await res.json();
      if (!res.ok || data.erro) {
        return { ok: false, motivo: 'CEP não encontrado no ViaCEP.' };
      }
      return {
        ok: true,
        endereco: {
          cep: limpo,
          logradouro: data.logradouro || '',
          bairro: data.bairro || '',
          cidade: data.localidade || '',
          uf: data.uf || '',
          estado: data.uf || ''
        }
      };
    } catch {
      return { ok: false, motivo: 'Falha na conexão com o serviço de CEP.' };
    }
  }
};

