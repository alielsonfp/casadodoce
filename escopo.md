# Guia Completo de Arquitetura Cloudflare (Workers + D1 + R2 + Pages)
### Sistema de Vendas, Chatbot e Painel Administrativo — Casa do Doce

---

## 1. Visão Geral da Nova Arquitetura com Front-end & Autenticação

```
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                       CLIENTES & USUÁRIOS                                        │
│                                                                                                  │
│       [ WhatsApp / Chatvolt ]                     [ Gerentes / Atendentes / Cozinha ]            │
│                  │                                                 │                             │
└──────────────────┼─────────────────────────────────────────────────┼─────────────────────────────┘
                   │ Webhooks & APIs                                 │ HTTPS (SPA / Painel)
                   ▼                                                 ▼
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   CLOUDFLARE GLOBAL NETWORK                                      │
│                                                                                                  │
│   ┌────────────────────────────────┐                 ┌────────────────────────────────────────┐  │
│   │        Cloudflare Pages        │                 │         Cloudflare Worker (API)        │  │
│   │  (Front-end React/Vite Admin)  │───(REST/Auth)──►│   - Roteador de Rotas (Bot & Admin)    │  │
│   │  - Autenticação (Login)        │                 │   - Auth Middleware (JWT / Cookies)    │  │
│   │  - Kanban de Pedidos           │                 │   - Regras de Negócio & Fuso Horário   │  │
│   │  - Gestão de Produtos/Preços   │                 │   - Validação de Payloads              │  │
│   │  - Monitor de Carrinhos        │                 └───────────┬─────────┬──────────┬───────┘  │
│   │  - Gestão de PDFs e Horários   │                             │         │          │          │
│   └────────────────────────────────┘                             │         │          │          │
│                                                                  │         │          │          │
│                 ┌────────────────────────────────────────────────┘         │          └───────┐  │
│                 ▼                                                          ▼                  ▼  │
│    ┌─────────────────────────┐                                ┌─────────┐      ┌──────────┐      │
│    │ Cloudflare D1 (SQLite)  │                                │  KV /   │      │    R2    │      │
│    │ - Usuários e Permissões │                                │ Sessões │      │ Storage  │      │
│    │ - Produtos e Preços     │                                │ & Cache │      │ (PDFs e  │      │
│    │ - Carrinhos em Aberto   │                                └─────────┘      │ Imagens) │      │
│    │ - Pedidos e Auditoria   │                                                 └──────────┘      │
│    └─────────────────────────┘                                                                   │
└──────────────────────────────────────┬───────────────────────────────────────────────────────────┘
                                       │
                                       │ HTTPS (Envio de Mensagens, Anexos, Variáveis)
                                       ▼
                       ┌────────────────────────────────────────┐
                       │            API do Chatvolt             │
                       └────────────────────────────────────────┘
```

---

## 2. Front-end Administrativo (Cloudflare Pages)

### 2.1. Stack Tecnológica Recomendada
* **Framework**: React (Vite) ou Next.js (Static Export / Edge).
* **Estilização**: TailwindCSS + Shadcn/UI (interface moderna, responsiva para celular e desktop).
* **State & Fetching**: TanStack Query (React Query) para sincronização automática dos pedidos a cada 15-30s.
* **Hospedagem**: **Cloudflare Pages** (Deploy contínuo via GitHub/GitLab com custo zero de build e CDN global).

### 2.2. Telas e Módulos do Sistema

| Módulo | Funcionalidades Principais |
| :--- | :--- |
| **Login & Perfil** | Autenticação segura via e-mail e senha, suporte a "Lembrar-me", alteração de senha e encerramento de sessão. |
| **Painel de Pedidos (Kanban & Lista)** | Visualização por colunas: *Aguardando Pagamento*, *Em Produção*, *Pronto para Retirada*, *Saiu para Entrega*, *Entregue*, *Cancelado*. Filtros por data, loja e tipo (Entrega vs Retirada). Impressão de comandas térmicas (80mm). |
| **Carrinhos em Tempo Real** | Monitoramento das conversas em andamento no Chatvolt. Mostra o que os clientes colocaram no carrinho sem finalizar, permitindo ações ativas de recuperação. |
| **Catálogo de Produtos** | Tabela completa com os 858 itens: busca instantânea, edição inline de preços, troca rápida de status (Ativo/Inativo/Sob Consulta), filtros por canal (Cliente/Revenda) e macro-categoria. |
| **Central de PDFs (R2)** | Upload direto dos 11 catálogos em PDF para o Cloudflare R2 com geração instantânea de URL canônica. Substitui os arquivos sem quebrar links antigos no bot. |
| **Horários e Feriados** | Configuração dinâmica de janelas de atendimento por dia da semana e cadastro de feriados/folgas, sem precisar alterar código. |
| **Usuários e Acessos** | Criação de novos operadores, atribuição de perfis (`admin`, `operador`, `cozinha`) e bloqueio de usuários. |

