-- 1. TABELA DE USUÁRIOS ADMINISTRATIVOS
CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  senha_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  perfil TEXT NOT NULL DEFAULT 'operador', -- 'admin', 'operador', 'cozinha'
  ativo INTEGER NOT NULL DEFAULT 1,
  criado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  ultimo_login TEXT
);

-- 2. TABELA DE SESSÕES / TOKENS ATIVOS
CREATE TABLE IF NOT EXISTS sessoes (
  id TEXT PRIMARY KEY,
  usuario_id TEXT NOT NULL,
  token_jwt TEXT NOT NULL,
  expira_em TEXT NOT NULL,
  criado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE CASCADE
);

-- 3. TABELA DE PRODUTOS
CREATE TABLE IF NOT EXISTS produtos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  nome TEXT NOT NULL,
  tamanho TEXT,
  massa TEXT,
  recheio TEXT,
  cobertura TEXT,
  preco TEXT NOT NULL,
  preco_numerico REAL NOT NULL DEFAULT 0.0,
  unidade TEXT,
  classe TEXT,
  catalogo TEXT,
  canal TEXT NOT NULL DEFAULT 'Cliente', -- 'Cliente' ou 'Revenda'
  sob_consulta INTEGER NOT NULL DEFAULT 0,
  ativo INTEGER NOT NULL DEFAULT 1,
  atualizado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 4. TABELA DE CARRINHOS (CHATBOT & ATENDIMENTO)
CREATE TABLE IF NOT EXISTS carrinhos (
  chave TEXT PRIMARY KEY, -- conversationId ou telefone
  conversation_id TEXT,
  telefone TEXT,
  cliente TEXT,
  endereco TEXT,
  itens_json TEXT NOT NULL DEFAULT '[]',
  total_parcial REAL NOT NULL DEFAULT 0.0,
  data_encomenda TEXT,
  retirada_ou_entrega TEXT,
  loja TEXT,
  status TEXT NOT NULL DEFAULT 'aberto', -- 'aberto', 'abandonado', 'convertido'
  ultima_atualizacao TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 5. TABELA DE PEDIDOS
CREATE TABLE IF NOT EXISTS pedidos (
  id_pedido TEXT PRIMARY KEY,
  conversation_id TEXT,
  telefone TEXT NOT NULL,
  cliente TEXT NOT NULL,
  endereco TEXT,
  itens_lista TEXT NOT NULL,
  total_final REAL NOT NULL,
  data_hora TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
  status TEXT NOT NULL DEFAULT 'Aguardando Pagamento', -- 'Aguardando Pagamento', 'Em Produção', 'Pronto para Retirada', 'Saiu para Entrega', 'Entregue', 'Cancelado'
  data_encomenda TEXT,
  retirada_ou_entrega TEXT,
  loja TEXT,
  observacoes TEXT,
  criado_por TEXT DEFAULT 'Chatbot' -- 'Chatbot' ou ID do usuário operador
);

-- 6. TABELA DE CATÁLOGOS PDF (INTEGRADO AO GOOGLE DRIVE & R2)
CREATE TABLE IF NOT EXISTS catalogos_pdf (
  chave TEXT PRIMARY KEY, -- ex: 'tortas_cliente'
  titulo TEXT NOT NULL,
  canal TEXT NOT NULL,
  nome_arquivo TEXT,
  google_drive_id TEXT,
  link_download TEXT,
  link_visualizacao TEXT,
  r2_object_key TEXT,
  url_publica TEXT NOT NULL,
  tamanho_bytes INTEGER,
  tamanho_formatado TEXT,
  atualizado_em TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- 7. TABELA DE CONFIGURAÇÕES GERAIS (HORÁRIOS, DIAS ESPECIAIS)
CREATE TABLE IF NOT EXISTS configuracoes (
  chave TEXT PRIMARY KEY,
  valor TEXT NOT NULL,
  descricao TEXT
);

-- 8. LOGS DE AUDITORIA
CREATE TABLE IF NOT EXISTS logs_auditoria (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id TEXT,
  acao TEXT NOT NULL,
  entidade TEXT NOT NULL,
  entidade_id TEXT,
  detalhes TEXT,
  data_hora TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
);

-- Índices para alta performance
CREATE INDEX IF NOT EXISTS idx_produtos_busca ON produtos(nome, canal, catalogo, ativo);
CREATE INDEX IF NOT EXISTS idx_pedidos_status ON pedidos(status, data_hora);
CREATE INDEX IF NOT EXISTS idx_carrinhos_status ON carrinhos(status, ultima_atualizacao);
