# 📖 Documentação Completa das APIs — Sistema Casa do Doce
### Arquitetura Cloudflare Unificada (Workers + D1 + R2 + Static Assets + Chatvolt)

Esta documentação descreve todos os endpoints REST disponibilizados pela API do sistema da **Casa do Doce**, detalhando métodos, cabeçalhos, parâmetros de requisição, modelos de resposta e exemplos prontos em **cURL**.

---

## 🌐 1. Ambientes e URLs Base

| Ambiente | URL Base | Descrição |
| :--- | :--- | :--- |
| **Produção (Cloudflare Edge)** | `https://casadodoce-sistema.anderson-9d7.workers.dev` | Rede Global Cloudflare com latência sub-50ms |
| **Local (Wrangler Dev)** | `http://localhost:8787` | Worker local integrado com D1 e Front-end |

---

## 🔐 2. Autenticação e Perfis de Acesso (RBAC)

A segurança do sistema é baseada em **Tokens JWT (JSON Web Token)** gerados no login e verificados pelo middleware de autorização do Worker.

### Cabeçalho Obrigatório para Rotas Administrativas (`/api/admin/*`):
```http
Authorization: Bearer {SEU_TOKEN_JWT}
Content-Type: application/json
```

### Perfis de Acesso:
* **`admin`**: Acesso total (edição de preços, exclusão de clientes, alteração de usuários e configurações).
* **`operador`**: Gerenciamento de pedidos, consulta de clientes, carrinhos e produtos. Bloqueado de editar preços ou excluir registros.
* **`cozinha`**: Acesso focado ao Kanban de pedidos para visualização e atualização de status para "Pronto". Bloqueado de dados cadastrais e preços (retorna `403 Forbidden`).

---

## 📑 3. Sumário de Endpoints

| Categoria | Método | Rota | Autenticação | Descrição |
| :--- | :---: | :--- | :---: | :--- |
| **Healthcheck** | `GET` | `/health` | Pública | Status da API e horário de atendimento da loja |
| **Autenticação** | `POST` | `/api/auth/login` | Pública | Login de operadores/admins com geração de JWT |
| | `GET` | `/api/auth/me` | Bearer JWT | Dados do usuário autenticado |
| | `POST` | `/api/auth/alterar-senha` | Bearer JWT | Troca de senha com hash seguro PBKDF2 |
| **Chatbot & WhatsApp** | `ALL` | `/api/chatbot/produtos` | Pública | Busca inteligente no catálogo com 858 itens |
| | `ALL` | `/api/chatbot/carrinho` | Pública | Consulta de carrinho e total parcial |
| | `POST` | `/api/chatbot/carrinho/item` | Pública | Adiciona produto com busca automática de preço no D1 |
| | `ALL` | `/api/chatbot/encomenda` | Pública | Define data, tipo (entrega/retirada) e loja |
| | `POST` | `/api/chatbot/pedido` | Pública | Fecha o pedido com anti-duplicidade em 5 minutos |
| | `ALL` | `/api/chatbot/cliente` | Pública | Consulta e cadastra cliente com sync no Chatvolt CRM |
| | `ALL` | `/api/chatbot/enviar-catalogo` | Pública | Retorna link do catálogo PDF solicitado |
| **Clientes** | `GET` | `/api/admin/clientes` | Bearer JWT | Listagem paginada com busca fonética e telefone |
| | `GET` | `/api/admin/clientes/:id` | Bearer JWT | Detalhes do cliente e histórico de compras |
| | `POST` | `/api/admin/clientes` | Bearer JWT | Cadastro de cliente com deduplicação por 8 dígitos |
| | `PUT` | `/api/admin/clientes/:id` | Bearer JWT | Atualização de dados cadastrais |
| | `DELETE` | `/api/admin/clientes/:id` | Admin | Exclusão de cliente |
| **Pedidos (Kanban)** | `GET` | `/api/admin/pedidos` | Bearer JWT | Lista de pedidos com filtros de status/loja/data |
| | `GET` | `/api/admin/pedidos/:id` | Bearer JWT | Detalhes completos do pedido |
| | `PATCH` | `/api/admin/pedidos/:id/status` | Bearer JWT | Avanço de etapa no Kanban com notificação opcional |
| | `POST` | `/api/admin/pedidos` | Bearer JWT | Criação manual de pedido pelo operador |
| **Produtos & Preços** | `GET` | `/api/admin/produtos` | Bearer JWT | Catálogo completo (858 itens) com filtros |
| | `PATCH` | `/api/admin/produtos/:id` | Admin | Edição rápida de preço e disponibilidade |
| **Carrinhos** | `GET` | `/api/admin/carrinhos` | Bearer JWT | Monitor de conversas e carrinhos para recuperação |
| | `DELETE` | `/api/admin/carrinhos/:chave` | Bearer JWT | Exclusão ou limpeza de carrinho abandonado |
| **Configurações** | `GET` | `/api/admin/configuracoes` | Bearer JWT | Horários da semana e feriados cadastrados |
| | `PUT` | `/api/admin/configuracoes` | Admin | Atualização de horários e dias especiais |
| **Catálogos (PDF)** | `GET` | `/api/admin/catalogos` | Bearer JWT | Lista dos 11 catálogos com links canônicos |
| | `PUT` | `/api/admin/catalogos/:chave/upload` | Admin | Upload de arquivo binário PDF para o Cloudflare R2 |
| **Usuários** | `GET` | `/api/admin/usuarios` | Admin | Lista de operadores e permissões |
| | `POST` | `/api/admin/usuarios` | Admin | Criação de novo usuário do sistema |
| | `PATCH` | `/api/admin/usuarios/:id` | Admin | Atualização de perfil, senha ou status |
| **Dashboard** | `GET` | `/api/admin/dashboard/stats` | Bearer JWT | Métricas consolidadas, faturamento e contagens |

