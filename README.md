# 🍰 Sistema Casa do Doce — Cloudflare Architecture (Workers + D1 + R2 + Pages)

Sistema completo e unificado de **Vendas, Atendimento via Chatbot (Chatvolt/WhatsApp) e Painel Administrativo com Kanban e Impressão Térmica (80mm)** da **Casa do Doce**, construído sobre a infraestrutura global da Cloudflare para latência sub-50ms e custo otimizado.

---

## 🏛️ 1. Arquitetura da Solução

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│                               CLOUDFLARE GLOBAL NETWORK                                │
│                                                                                        │
│   ┌───────────────────────────────────┐        ┌───────────────────────────────────┐   │
│   │   Cloudflare Pages (Front-end)    │        │      Cloudflare Worker (API)      │   │
│   │   - React 18 + Vite + TypeScript  │──REST─►│   - Framework Hono / Web Fetch    │   │
│   │   - TailwindCSS + UI Components   │◄───────│   - Auth Middleware (JWT/RBAC)    │   │
│   │   - TanStack Query (Polling 15s)  │        │   - D1 Relational Engine          │   │
│   │   - Impressão de Comanda 80mm     │        │   - R2 Storage Engine (PDFs)      │   │
│   └───────────────────────────────────┘        └─────────┬─────────┬───────────────┘   │
│                                                          │         │                   │
│                 ┌────────────────────────────────────────┘         │                   │
│                 ▼                                                  ▼                   │
│   ┌───────────────────────────┐                       ┌─────────────────────────┐      │
│   │  Cloudflare D1 (SQLite)   │                       │  Cloudflare R2 Storage  │      │
│   │  - 3 Usuários & Sessões   │                       │  - 11 Catálogos em PDF  │      │
│   │  - 858 Produtos           │                       │  - URLs Canônicas       │      │
│   │  - Carrinhos & Pedidos    │                       └─────────────────────────┘      │
│   │  - Horários & Auditoria   │                                                        │
│   └───────────────────────────┘                                                        │
└───────────────────────────────────────┬────────────────────────────────────────────────┘
                                        │ HTTPS
                                        ▼
                        ┌───────────────────────────────┐
                        │      API do Chatvolt          │
                        │ (Mensagens, Anexos, Variáveis)│
                        └───────────────────────────────┘
```

---

## 🚀 2. Como Rodar Localmente

### Pré-requisitos
* Node.js v20+ instalado
* Wrangler instalado (`npm install -g wrangler` ou via `npx wrangler`)

### Passo 1: Configurar e Iniciar o Backend (Worker + D1 + R2)
```bash
cd backend
npm install

# 1. Executar as Migrações do D1 localmente (Schema + Seed com 858 produtos e admin)
npm run d1:migrate:local

# 2. Iniciar o servidor local do Cloudflare Worker (Porta 8787)
npm run dev
```

### Passo 2: Configurar e Iniciar o Frontend (Cloudflare Pages / Vite)
Em um novo terminal:
```bash
cd frontend
npm install

# Iniciar o servidor Vite (Porta 5173 com proxy automático para o Worker)
npm run dev
```
Acesse no seu navegador: **`http://localhost:5173`**

---

## 🔑 3. Credenciais Padrão (RBAC)

| Perfil | E-mail | Senha | Permissões |
| :--- | :--- | :--- | :--- |
| **👑 Admin** | `admin@casadodoce.com.br` | `SenhaForteSegura123!` | Acesso total, edição de preços, upload no R2 e gestão de usuários. |
| **💼 Operador** | `operador@casadodoce.com.br` | `Operador123!` | Gerencia pedidos, cria pedidos manuais, monitora carrinhos e consulta produtos. |
| **👨‍🍳 Cozinha** | `cozinha@casadodoce.com.br` | `Cozinha123!` | Visão simplificada de produção (Kanban) e marcação de pedidos como "Pronto". |

---

## 💻 4. Exemplos de Comandos cURL da API

### 4.1. Login Administrativo (`POST /api/auth/login`)
```bash
curl -X POST "http://127.0.0.1:8787/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@casadodoce.com.br",
    "senha": "SenhaForteSegura123!"
  }'
```

### 4.2. Listar Pedidos do Kanban (`GET /api/admin/pedidos`)
```bash
curl -X GET "http://127.0.0.1:8787/api/admin/pedidos" \
  -H "Authorization: Bearer {TOKEN_JWT}"
```

### 4.3. Atualizar Status do Pedido (`PATCH /api/admin/pedidos/{id}/status`)
```bash
curl -X PATCH "http://127.0.0.1:8787/api/admin/pedidos/PED-20260918-1001/status" \
  -H "Authorization: Bearer {TOKEN_JWT}" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "Pronto para Retirada",
    "notificar_cliente": true
  }'
```

### 4.4. Atualizar Preço de Produto (`PATCH /api/admin/produtos/{id}`)
```bash
curl -X PATCH "http://127.0.0.1:8787/api/admin/produtos/1" \
  -H "Authorization: Bearer {TOKEN_JWT}" \
  -H "Content-Type: application/json" \
  -d '{
    "preco": "R$ 2,10",
    "preco_numerico": 2.10,
    "ativo": 1
  }'
```

### 4.5. Upload de Novo PDF de Catálogo no R2 (`PUT /api/admin/catalogos/{chave}/upload`)
```bash
curl -X PUT "http://127.0.0.1:8787/api/admin/catalogos/tortas_cliente/upload" \
  -H "Authorization: Bearer {TOKEN_JWT}" \
  -H "Content-Type: application/pdf" \
  --data-binary "@/caminho/para/Novo_Catalogo_Tortas.pdf"
```

---

## 🌐 5. Deploy em Produção na Cloudflare

### 5.1. Criar Recursos na Cloudflare
```bash
# Criar banco D1
wrangler d1 create casadodoce-db

# Criar bucket R2
wrangler r2 bucket create casadodoce-midia

# Aplicar schema e seed no D1 remoto
wrangler d1 execute casadodoce-db --remote --file=migrations/0001_schema.sql
wrangler d1 execute casadodoce-db --remote --file=migrations/0002_seed.sql

# Atualizar o database_id no backend/wrangler.toml
```

### 5.2. Publicar a API (Worker)
```bash
cd backend
wrangler deploy
```

### 5.3. Publicar o Front-end (Cloudflare Pages)
```bash
cd frontend
npm run build
npx wrangler pages deploy dist --project-name=admin-casadodoce
```
Ou conecte o repositório Git diretamente no painel do Cloudflare Pages apontando para:
* **Build command**: `npm run build`
* **Build output directory**: `dist`
* **Root directory**: `frontend`
