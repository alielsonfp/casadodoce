# 🍰 Casa do Doce — Sistema Unificado Cloudflare (Workers + D1 + R2 + Static Assets)

Sistema completo e unificado de **Vendas, Atendimento via Chatbot (Chatvolt/WhatsApp) e Painel Administrativo com Kanban e Impressão Térmica (80mm)** da **Casa do Doce**.

O **Front-end SPA (React/Vite)** e o **Back-end Serverless (Worker API)** rodam no **mesmo Worker**, sob o mesmo domínio, com latência sub-20ms e custo otimizado na rede global da Cloudflare.

> 📖 **Consulte a [Documentação Completa das APIs](file:///home/anderson/Documents/Notebook/CHATVOLT/casa-do-doce-sistema-cloudflare/DOCUMENTACAO_APIS.md)** para visualizar todos os endpoints, parâmetros e comandos cURL prontos para execução.

---

## 🏛️ 1. Arquitetura Unificada

```
                                  CLOUDFLARE WORKER UNIFICADO
                          (ex: https://casadodoce-sistema.workers.dev)
                                                │
                 ┌──────────────────────────────┴──────────────────────────────┐
                 │                                                             │
                 ▼                                                             ▼
     ┌───────────────────────┐                                     ┌───────────────────────┐
     │   Front-end (Assets)  │                                     │     Back-end (API)    │
     │   - React 18 + Vite   │                                     │   - Hono / REST API   │
     │   - TailwindCSS UI    │                                     │   - Auth JWT (PBKDF2) │
     │   - Rotas: /, /pedidos│                                     │   - Rotas: /api/*     │
     │   - Comanda 80mm      │                                     │   - Chatbot & Hooks   │
     └───────────────────────┘                                     └───────────┬───────────┘
                                                                               │
                                    ┌──────────────────────────────────────────┼───────────────────────┐
                                    ▼                                          ▼                       ▼
                       ┌─────────────────────────┐                ┌─────────────────────────┐    ┌───────────┐
                       │  Cloudflare D1 (SQLite) │                │  Cloudflare R2 Storage  │    │ Chatvolt  │
                       │  - 3 Usuários & RBAC    │                │  - 11 Catálogos em PDF  │    │ WhatsApp  │
                       │  - 858 Produtos         │                │  - URLs Canônicas       │    │ API       │
                       │  - Carrinhos & Pedidos  │                └─────────────────────────┘    └───────────┘
                       └─────────────────────────┘
```

---

## 🚀 2. Testar Localmente (Tudo Unificado em 1 Porta)

O sistema compila o Front-end e o serve pelo Worker na porta **`8787`**:

```bash
# 1. Compilar o front e iniciar o Worker unificado
npm run dev
```

Acesse no seu navegador: **`http://localhost:8787`**
* O Front-end SPA abrirá diretamente na raiz (`/`).
* A API responderá em `http://localhost:8787/api/*`.
* O healthcheck responderá em `http://localhost:8787/health`.

### 🔑 Credenciais Padrão (RBAC):
* **👑 Administrador**: `admin@casadodoce.com.br` | Senha: `SenhaForteSegura123!`
* **💼 Operador**: `operador@casadodoce.com.br` | Senha: `Operador123!`
* **👨‍🍳 Cozinha**: `cozinha@casadodoce.com.br` | Senha: `Cozinha123!`

---

## ☁️ 3. Guia Passo a Passo: Criar e Configurar na Cloudflare (Produção)

Siga estes passos simples para colocar o sistema no ar na sua conta Cloudflare:

### Passo 1: Autenticar no Cloudflare
Se ainda não estiver logado no Wrangler, execute:
```bash
npx wrangler login
```
*Irá abrir o navegador para você autorizar o acesso à sua conta Cloudflare.*

---

### Passo 2: Criar o Banco de Dados D1 (SQLite)
```bash
npx wrangler d1 create casadodoce-db
```
O terminal exibirá uma saída parecida com:
```toml
[[d1_databases]]
binding = "DB"
database_name = "casadodoce-db"
database_id = "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
```
👉 **Copie esse `database_id`** e cole dentro do arquivo `backend/wrangler.toml` na linha `database_id`.

---

### Passo 3: Criar o Bucket de Mídia R2 (Catálogos em PDF)
```bash
npx wrangler r2 bucket create casadodoce-midia
```

---

### Passo 4: Criar o KV (Cache & Configurações Rápidas)
```bash
npx wrangler kv:namespace create KV_CACHE
```
👉 **Copie o `id` retornado** e cole em `backend/wrangler.toml` na linha `id` de `[[kv_namespaces]]`.

---

### Passo 5: Executar as Migrações no Banco D1 de Produção
Aplique o schema das tabelas e o seed inicial dos **858 produtos** e usuários na nuvem:
```bash
# 1. Cria as 8 tabelas e índices
npx wrangler d1 execute casadodoce-db --remote --file=backend/migrations/0001_schema.sql

# 2. Insere os 858 produtos, usuários admin, catálogos e horários
npx wrangler d1 execute casadodoce-db --remote --file=backend/migrations/0002_seed.sql
```

---

### Passo 6: Definir Variáveis e Segredos de Produção (Opcional)
Se desejar alterar a chave do Chatvolt ou o segredo JWT de produção:
```bash
cd backend
npx wrangler secret put JWT_SECRET
# Digite uma chave forte de 32+ caracteres

npx wrangler secret put CHATVOLT_API_KEY
# Digite a sua chave de API da Chatvolt (ou mantenha a padrão já configurada)
```

---

### Passo 7: Fazer o Deploy Unificado (1 Comando)
Na pasta raiz do projeto, execute:
```bash
npm run deploy
```
Este comando executa:
1. `npm --prefix frontend run build` (compila o React com Tailwind em `frontend/dist`).
2. `cd backend && wrangler deploy` (sobe o Worker com a API + Assets Estáticos).

Ao final, a Cloudflare fornecerá a URL pública oficial do sistema, por exemplo:
`https://casadodoce-sistema.<seu-subdominio>.workers.dev`

---

## 🌐 4. Vincular Domínio Personalizado (Ex: `painel.casadodoce.com.br`)

1. Acesse o **Cloudflare Dashboard** (`dash.cloudflare.com`).
2. Vá em **Workers & Pages** > selecione o worker **`casadodoce-sistema`**.
3. Clique na aba **Settings** > **Triggers** (ou **Domínios e Rotas**).
4. Clique em **Add Custom Domain** e digite:
   `painel.casadodoce.com.br` (ou `casadodoce.com.br`).
5. A Cloudflare gerará o certificado SSL automático e o roteamento global em menos de 1 minuto!

---

## 💻 5. Endpoints REST da API Unificada

Todas as rotas da API estão disponíveis no mesmo domínio:

* `POST /api/auth/login`: Login administrativo e emissão de token JWT.
* `GET /api/auth/me`: Dados do usuário logado e perfil RBAC.
* `GET /api/admin/pedidos`: Lista pedidos com filtros (status, data, loja, tipo).
* `PATCH /api/admin/pedidos/:id/status`: Altera status no Kanban e notifica cliente.
* `POST /api/admin/pedidos`: Criação manual de pedidos pelo atendente.
* `GET /api/admin/carrinhos`: Monitor de conversas ativas no Chatvolt.
* `GET /api/admin/produtos`: Busca com debounce nos 858 produtos.
* `PATCH /api/admin/produtos/:id`: Edição inline de preços (exclusivo admin).
* `GET /api/admin/catalogos`: Lista os 11 catálogos canônicos em PDF.
* `PUT /api/admin/catalogos/:chave/upload`: Upload direto de PDF para o Cloudflare R2.
* `GET /api/admin/configuracoes`: Horários da semana e feriados.
* `GET /api/chatbot/produtos`: Busca de produtos pelo bot do WhatsApp.
* `POST /api/chatbot/carrinho/item`: Adiciona item ao carrinho no bot.
* `POST /api/chatbot/pedido`: Fecha pedido automaticamente pelo bot.
* `POST /api/chatbot/enviar-catalogo`: Dispara mensagem com PDF anexo na conversa do Chatvolt.