---

## 4. Detalhamento dos Endpoints

### 4.1. Healthcheck & Status Geral

#### `GET /health`
Informa se o worker está operacional, o status de abertura da loja no fuso `America/Sao_Paulo` e horário da próxima abertura.

##### 💻 cURL:
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/health"
```

##### Resposta (200 OK):
```json
{
  "status": "online",
  "versao": "1.0.0",
  "fuso_horario": "America/Sao_Paulo",
  "timestamp": "2026-09-18T11:30:00.000Z",
  "atendimento": {
    "aberto_agora": true,
    "horario_atual": "18/09/2026 08:30",
    "dia_semana": "Sexta-feira",
    "mensagem": "Loja aberta no momento.",
    "proxima_abertura": ""
  }
}
```

---

### 4.2. Autenticação

#### `POST /api/auth/login`
Autentica o usuário pelo e-mail e senha, retornando token JWT assinado e dados do perfil.

##### 💻 cURL:
```bash
curl -X POST "https://casadodoce-sistema.anderson-9d7.workers.dev/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@casadodoce.com.br",
    "senha": "SenhaForteSegura123!"
  }'
```

##### Resposta (200 OK):
```json
{
  "sucesso": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "usuario": {
    "id": "usr_admin_001",
    "nome": "Administrador Casa do Doce",
    "email": "admin@casadodoce.com.br",
    "perfil": "admin"
  }
}
```

#### `GET /api/auth/me`
Retorna os dados do usuário associado ao token informado.

##### 💻 cURL:
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/auth/me" \
  -H "Authorization: Bearer {TOKEN_JWT}"
```

---

### 4.3. Chatbot & WhatsApp (Chatvolt Tools)

Endpoints consumidos pelas ferramentas do agente de IA no Chatvolt.

#### `GET / POST /api/chatbot/produtos`
Permite buscar produtos por termo, canal (`Cliente` ou `Revenda`), catálogo ou tamanho. Suporta buscas fonéticas sem acentos (ex: `alema` acha `TORTA ALEMÃ`, `limao` acha `TORTA DE LIMÃO`).