---

## 3. Autenticação e Segurança (RBAC)

### 3.1. Mecânica de Autenticação
1. **Hash de Senha**: Criptografia baseada em PBKDF2 ou WebCrypto SHA-256 com Salt único por usuário dentro do Worker.
2. **Tokens**: Emissão de **JWT (JSON Web Token)** assinado com chave secreta no Worker, armazenado em cookie `HttpOnly`, `Secure`, `SameSite=Strict` (ou enviado via cabeçalho `Authorization: Bearer <token>`).
3. **Controle de Acesso Baseado em Perfis (RBAC)**:
   * **`admin`**: Acesso irrestrito a todas as abas, relatórios financeiros, alteração de preços e gestão de usuários.
   * **`operador`**: Gerencia carrinhos, atualiza status de pedidos, cria pedidos manuais e consulta produtos. Não edita preços nem mexe em usuários.
   * **`cozinha`**: Acesso simplificado exclusivamente ao Kanban de Pedidos para visualização dos itens em preparação e alteração para "Pronto".

---

## 4. Novo Esquema Relacional no Cloudflare D1 (SQLite)

Execute as instruções abaixo para criar as tabelas completas no seu banco D1:

```sql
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
  status TEXT NOT NULL DEFAULT 'Aguardando Pagamento', -- 'Aguardando Pagamento', 'Em Produção', 'Pronto', 'Entregue', 'Cancelado'
  data_encomenda TEXT,
  retirada_ou_entrega TEXT,
  loja TEXT,
  observacoes TEXT,
  criado_por TEXT DEFAULT 'Chatbot' -- 'Chatbot' ou ID do usuário operador
);

-- 6. TABELA DE CATÁLOGOS PDF (INTEGRADO AO R2)
CREATE TABLE IF NOT EXISTS catalogos_pdf (
  chave TEXT PRIMARY KEY, -- ex: 'tortas_cliente'
  titulo TEXT NOT NULL,
  canal TEXT NOT NULL,
  r2_object_key TEXT NOT NULL,
  url_publica TEXT NOT NULL,
  tamanho_bytes INTEGER,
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
```

---

## 5. Endpoints do Worker para o Front-end (Com cURL)

### 5.1. Autenticação: Efetuar Login (`POST /api/auth/login`)

* **URL**: `https://api.casadodoce.com.br/api/auth/login`
* **Método**: `POST`
* **Content-Type**: `application/json`

#### 💻 cURL:
```bash
curl -X POST "https://api.casadodoce.com.br/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@casadodoce.com.br",
    "senha": "SenhaForteSegura123!"
  }'
```

#### Resposta Esperada (200 OK):
```json
{
  "sucesso": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "id": "usr_9981247",
    "nome": "Gerência Casa do Doce",
    "email": "admin@casadodoce.com.br",
    "perfil": "admin"
  }
}
```

---

### 5.2. Gestão de Pedidos: Listar e Filtrar Pedidos (`GET /api/admin/pedidos`)

* **URL**: `https://api.casadodoce.com.br/api/admin/pedidos?status=Em%20Producao&data=2026-09-18`
* **Método**: `GET`
* **Autenticação**: `Bearer {TOKEN_JWT}`

#### 💻 cURL:
```bash
curl -X GET "https://api.casadodoce.com.br/api/admin/pedidos?status=Em%20Producao" \
  -H "Authorization: Bearer {TOKEN_JWT}"
```

#### Resposta Esperada (200 OK):
```json
{
  "total": 1,
  "pedidos": [
    {
      "id_pedido": "PED-20260918-7492",
      "cliente": "Maria Silva",
      "telefone": "11988887777",
      "status": "Em Produção",
      "total_final": 120.00,
      "data_encomenda": "2026-09-20",
      "retirada_ou_entrega": "Retirada",
      "loja": "Loja Centro",
      "itens_lista": "1x Torta Holandesa (G) - R$ 120,00"
    }
  ]
}
```

---

### 5.3. Gestão de Pedidos: Atualizar Status (`PATCH /api/admin/pedidos/{id}/status`)

Usado pelo Kanban do painel para mover o card para "Pronto", "Saiu para Entrega", etc.