##### 💻 cURL:
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/produtos?q=brigadeiro&canal=Cliente&tamanho=M"
```

##### Resposta (200 OK):
```json
{
  "sucesso": true,
  "total": 1,
  "produtos": [
    {
      "id": 1,
      "nome": "BRIGADEIRO",
      "tamanho": "M",
      "preco": "R$ 1,90",
      "preco_numerico": 1.9,
      "unidade": "unidade",
      "classe": "Doces Tradicionais",
      "catalogo": "Doces",
      "canal": "Cliente"
    }
  ],
  "paginacao": {
    "total_itens": 1,
    "total_paginas": 1,
    "pagina_atual": 1,
    "itens_por_pagina": 20
  },
  "filtros_aplicados": {
    "canal": "cliente",
    "catalogo": "todos",
    "tamanho": "m",
    "busca_global": "brigadeiro"
  },
  "recomendacao_sazonal": {
    "titulo": "Linha Presente — Doces Finos",
    "itens": ["Trufas Artesanais", "Caixa Bombons Degustação"]
  }
}
```

---

#### `POST /api/chatbot/carrinho/item`
Adiciona ou incrementa um item no carrinho da conversa. **Se o bot não informar o preço, o Worker pesquisa automaticamente o valor oficial no catálogo D1**. Também associa o nome e endereço do cliente caso o telefone já exista na base.

##### 💻 cURL:
```bash
curl -X POST "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/carrinho/item" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "cmu61ok4s0zf0v3qegqg37s9y",
    "telefone": "11970002222",
    "nome": "BRIGADEIRO",
    "tamanho": "M",
    "canal": "Cliente",
    "quantidade": "12"
  }'
```

##### Resposta (200 OK):
```json
{
  "sucesso": true,
  "mensagem": "Item adicionado/atualizado no carrinho com sucesso!",
  "carrinho": {
    "chave": "cmu61ok4s0zf0v3qegqg37s9y",
    "itens": [
      {
        "nome": "BRIGADEIRO",
        "tamanho": "M",
        "preco": "R$ 1,90",
        "preco_numerico": 1.9,
        "quantidade": 12,
        "subtotal": 22.8
      }
    ],
    "total_parcial": 22.8,
    "itens_count": 1,
    "data_encomenda": "",
    "retirada_ou_entrega": "",
    "loja": ""
  },
  "atendimento": { "aberto_agora": true }
}
```

---

#### `ALL /api/chatbot/encomenda`
Atualiza os dados de entrega/retirada e data da encomenda no carrinho.

##### 💻 cURL:
```bash
curl -X POST "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/encomenda" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "cmu61ok4s0zf0v3qegqg37s9y",
    "data_encomenda": "2026-11-28",
    "retirada_ou_entrega": "entrega",
    "loja": "Loja Centro"
  }'
```

---

#### `POST /api/chatbot/pedido` (Fechar Carrinho)
Finaliza o carrinho e gera um novo pedido registrado no D1.
* **Proteção contra Duplicidade**: Se o robô repetir a chamada nos últimos 5 minutos, o sistema devolve o pedido já existente com `"duplicado": true`.
* **Validação de Entrega**: Se o pedido for do tipo `"entrega"` e faltarem o nome ou endereço do cliente, o sistema recusa com mensagem explicativa para o bot solicitar os dados faltantes.

##### 💻 cURL:
```bash
curl -X POST "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/pedido" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "cmu61ycl20e5mx7pg7ey83o02",
    "telefone": "11970009998",
    "data_encomenda": "2026-11-29",
    "retirada_ou_entrega": "entrega"
  }'
```

##### Resposta (200 OK):
```json
{
  "sucesso": true,
  "mensagem": "Pedido finalizado e registrado com sucesso!",
  "pedido": {
    "id_pedido": "PED-20260918-4912",
    "conversation_id": "cmu61ycl20e5mx7pg7ey83o02",
    "telefone": "11970009998",
    "cliente": "Cliente Grande Completo",
    "endereco": "Rua do Centro, 900 - Criciúma/SC",
    "itens_lista": "12x BRIGADEIRO (M) - R$ 22,80",
    "total_final": 22.8,
    "status": "Aguardando Pagamento",
    "data_encomenda": "2026-11-29",
    "retirada_ou_entrega": "entrega"
  }
}
```

---

#### `GET / POST /api/chatbot/cliente`
Verifica se o cliente já está cadastrado ou realiza o cadastro/atualização.
* **Deduplicação Inteligente**: Compara pelos **últimos 8 dígitos** do telefone, dispensando inconsistências de DDI (`55`), DDD ou 9º dígito.
* **Sincronização com Chatvolt CRM**: Dispara em background (`c.executionCtx.waitUntil`) a gravação das variáveis (`cliente_nome`, `cliente_telefone`, `cliente_endereco`) e transfere a conversa para a etapa **"Cliente Cadastrado"** (`cmt1oux6g0338bzi7vknnfv00`).

##### 💻 cURL (Consulta por Telefone):
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/cliente?telefone=11999998888&conversationId=cmu61dv8s0dsvx7pg44766bky"
```

##### Resposta (Cliente Encontrado):
```json
{
  "sucesso": true,
  "existe": true,
  "mensagem": "Cliente já cadastrado (1 registro(s) encontrado(s)).",
  "total_encontrados": 1,
  "cliente": {
    "id": 17120,
    "nome": "Alielson Fereira Pequeno",
    "telefone": "11999998888",
    "endereco": "Rua de Testes, 100 - Centro - Criciúma/SC",
    "tipo_match": "telefone"
  },
  "etapa_crm": "cmt1oux6g0338bzi7vknnfv00"
}
```

##### 💻 cURL (Cadastro / Upsert):
```bash
curl -X POST "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/cliente" \
  -H "Content-Type: application/json" \
  -d '{
    "action": "cadastrar_cliente",
    "nome": "Padaria Modelo Ltda",
    "telefone": "48999887766",
    "endereco": "Rua Marechal Deodoro, 100 - Centro - Criciúma/SC",
    "conversationId": "cmu61ycl20e5mx7pg7ey83o02"
  }'
```

---

### 4.4. Gestão de Clientes (Painel Administrativo)

#### `GET /api/admin/clientes`
Retorna a listagem paginada de clientes com contagem acumulada de pedidos.

##### 💻 cURL:
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/clientes?termo=posto&limite=20" \
  -H "Authorization: Bearer {TOKEN_JWT}"
```

##### Resposta (200 OK):
```json
{
  "sucesso": true,
  "total": 1,
  "clientes": [
    {
      "id": 8888,
      "nome": "AUTO POSTO OENNING",
      "telefone": "4898682253",
      "telefone_clean": "4898682253",
      "telefone_sufixo8": "98682253",
      "endereco": "Rua Coronel Marcos Rovaris, 450 - Centro - Criciúma/SC",
      "total_pedidos": 4
    }
  ]
}
```

#### `GET /api/admin/clientes/:id`
Retorna os dados cadastrais do cliente e todo o seu histórico de pedidos finalizados.

##### 💻 cURL:
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/clientes/8888" \
  -H "Authorization: Bearer {TOKEN_JWT}"
```

---

### 4.5. Gestão de Pedidos (Kanban)

#### `GET /api/admin/pedidos`
Filtra pedidos por status, data, loja ou termo.

##### 💻 cURL:
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/pedidos?status=Em%20Produção" \
  -H "Authorization: Bearer {TOKEN_JWT}"
```

#### `PATCH /api/admin/pedidos/:id/status`
Avança o card do pedido no Kanban. Se `notificar_cliente: true`, envia mensagem via WhatsApp através da API do Chatvolt.

##### 💻 cURL:
```bash
curl -X PATCH "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/pedidos/PED-20260918-4912/status" \
  -H "Authorization: Bearer {TOKEN_JWT}" \
  -H "Content-Type: application/json" \
  -d '{
    "status": "Pronto para Retirada",
    "notificar_cliente": true
  }'
```

---

### 4.6. Gestão de Produtos & Preços

#### `GET /api/admin/produtos`
Lista os produtos do catálogo (858 itens reais).

##### 💻 cURL:
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/produtos?termo=torta&canal=Cliente" \
  -H "Authorization: Bearer {TOKEN_JWT}"
```

#### `PATCH /api/admin/produtos/:id` (Apenas `admin`)
Atualiza inline o preço ou disponibilidade de um item. Usuários com perfil `cozinha` ou `operador` recebem `403 Forbidden`.

##### 💻 cURL:
```bash
curl -X PATCH "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/produtos/1" \
  -H "Authorization: Bearer {TOKEN_ADMIN_JWT}" \
  -H "Content-Type: application/json" \
  -d '{
    "preco": "R$ 1,95",
    "preco_numerico": 1.95,
    "ativo": 1
  }'
```

---

### 4.7. Monitor de Carrinhos

#### `GET /api/admin/carrinhos`
Lista todos os carrinhos ativos nas últimas 24h, permitindo identificar clientes que abandonaram compras e iniciar recuperação ativa via WhatsApp.