* **URL**: `https://api.casadodoce.com.br/api/admin/pedidos/PED-20260918-7492/status`
* **Método**: `PATCH`
* **Autenticação**: `Bearer {TOKEN_JWT}`

#### 💻 cURL:
```bash
curl -X PATCH "https://api.casadodoce.com.br/api/admin/pedidos/PED-20260918-7492/status" \
  -H "Authorization: Bearer {TOKEN_JWT}" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "Pronto para Retirada",
    "notificar_cliente": true
  }'
```

---

### 5.4. Gestão de Produtos: Atualizar Preço ou Disponibilidade (`PATCH /api/admin/produtos/{id}`)

* **URL**: `https://api.casadodoce.com.br/api/admin/produtos/142`
* **Método**: `PATCH`
* **Autenticação**: `Bearer {TOKEN_JWT}`

#### 💻 cURL:
```bash
curl -X PATCH "https://api.casadodoce.com.br/api/admin/produtos/142" \
  -H "Authorization: Bearer {TOKEN_JWT}" \
  -H "Content-Type: application/json" \
  -d '{
    "preco": "R$ 135,00",
    "preco_numerico": 135.00,
    "ativo": 1,
    "sob_consulta": 0
  }'
```

---

### 5.5. Central de Catálogos: Upload de Novo PDF para o R2 (`PUT /api/admin/catalogos/{chave}/upload`)

O front-end envia o arquivo binário diretamente para a API do Worker, que grava no bucket **Cloudflare R2** sem depender do Google Drive.

* **URL**: `https://api.casadodoce.com.br/api/admin/catalogos/tortas_cliente/upload`
* **Método**: `PUT`
* **Autenticação**: `Bearer {TOKEN_JWT}`
* **Content-Type**: `application/pdf`

#### 💻 cURL:
```bash
curl -X PUT "https://api.casadodoce.com.br/api/admin/catalogos/tortas_cliente/upload" \
  -H "Authorization: Bearer {TOKEN_JWT}" \
  -H "Content-Type: application/pdf" \
  --data-binary "@/caminho/para/Novo_Catalogo_Tortas.pdf"
```

#### Resposta Esperada (200 OK):
```json
{
  "sucesso": true,
  "mensagem": "Catálogo de Tortas atualizado com sucesso no R2!",
  "url_publica": "https://midia.casadodoce.com.br/catalogos/Catalogo_Tortas_Cliente.pdf",
  "tamanho_bytes": 21458912
}
```

---

## 6. Configuração no `wrangler.toml`

Exemplo do arquivo unificado para publicar a API com suporte a D1, R2 e variáveis do Chatvolt:

```toml
name = "api-casadodoce"
main = "src/index.js"
compatibility_date = "2026-09-18"

# Banco SQLite Relacional
[[d1_databases]]
binding = "DB"
database_name = "casadodoce-db"
database_id = "xxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"

# Armazenamento de Arquivos e PDFs
[[r2_buckets]]
binding = "BUCKET_MIDIA"
bucket_name = "casadodoce-midia"
preview_bucket_name = "casadodoce-midia-preview"

# Cache de Sessão e Configurações Rápidas
[[kv_namespaces]]
binding = "KV_CACHE"
id = "xxxxxx_kv_id"

[vars]
CHATVOLT_API_KEY = "fcf3431d-6217-4299-8897-e6b9d40874d6"
JWT_SECRET = "sua_chave_secreta_super_forte_de_32_caracteres"
BASE_URL_MIDIA = "https://midia.casadodoce.com.br"
```

---

## 7. Roteiro de Implementação Recomendado

1. **Infraestrutura**:
   * Criar o banco D1 (`wrangler d1 create casadodoce-db`) e aplicar o schema SQL do item 4.
   * Criar o bucket R2 (`wrangler r2 bucket create casadodoce-midia`).
   * Criar o primeiro usuário `admin` via script ou SQL seed.
2. **Worker (Backend)**:
   * Implementar rotas públicas (`/api/chatbot/*`) para atendimento do Chatvolt.
   * Implementar middleware de autenticação (`/api/admin/*`) validando o token JWT.
   * Implementar CRUD de produtos, rotas de pedidos e rota de upload para o R2.
3. **Pages (Front-end)**:
   * Inicializar o projeto (`npm create vite@latest admin-casadodoce -- --template react-ts`).
   * Adicionar TailwindCSS + Shadcn/UI.
   * Criar a camada de login conectando em `/api/auth/login`.
   * Criar o Kanban de Pedidos com polling automático e a tabela de edição de preços.
   * Fazer o deploy no Cloudflare Pages conectado ao repositório Git.