##### 💻 cURL:
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/carrinhos" \
  -H "Authorization: Bearer {TOKEN_JWT}"
```

---

### 4.8. Central de Catálogos (PDF) & Mídia

#### `GET /api/admin/catalogos`
Retorna a lista dos 11 catálogos canônicos com URLs públicas para download.

##### 💻 cURL:
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/catalogos" \
  -H "Authorization: Bearer {TOKEN_JWT}"
```

#### `PUT /api/admin/catalogos/:chave/upload` (Apenas `admin`)
Recebe o arquivo binário em PDF e faz o upload direto para o bucket **Cloudflare R2** sob a chave canônica.

##### 💻 cURL:
```bash
curl -X PUT "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/catalogos/tortas_cliente/upload" \
  -H "Authorization: Bearer {TOKEN_ADMIN_JWT}" \
  -H "Content-Type: application/pdf" \
  --data-binary "@/caminho/para/Novo_Catalogo_Tortas.pdf"
```

---

### 4.9. Horários & Feriados

#### `GET /api/admin/configuracoes`
Consulta as janelas de funcionamento semanais e feriados cadastrados.

##### 💻 cURL:
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/configuracoes" \
  -H "Authorization: Bearer {TOKEN_JWT}"
```

#### `PUT /api/admin/configuracoes` (Apenas `admin`)
Atualiza os horários ou feriados dinamicamente sem necessidade de deploy.

##### 💻 cURL:
```bash
curl -X PUT "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/configuracoes" \
  -H "Authorization: Bearer {TOKEN_ADMIN_JWT}" \
  -H "Content-Type: application/json" \
  -d '{
    "chave": "feriados",
    "valor": ["2026-12-25", "2026-01-01"],
    "descricao": "Dias sem atendimento externo"
  }'
```

---

### 4.10. Dashboard & Métricas

#### `GET /api/admin/dashboard/stats`
Retorna métricas consolidadas em tempo real: pedidos por status no Kanban, total de pedidos e faturamento do dia, contagem de carrinhos abertos/convertidos e status atual da loja.

##### 💻 cURL:
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/dashboard/stats" \
  -H "Authorization: Bearer {TOKEN_JWT}"
```

##### Resposta (200 OK):
```json
{
  "sucesso": true,
  "pedidos_por_status": [
    { "status": "Aguardando Pagamento", "count": 2, "total_valor": 142.80 },
    { "status": "Em Produção", "count": 5, "total_valor": 680.00 },
    { "status": "Pronto para Retirada", "count": 3, "total_valor": 320.50 }
  ],
  "hoje": {
    "pedidos": 10,
    "faturamento": 1143.30
  },
  "carrinhos": [
    { "status": "aberto", "count": 4, "total_parcial": 318.00 },
    { "status": "convertido", "count": 10, "total_parcial": 1143.30 }
  ],
  "status_loja": {
    "aberto_agora": true,
    "mensagem": "Loja aberta no momento."
  }
}
```

---

## 5. Códigos de Status HTTP

| Código | Significado | Exemplo de Aplicação |
| :---: | :--- | :--- |
| **`200 OK`** | Sucesso | Consulta ou atualização concluída com êxito |
| **`201 Created`** | Criado com Sucesso | Novo cliente ou pedido registrado no banco D1 |
| **`400 Bad Request`** | Parâmetro Ausente/Inválido | Falta de nome/telefone ou carrinho vazio ao fechar pedido |
| **`401 Unauthorized`** | Token Inválido ou Ausente | Acesso a rotas protegidas sem o cabeçalho `Bearer` |
| **`403 Forbidden`** | Acesso Negado (RBAC) | Usuário com perfil `cozinha` tentando alterar preços |
| **`404 Not Found`** | Recurso Não Encontrado | ID de cliente ou pedido inexistente |
| **`500 Internal Error`** | Erro Inesperado | Falha no runtime ou indisponibilidade de banco |

---

## 6. Scripts de Teste e Validação

Você pode validar todas as APIs da aplicação executando os scripts de testes inclusos no repositório:

1. **Bateria de Carga e Benchmark (20 rodadas completas)**:
   ```bash
   npm run test:benchmark
   ```
2. **Validação com os 41 Payloads Reais do Chatvolt**:
   ```bash
   npm run test:payloads
   ```
