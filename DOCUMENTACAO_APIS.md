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
| | `ALL` | `/api/chatbot/carrinho` | Pública | Consulta de carrinho da conversa, total parcial e itens ativos |
| | `POST` | `/api/chatbot/carrinho/item` | Pública | Adiciona um item (preço sempre do D1; mesmas validações do lote) |
| | `POST` | `/api/chatbot/carrinho/validar-lote` | Pública | Valida uma lista de itens sem gravar nada |
| | `POST` | `/api/chatbot/carrinho/adicionar-lote` | Pública | Grava a lista inteira de forma atômica e idempotente |
| | `ALL` | `/api/chatbot/carrinho/remover-item` | Pública | Remove item específico do carrinho ou decrementa quantidade |
| | `ALL` | `/api/chatbot/limpar-carrinho` | Pública | Esvazia todos os itens do carrinho em aberto |
| | `ALL` | `/api/chatbot/encomenda` | Pública | Define data, tipo (entrega/retirada), loja, período e horário |
| | `POST` | `/api/chatbot/pedido` | Pública | Fecha o pedido com anti-duplicidade em 5 minutos |
| | `ALL` | `/api/chatbot/cliente` | Pública | Consulta e cadastra cliente com sync no Chatvolt CRM |
| | `ALL` | `/api/chatbot/enviar-catalogo` | Pública | Dispara envio do catálogo PDF no WhatsApp do cliente via Chatvolt |
| **Clientes** | `GET` | `/api/admin/clientes` | Bearer JWT | Listagem paginada com busca fonética e telefone |
| | `GET` | `/api/admin/clientes/:id` | Bearer JWT | Detalhes do cliente e histórico de compras |
| | `POST` | `/api/admin/clientes` | Bearer JWT | Cadastro de cliente com deduplicação por 8 dígitos |
| | `PUT` | `/api/admin/clientes/:id` | Bearer JWT | Atualização de dados cadastrais |
| | `PATCH` | `/api/admin/clientes/:id/revenda` | Admin | Aprova ou revoga o canal Revenda do cliente |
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

#### 🔒 Autorização do canal Revenda
`tipo_pessoa` (PF/PJ) é só dado cadastral. Preço, catálogo e carrinho de **Revenda** exigem cliente com `revenda_aprovada = 1`, marcado pela equipe no painel (`PATCH /api/admin/clientes/:id/revenda`). Um PJ novo começa sem aprovação; um ambulante pode ser PF aprovado.

* **Onde vale**: busca de produtos, envio de catálogo (pelo canal pedido **e** pelo canal do catálogo encontrado: `tortas_revenda` com `canal=Cliente` também é bloqueado), item avulso, `validar-lote`, `adicionar-lote` e fechamento do pedido (conferido de novo, pois a aprovação pode ser revogada depois que os itens entraram). Também nas ações `buscar_produtos` e `enviar_catalogo` da rota raiz.
* **Identificação**: pelo `telefone` da chamada; sem ele, pelo telefone já gravado no carrinho da conversa. A variável `canal` do Chatvolt **não** vale como prova. **O agente deve enviar sempre o `telefone`** nas ferramentas de produtos, catálogo, carrinho e fechamento.
* **Falha fechada**: Revenda sem telefone, sem cliente encontrado ou sem aprovação retorna:

```json
{
  "sucesso": false,
  "codigo": "REVENDA_NAO_AUTORIZADA",
  "campo": "canal",
  "canal_permitido": "Cliente",
  "motivo": "REVENDA_NAO_APROVADA",
  "mensagem": "Este cliente ainda não está autorizado para o canal Revenda. Siga como Cliente ou encaminhe para triagem de Revenda."
}
```
`motivo`: `TELEFONE_AUSENTE`, `CLIENTE_NAO_ENCONTRADO` ou `REVENDA_NAO_APROVADA`. É bloqueio comercial, não erro técnico: o agente segue como Cliente ou encaminha para a triagem de Revenda, sem informar preço de Revenda. Na busca, a resposta vem com `produtos: []`. Canal fora de `Cliente`/`Revenda` retorna `CANAL_INVALIDO`.
* **Cliente aprovado** pode comprar como Cliente ou como Revenda; trocar de canal com itens no carrinho exige limpá-lo antes (`CANAL_DIVERGENTE`).
* **Canal não informado** (ou a variável do Chatvolt sem valor, `"{{canal}}"`): a API decide. Vale o canal já gravado no carrinho da conversa; sem ele, `Revenda` para o telefone de cliente com `revenda_aprovada` e `Cliente` para o resto, inclusive contato sem cadastro. Vale na busca, no catálogo, no item avulso e no lote; `CANAL_OBRIGATORIO` não é mais devolvido. Canal informado pelo agente continua valendo.

#### `GET / POST /api/chatbot/produtos`
Permite buscar produtos por termo, canal (`Cliente` ou `Revenda`; Revenda exige `telefone` de cliente aprovado, veja *Autorização do canal Revenda*), catálogo ou tamanho. Suporta buscas fonéticas sem acentos (ex: `alema` acha `TORTA ALEMÃ`, `limao` acha `TORTA DE LIMÃO`).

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

#### `GET / POST /api/chatbot/carrinho` (Consultar Carrinho)
Recupera o carrinho ativo da conversa no Cloudflare D1. Converte o JSON dos itens em array estruturado, calcula o total parcial, contagem de itens e traz o status de atendimento da loja. Se a conversa ainda não tiver itens, retorna um carrinho vazio com status `"aberto"`.

* **Aliases aceitos**: `/api/chatbot/consultar-carrinho` ou na raiz `/?action=consultar_carrinho`.
* **Identificadores suportados**: `conversationId`, `conversation_id`, `telefone` ou `chave`.

##### 💻 cURL (GET via Query String):
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/carrinho?conversationId=cmu61ok4s0zf0v3qegqg37s9y"
```

##### 💻 cURL (POST via JSON Body):
```bash
curl -X POST "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/carrinho" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "cmu61ok4s0zf0v3qegqg37s9y"
  }'
```

##### Resposta (200 OK):
```json
{
  "sucesso": true,
  "chave": "cmu61ok4s0zf0v3qegqg37s9y",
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
    "status": "aberto",
    "data_encomenda": "2026-11-28",
    "retirada_ou_entrega": "entrega",
    "loja": "Loja Centro"
  },
  "atendimento": {
    "aberto_agora": true,
    "horario_atual": "18/09/2026 09:30",
    "dia_semana": "Sexta-feira",
    "mensagem": "Loja aberta no momento.",
    "proxima_abertura": ""
  }
}
```

---

#### `POST /api/chatbot/carrinho/item`
Adiciona ou incrementa um item no carrinho da conversa. **O preço vem sempre do catálogo D1** (preço enviado pelo bot é ignorado) e valem as mesmas regras do lote: `canal` opcional (sem ele, a API decide pelo telefone), tamanho/variação obrigatórios quando o produto tem mais de uma opção, peso explícito com `unidade: "kg"` para produtos por kg e `PRODUTO_NAO_ENCONTRADO` em vez de item com preço zero (veja os códigos em *Itens em Lote*). `sourceMessageId` é opcional aqui. Também associa o nome e endereço do cliente caso o telefone já exista na base.
* **Aliases aceitos**: `/api/chatbot/adicionar-item`, `/api/chatbot/adicionar-carrinho`.
* **Suporte a Quantidades Decimais**: O campo `quantidade` aceita tanto inteiros quanto decimais (ex: `0.5`, `"0.5"`, `"0,5"`), essencial para itens vendidos por peso (`kg`), como Empadões e Tortas.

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

#### `POST /api/chatbot/carrinho/validar-lote` e `POST /api/chatbot/carrinho/adicionar-lote` (Itens em Lote)
Fluxo recomendado para o Worker: valida a lista inteira e só então grava. A API é a autoridade sobre produto, tamanho, peso, preço, canal e data/horário.
* **`validar-lote`** (alias `validar-itens`): valida tudo e **não grava nada**. Devolve todas as pendências de uma vez. Cada item válido traz a `operacao` que `adicionar-lote` faria no carrinho atual (`adicionado`, `somado` ou `substituido`).
* **`adicionar-lote`** (alias `carrinho/itens`): valida de novo e grava **todos os itens numa transação**. Se qualquer item falhar, nenhum entra. Por padrão o lote **soma** ao carrinho existente (nunca apaga itens).
* **Alterar um item já no carrinho** (`modo_atualizacao`): `"somar"` (padrão) acumula com o item igual; `"substituir"` troca a quantidade/peso (e a `observacao`, se vier) do item igual. Vale para o lote inteiro (no corpo) ou por item (em cada item, tem prioridade). "A torta queria de 1,5 kg" = `{"produto_id": 201, "quantidade": 1.5, "unidade": "kg", "modo_atualizacao": "substituir"}`: use o `produto_id` do item no carrinho para não trocar de produto. Cada item de `itens_adicionados` traz `operacao`: `adicionado` (não estava no carrinho), `somado` ou `substituido`. Valor desconhecido = `MODO_ATUALIZACAO_INVALIDO` (nada gravado). Para trocar de produto, remova o antigo (`remover-item` com `produto_id`) e adicione o novo.
* **Obrigatórios**: `conversationId` e `canal` (`Cliente` ou `Revenda`) nos dois; em `adicionar-lote` também `sourceMessageId` (ou `sourceMessageIds`, lista com os IDs das mensagens humanas do lote, a ordem não importa) e `requestId`.
* **Idempotência**: a mesma `conversationId` + `sourceMessageId` devolve o resultado anterior com `"duplicado": true`, sem gravar de novo. Mensagens diferentes do cliente são operações diferentes.
* **Preço**: sempre do catálogo. `preco`, `preco_numerico` e `subtotal` enviados pelo bot são ignorados.
* **Itens**: `nome` (ou `produto_id`), `tamanho` (só `P`/`M`/`G`; `mini`/`pequeno` = P, `médio` = M, `grande` = G), `variacao` (opção quando não é tamanho, ex.: `"6"` para Caixa com 6 doces), `quantidade`, `unidade` (`unidade` ou `kg`; `g` é convertido), `observacao` (tema, decoração, frase; `descricao_personalizacao` também é aceito e entra na observação).
* **Peso**: produto vendido por kg exige `unidade: "kg"` e a quantidade em kg. "1 bolo de laranja de 2 kg" = `{"nome": "BOLO DE LARANJA", "quantidade": 2, "unidade": "kg"}`. Peso nunca vai em `tamanho` nem só na observação.
* **`produto_id`**: aceito, mas precisa corresponder ao nome, canal e tamanho pedidos (`PRODUTO_DIVERGENTE`).
* **Sem lactose / sem trigo**: a versão com restrição só é escolhida quando o `nome` ou a `variacao` falam nisso. `{"nome": "MINI QUICHE", "variacao": "Frango"}` = `MINI QUICHES (Frango)` (tradicional). Se só existe a versão com restrição, ela vale.
* **Nome do catálogo**: `nome` + `variacao` no formato do cadastro (`"QUICHES"` + `"Frango"` = `QUICHES (Frango)`) ou o nome completo (`"QUICHES (Frango)"`) resolvem direto. Cadastros cujo nome só difere no plural (`QUICHES (Frango)` a unidade x `QUICHE (Frango)` por kg) viram `VARIACAO_OBRIGATORIA` com preço e unidade no rótulo.
* **Nome com descritores**: se o nome inteiro não acha nada, a API tenta uma vez só o núcleo, sem palavras como doce/docinho, tamanho, sabor(es) variados/sortidos, unidade(s)/und, kg e números; mini/pequeno/médio/grande viram o tamanho. `"Doce (Tamanho Mini): Prestigio Branco"` = `PRESTÍGIO BRANCO` P. `Macaron`/`Macarons` = `MACARRONS`.
* **Não encontrado com parecidos**: sem resultado nem pelo núcleo, `PRODUTO_NAO_ENCONTRADO` traz em `opcoes`/`opcoes_detalhe` os produtos com mais palavras em comum com `nome` + `variacao` (mín. 2), e `termos_buscados`. A API **não escolhe** por eles: `"Bolo para corte"` + `"Quatro Leites e Morango"` sugere `TORTA DE QUATRO LEITES COM MORANGO`, e o agente confirma com o cliente e reenvia com o `produto_id`.
* **Diminutivo de salgado = mini do catálogo**: `empadinha` = `MINI EMPADAS`, `pastelzinho` = `MINI PASTÉIS DE FORNO`, `quichinha`/`quichezinho` = `MINI QUICHES`, `pizzinha` = `MINI PIZZA`, `sanduichinho` = `MINI SANDUICHE`; `folheado` = `FOLHADOS`. `"Empadinha de palmito"` = `MINI EMPADAS (Palmito)`.
* **Uma palavra que só acha um produto de nome maior**: `PRODUTO_NAO_ENCONTRADO` com esse produto em `opcoes` ("Não encontramos \"coxinha\" no catálogo. Seria COXINHA DE MORANGO?"), em vez de gravar direto: "coxinha" numa lista de salgados não é a coxinha doce. Sabor entre parênteses e "mini" não contam como diferença (`barquetes` = `BARQUETES (Frango e picles)`, `sanduiche` = `MINI SANDUICHE (Frango)`). Cadastros com o mesmo nome ganham o preço no rótulo.
* **Categoria não é produto**: nome que é só categoria (`salgadinho(s)`, `salgados variados`, `doce(s)`, `docinhos`, `bolo`, `torta`, `bolo para corte`, com ou sem "variados/sortidos/para festa/mini") nunca escolhe cadastro: volta `CATEGORIA_INCOMPLETA` com os tipos reais do banco em `opcoes`, o catálogo em `categoria` (para enviar o PDF) e a `quantidade` preservada. Salgadinho = mini (`MINI QUICHES`, `MINI EMPADAS`, `MINI PASTÉIS DE FORNO`...); doce lista as classes (Doces Simples, Gourmet, Trufas...). Com o tipo em `variacao` a API resolve dentro da categoria: `"salgadinho"` + `"quiche de queijo"` = `MINI QUICHES (Queijo)`; `"doce"` + `"prestigio branco"` = `PRESTÍGIO BRANCO`; tipo que não existe na categoria (`"salgadinho"` + `"coxinha"`, que só existe doce) volta `CATEGORIA_INCOMPLETA` de novo.
* **Variação conferida**: a `variacao` que não serviu para escolher o cadastro precisa existir nele (nome, classe, recheio, massa, cobertura). `"torta quatro leites"` + `"bombom"` = `VARIACAO_INVALIDA` (não vira a TORTA QUATRO LEITES sem o bombom). "Tradicional", tamanho e números não contam. Tema/decoração vai em `observacao`, não em `variacao`.
* **Dados da encomenda** (`data_encomenda`, `retirada_ou_entrega`, `loja`, `periodo_entrega`, `horario_entrega`): validados quando enviados e gravados nos campos do carrinho. O fechamento usa esses valores quando a chamada não os repete. Sem `periodo_entrega`, o período sai do horário (antes das 12:00 = manhã, depois = tarde). Na entrega, o `carrinho` da resposta traz `"horario_aproximado": true` e `aviso_horario` (rota do motoboy; não confirmar horário exato).

##### 💻 cURL:
```bash
curl -X POST "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/carrinho/adicionar-lote" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "cmu61ok4s0zf0v3qegqg37s9y",
    "sourceMessageId": "msg_123",
    "requestId": "req_abc",
    "canal": "Cliente",
    "data_encomenda": "2026-12-15",
    "retirada_ou_entrega": "retirada",
    "loja": "Cocal do Sul",
    "periodo_entrega": "tarde",
    "horario_entrega": "15:00",
    "itens": [
      { "nome": "BEIJINHO", "tamanho": "M", "quantidade": 20 },
      { "nome": "BOLO DE LARANJA", "quantidade": 2, "unidade": "kg" }
    ]
  }'
```

##### Resposta com pendências (nada foi gravado):
```json
{
  "sucesso": false,
  "codigo": "ITENS_PENDENTES",
  "mensagem": "Nenhum item foi adicionado. Resolva as pendências e envie a lista completa novamente.",
  "pendencias": [
    {
      "indice": 0,
      "item": "BEIJINHO",
      "quantidade": 20,
      "campo": "tamanho",
      "codigo": "TAMANHO_OBRIGATORIO",
      "opcoes": ["P", "M", "G"],
      "opcoes_detalhe": [{ "produto_id": 1, "rotulo": "P", "preco_numerico": 1.7 }],
      "mensagem": "Informe o tamanho do BEIJINHO: P, M ou G."
    }
  ],
  "itens_validos": 1,
  "itens_recebidos": 2
}
```

##### Resposta de sucesso (`adicionar-lote`):
```json
{
  "sucesso": true,
  "codigo": "ITENS_ADICIONADOS",
  "mensagem": "2 itens adicionados ao carrinho.",
  "sourceMessageId": "msg_123",
  "requestId": "req_abc",
  "itens_adicionados": [
    { "produto_id": 147, "nome": "BOLO DE LARANJA", "tamanho": "", "quantidade": 2, "unidade": "kg", "preco_numerico": 39, "subtotal": 78, "preco_tipo": "estimado" }
  ],
  "avisos": [],
  "carrinho": { "chave": "cmu61ok4s0zf0v3qegqg37s9y", "canal": "Cliente", "total_parcial": 116, "periodo_entrega": "tarde", "horario_entrega": "15:00" }
}
```

##### Mensagens das pendências
`mensagem` é escrita **para o cliente** (o Worker de pedidos repassa o texto direto na conversa) e cita as `opcoes` exatamente como vêm na lista. Orientação para o agente (o que fazer, o que não fazer) vem em `mensagem_agente`. Em `CATEGORIA_INCOMPLETA`, `opcoes` traz até 10 tipos e `opcoes_todas` a lista completa quando há mais.

##### Códigos de pendência:
| Código | Campo | Quando |
|---|---|---|
| `TAMANHO_OBRIGATORIO` | `tamanho` | Produto com mais de um tamanho no catálogo e `tamanho` vazio. `opcoes` vem do banco (ex.: Ameixa só P, M). |
| `TAMANHO_INVALIDO` | `tamanho` | Tamanho que o produto não tem, ou valor que não é P/M/G (ex.: `"2kg"`). |
| `VARIACAO_OBRIGATORIA` | `variacao` / `produto` | Mesmo nome com opções que não são tamanho (Caixa de Doces 2/4/6/9/12, Rosado doce x copinho) ou nome genérico que casa com vários produtos ("torta decorada", "nozes"). Nunca escolhe o primeiro cadastro. |
| `VARIACAO_INVALIDA` | `variacao` | A opção enviada não existe, ou não existe no cadastro escolhido ("torta quatro leites" + "bombom"). Nada é adicionado sem confirmar com o cliente. |
| `CATEGORIA_INCOMPLETA` | `produto` | Nome é só uma categoria (salgadinho, doce, bolo, torta). `opcoes` = tipos do catálogo, `categoria` = catálogo. Pergunte o tipo e mantenha a quantidade. |
| `MODO_ATUALIZACAO_INVALIDO` | `modo_atualizacao` | Use `somar` ou `substituir`. |
| `PESO_OBRIGATORIO` | `peso` | Produto por kg sem `quantidade` + `unidade: "kg"`. Nunca assume 1 kg. |
| `UNIDADE_INVALIDA` | `unidade` | Unidade desconhecida, ou kg em produto vendido por unidade. |
| `QUANTIDADE_OBRIGATORIA` / `QUANTIDADE_INVALIDA` | `quantidade` | Quantidade ausente (no lote), zero, negativa ou fracionada em produto por unidade. |
| `PRODUTO_NAO_ENCONTRADO` | `produto` | Nome sem correspondência no catálogo do canal (nem pelo núcleo). Pode trazer produtos parecidos em `opcoes`/`opcoes_detalhe` para confirmar com o cliente; nunca cria item com preço zero nem escolhe sozinho. |
| `PRODUTO_DIVERGENTE` | `produto_id` / `canal` / `tamanho` | `produto_id` não corresponde ao nome, canal ou tamanho pedidos. |
| `PRECO_INDISPONIVEL` | `preco` | Produto sem preço que não está marcado como sob consulta. |
| `DATA_*`, `PERIODO_*`, `HORARIO_*`, `PEDIDO_*` | `data_encomenda` / `periodo_entrega` / `horario_entrega` | Mesmas regras do fechamento. |

Produtos **personalizados** e **sob consulta** são válidos e não bloqueiam o lote; voltam em `avisos` com `mensagem_agente`.

Erros gerais (fora de `pendencias`): `CANAL_INVALIDO`, `CANAL_DIVERGENTE` (carrinho já tem itens de outro canal; limpar antes), `ITENS_OBRIGATORIOS`, `LOTE_MUITO_GRANDE` (máx. 50), `MODO_ATUALIZACAO_INVALIDO` (no corpo), e HTTP 400 para `CONVERSATION_ID_OBRIGATORIO`, `SOURCE_MESSAGE_ID_OBRIGATORIO`, `REQUEST_ID_OBRIGATORIO`.

---

#### `GET /api/admin/produtos/conflitos-variacao` (Relatório de Cadastros Conflitantes)
Lista cadastros que deixam o pedido ambíguo, para revisão comercial: mesmo nome com e sem tamanho, variação sem coluna própria, duplicados, tamanho escrito no nome sem `grupo_variacao` e tamanhos diferentes entre Cliente e Revenda. Requer Bearer JWT. Não altera nada.

---

#### `POST / DELETE / ALL /api/chatbot/carrinho/remover-item` (Remover Item do Carrinho)
Remove um item específico do carrinho ou decrementa a quantidade existente.
* **Por `produto_id`** (recomendado): remove exatamente o item com esse `produto_id`, sem depender do nome.
* **Busca Inteligente**: sem `produto_id`, localiza o produto no carrinho pelo `nome` ignorando maiúsculas/minúsculas e acentos (ex: `brigadeiro` encontra `BRIGADEIRO`); `tamanho` desempata.
* **Remoção Total vs Parcial**: Se `quantidade` for informada e for menor que a quantidade no carrinho, apenas decrementa e recalcula o subtotal. Se não for informada ou for maior/igual à quantidade existente, o item é completamente removido.
* **Aliases aceitos**: `DELETE /api/chatbot/carrinho/item`, `/api/chatbot/remover-item`, `/api/chatbot/remover-carrinho-item`, ou na raiz `/?action=remover_item`.

##### 💻 cURL (Remoção Completa do Item):
```bash
curl -X POST "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/carrinho/remover-item" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "cmu61ok4s0zf0v3qegqg37s9y",
    "nome": "BRIGADEIRO",
    "tamanho": "M"
  }'
```

##### 💻 cURL (Decremento Parcial de Quantidade):
```bash
curl -X DELETE "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/carrinho/item" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "cmu61ok4s0zf0v3qegqg37s9y",
    "nome": "BRIGADEIRO",
    "quantidade": 2
  }'
```

##### Resposta (200 OK):
```json
{
  "sucesso": true,
  "mensagem": "Item \"BRIGADEIRO\" removido/atualizado com sucesso!",
  "item_removido": "BRIGADEIRO",
  "carrinho": {
    "chave": "cmu61ok4s0zf0v3qegqg37s9y",
    "itens": [],
    "total_parcial": 0.0,
    "itens_count": 0,
    "data_encomenda": "",
    "retirada_ou_entrega": "",
    "loja": ""
  },
  "atendimento": {
    "aberto_agora": true
  }
}
```

---

#### `POST / DELETE / ALL /api/chatbot/limpar-carrinho` (Limpar / Esvaziar Carrinho)
Esvazia todos os itens do carrinho em aberto para a conversa (`itens: []`, `total_parcial: 0.0`).
* **Preservação Cadastral**: Mantém os dados já preenchidos do cliente (nome, telefone e endereço) para que o cliente não precise se recadastrar caso queira adicionar novos itens em seguida.
* **Aliases aceitos**: `DELETE /api/chatbot/carrinho`, `/api/chatbot/carrinho/limpar`, `/api/chatbot/esvaziar-carrinho`, ou na raiz `/?action=limpar_carrinho`.

##### 💻 cURL (POST via JSON):
```bash
curl -X POST "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/limpar-carrinho" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "cmu61ok4s0zf0v3qegqg37s9y"
  }'
```

##### 💻 cURL (DELETE):
```bash
curl -X DELETE "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/carrinho" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "cmu61ok4s0zf0v3qegqg37s9y"
  }'
```

##### Resposta (200 OK):
```json
{
  "sucesso": true,
  "mensagem": "Carrinho limpo e esvaziado com sucesso!",
  "carrinho": {
    "chave": "cmu61ok4s0zf0v3qegqg37s9y",
    "itens": [],
    "total_parcial": 0.0,
    "itens_count": 0,
    "status": "aberto"
  },
  "atendimento": {
    "aberto_agora": true
  }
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
* **Revenda**: carrinho de Revenda só fecha se o cliente (pelo `telefone` da chamada ou do carrinho) ainda tiver `revenda_aprovada`; senão `REVENDA_NAO_AUTORIZADA` e o carrinho precisa ser limpo e montado como Cliente.
* **Horário de entrega aproximado**: na **entrega por motoboy**, `horario_entrega` (HH:mm) é a preferência do cliente para a rota, não garantia; a validação de data/expediente continua igual. A resposta traz `"horario_aproximado": true` e `mensagem_agente` orienta a não confirmar horário exato. Na **retirada**, é o horário combinado na loja. No painel (Kanban e cupom) o horário de entrega aparece como aproximado. O resumo do carrinho (consulta, item e lote) traz o mesmo `horario_aproximado` + `aviso_horario`.
* **Período pelo horário**: `periodo_entrega` é opcional quando há `horario_entrega`: antes das 12:00 = manhã, a partir das 12:00 = tarde (também em `/encomenda`, item e lote).
* **`retirada_ou_entrega`**: gravado sempre como `Entrega` ou `Retirada` (aceita minúsculo na chamada), em pedidos e carrinhos.
* **Cadastro no fechamento**: o pedido só é criado para cliente cadastrado, achado pelo `telefone` (da chamada ou do carrinho). Cliente antigo só com nome e telefone conta como cadastrado. Na **entrega**, também precisa de endereço (da chamada, do carrinho ou do cadastro); cliente cadastrado sem endereço recebe `ENDERECO_NECESSARIO` (abaixo), nunca volta ao cadastro. Não existe mais pedido em nome de "Cliente WhatsApp". A conferência é a **última**, depois de Revenda, itens e horário, para o cadastro só ser pedido quando o resto já está certo. Faltando cadastro:
  * nenhum pedido é criado;
  * o carrinho fica com `status: "aguardando_cadastro"`, guardando também data, horário, entrega e loja enviados nesta chamada;
  * a resposta é `CADASTRO_NECESSARIO`, com `campo` = `cadastro`.
  * **Passagem para a Recepção feita pela API** (conversa do Chatvolt, com `CHATVOLT_ETAPA_CADASTRO` configurada): a API move a conversa para a etapa "Cadastro para finalizar pedido" sem mensagem inicial, desliga a IA DEPOIS de mover (a etapa liga a IA ao receber a conversa; desligada, a resposta que o agente de Vendas escreve ao receber o resultado da ferramenta não sai), envia ao cliente a mensagem fixa pedindo todos os dados do cadastro (nome, CPF/CNPJ, data de nascimento, e-mail, CEP e número) e religa a IA 15 s depois. A resposta traz `cadastro_solicitado: true` e o agente não deve escrever nem transferir. Só na primeira vez: carrinho que já estava `aguardando_cadastro` não recebe a mensagem de novo. Se o envio falhar, `cadastro_solicitado: false`, a IA é religada e o agente segue com a ferramenta de transferência.
* **Entrega de cliente cadastrado sem endereço**: `ENDERECO_NECESSARIO` (`campo` = `endereco`). Nenhum pedido criado, carrinho continua `aberto`, cadastro não muda: o agente pergunta o endereço e chama o fechamento de novo com `endereco` (ou grava em `/api/chatbot/encomenda`). O endereço vai no pedido.
* **Fechamento automático**: quando o cadastro é salvo por `/api/chatbot/cliente` com a mesma `conversationId` e o carrinho está `aguardando_cadastro`, o próprio cadastro fecha o pedido (veja lá o campo `fechamento`). Alterar o carrinho antes disso (item, lote) o devolve para `aberto`: o cliente confirma de novo com o Vendas.
* **CRM**: com pedido criado numa conversa do Chatvolt, a API move a conversa para a etapa configurada em `CHATVOLT_ETAPA_VENDA_FECHADA` ("Cliente fechou a venda", `cmt1ouypf0eu5rm9k7do29zme`, IA desligada). O fechamento manual pelo painel usa a mesma etapa.
* **Confirmação ao cliente**: numa conversa do Chatvolt, a própria API envia ao cliente a confirmação do pedido (número, itens, total, data, retirada/entrega e horário; total estimado, revisão da equipe e horário aproximado quando for o caso) e **só depois** move a conversa para "Cliente fechou a venda" (mover antes cortava a resposta do agente). A resposta traz `confirmacao_enviada`: `true` = o agente não deve repetir resumo nem confirmação (`mensagem_agente` avisa); `false` (envio falhou) = a conversa não é movida e o agente confirma ao cliente com os dados do pedido. Sem a variável configurada, não move.

##### Resposta (cadastro necessário, nenhum pedido criado):
```json
{
  "sucesso": false,
  "codigo": "CADASTRO_NECESSARIO",
  "campo": "cadastro",
  "carrinho_preservado": true,
  "mensagem": "Cliente sem cadastro. O pedido NÃO foi criado e o carrinho está guardado: encaminhe para o cadastro. Ao concluir o cadastro, o pedido é fechado automaticamente."
}
```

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
* **Variáveis no Chatvolt**: com `conversationId` (`cmu...`) e cliente encontrado ou salvo, grava na conversa `cliente_nome`, `cliente_telefone`, `cliente_endereco` e `canal`: conversa sem canal recebe `Revenda` (cliente com `revenda_aprovada`) ou `Cliente` (o resto, PF ou PJ); canal já escolhido por cliente aprovado é mantido; `canal=Revenda` de cliente não aprovado é corrigido para `Cliente`.
* **Última conversa**: a `conversationId` (formato Chatvolt) fica guardada no cadastro (`ultima_conversa_id`) para a aprovação/revogação de Revenda atualizar o canal dela.
* **Resposta da consulta**: com cliente encontrado, traz também `revenda_aprovada` (true/false) e `canal_padrao` (`Revenda` ou `Cliente`).
* **`tipo_pessoa`**: só muda quando é informado (ou vem CNPJ). Atualização sem tipo mantém o do cadastro.
* **Deduplicação Inteligente**: Compara pelos **últimos 8 dígitos** do telefone, dispensando inconsistências de DDI (`55`), DDD ou 9º dígito.
* **Sincronização com Chatvolt**: dispara em background (`c.executionCtx.waitUntil`) a gravação das variáveis (`cliente_nome`, `cliente_telefone`, `cliente_endereco`). Não move a conversa de etapa; a resposta só traz `etapa_crm` quando o fechamento automático moveu a conversa.
* **Fechamento automático após o cadastro**: se o carrinho da `conversationId` está `aguardando_cadastro` (o fechamento devolveu `CADASTRO_NECESSARIO`), o cadastro salvo fecha o pedido na hora e a resposta traz `fechamento`:
  * `{ "pedido_fechado": true, "pedido": {...}, ... }`: mesma resposta de `/api/chatbot/pedido`; a conversa vai para "Cliente fechou a venda" e `etapa_crm` passa a ser essa etapa.
  * `{ "pedido_fechado": false, "atendimento_humano": true, "codigo": "...", "mensagem": "..." }`: o cadastro foi salvo, mas o pedido não fechou (ex.: o horário deixou de valer). Encaminhar para atendimento humano.
  * Sem carrinho esperando, `fechamento` não vem.
* **Dado errado no cadastro (HTTP 200, para o agente ler o motivo)**: nada é salvo e a resposta é `{ "sucesso": false, "codigo": "DADOS_INVALIDOS", "campos": ["cpf"], "erros": ["CPF inválido..."], "mensagem": "..." }`. `campos` lista os dados a corrigir (`nome`, `telefone`, `tipo_pessoa`, `cpf`, `cnpj`, `email`, `data_nascimento`, `numero`, `conversationId`). O agente pede ao cliente só a correção desses dados e chama o cadastro de novo; o carrinho continua `aguardando_cadastro`.
* **Cliente já cadastrado falando de outro número**: o CPF/CNPJ informado é de um cliente e o telefone da conversa ainda não é de ninguém. O número novo é vinculado a esse cliente como telefone extra; nome, telefone principal e demais dados ficam como estão. A resposta traz `telefone_vinculado: true` e o `cliente` existente, e o fechamento automático usa esse cadastro. Nas próximas conversas, o número novo já é reconhecido.
* **CPF/CNPJ de outro cliente (HTTP 200)**: o telefone da conversa já é de um cliente e o documento informado é de outro. Resposta `{ "sucesso": false, "codigo": "CONFLITO_CLIENTE", "atendimento_humano": true, ... }`, sem o nome do outro cliente: encaminhar para atendimento humano.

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
  }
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

#### `GET / POST /api/chatbot/enviar-catalogo` (Envio de Catálogo PDF via WhatsApp)
Dispara o envio oficial do catálogo solicitado em arquivo binário PDF diretamente na conversa do WhatsApp através da API do Chatvolt.
* **Banco de Dados D1 Integrado**: O sistema consulta a tabela `catalogos_pdf` no Cloudflare D1, que armazena os metadados oficiais e links diretos do Google Drive para download e visualização.
* **Resolução Inteligente de Termos**: O robô ou operador pode passar o nome do arquivo (`Catalogo_Tortas_Cliente.pdf`), chave canônica (`tortas_cliente`), termo simples (`torta`, `bolo`, `doce`, `cesta`, `salgado`, `presente`) juntamente com o canal (`Cliente` ou `Revenda`), e o sistema localiza automaticamente o PDF correspondente no banco. Catálogo de Revenda só é enviado para cliente aprovado (`telefone` obrigatório), veja *Autorização do canal Revenda*.
* **Entrega Dual no WhatsApp**: Envia o anexo binário PDF via `link_download` e insere na mensagem o link oficial de visualização no Google Drive (`link_visualizacao`) para quem preferir abrir no navegador sem baixar.
* **Aliases aceitos**: compatibilidade na rota raiz `/?action=enviar_catalogo` ou `/?action=mandar_catalogo`.

##### 📋 Catálogos Cadastrados no Banco de Dados (Google Drive):
| Nome do Arquivo | Chave | Canal | Tamanho | Google Drive ID | Link de Download / Envio | Link de Visualização |
| :--- | :--- | :---: | :---: | :--- | :--- | :--- |
| `Catalogo_Bolos_Cliente.pdf` | `bolos_cliente` | Cliente | 20.17 MB | `1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi` | [Download](https://drive.google.com/uc?export=download&id=1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi) | [Visualizar](https://drive.google.com/file/d/1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi/view?usp=drivesdk) |
| `Catalogo_Bolos_Revenda.pdf` | `bolos_revenda` | Revenda | 20.46 MB | `1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu` | [Download](https://drive.google.com/uc?export=download&id=1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu) | [Visualizar](https://drive.google.com/file/d/1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu/view?usp=drivesdk) |
| `Catalogo_Cestas_Cliente_compressed.pdf` | `cestas_cliente` | Cliente | 2.29 MB | `1K75mmUtaOTzXiPtgl5Poo2x7ZiRZLcib` | [Download](https://drive.google.com/uc?export=download&id=1K75mmUtaOTzXiPtgl5Poo2x7ZiRZLcib) | [Visualizar](https://drive.google.com/file/d/1K75mmUtaOTzXiPtgl5Poo2x7ZiRZLcib/view?usp=drivesdk) |
| `Catalogo_Cestas_Revenda_compressed.pdf` | `cestas_revenda` | Revenda | 2.30 MB | `1fhjk8d1pgIR2JcU9gnVHm4Ll4HC19flp` | [Download](https://drive.google.com/uc?export=download&id=1fhjk8d1pgIR2JcU9gnVHm4Ll4HC19flp) | [Visualizar](https://drive.google.com/file/d/1fhjk8d1pgIR2JcU9gnVHm4Ll4HC19flp/view?usp=drivesdk) |
| `Catalogo_Doces_Cliente_compressed.pdf` | `doces_cliente` | Cliente | 1.56 MB | `1pRanRe70yblr7u2ATlW304tnru8GOeoV` | [Download](https://drive.google.com/uc?export=download&id=1pRanRe70yblr7u2ATlW304tnru8GOeoV) | [Visualizar](https://drive.google.com/file/d/1pRanRe70yblr7u2ATlW304tnru8GOeoV/view?usp=drivesdk) |
| `Catalogo_Doces_Revenda_compressed.pdf` | `doces_revenda` | Revenda | 1.65 MB | `1gSgSRtgoGVNxNMaFUhquZsAeH67H2Xa8` | [Download](https://drive.google.com/uc?export=download&id=1gSgSRtgoGVNxNMaFUhquZsAeH67H2Xa8) | [Visualizar](https://drive.google.com/file/d/1gSgSRtgoGVNxNMaFUhquZsAeH67H2Xa8/view?usp=drivesdk) |
| `Catalogo_LinhaPresente_Cliente.pdf` | `linha_presente_cliente` | Cliente | 2.16 MB | `1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg` | [Download](https://drive.google.com/uc?export=download&id=1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg) | [Visualizar](https://drive.google.com/file/d/1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg/view?usp=drivesdk) |
| `Catalogo_Salgados_Cliente.pdf` | `salgados_cliente` | Cliente | 1.36 MB | `1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR` | [Download](https://drive.google.com/uc?export=download&id=1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR) | [Visualizar](https://drive.google.com/file/d/1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR/view?usp=drivesdk) |
| `Catalogo_Salgados_Revenda_compressed.pdf` | `salgados_revenda` | Revenda | 1.40 MB | `1Gz6MoqBlfTWGYiEfiLc43yQlVDAfMuN_` | [Download](https://drive.google.com/uc?export=download&id=1Gz6MoqBlfTWGYiEfiLc43yQlVDAfMuN_) | [Visualizar](https://drive.google.com/file/d/1Gz6MoqBlfTWGYiEfiLc43yQlVDAfMuN_/view?usp=drivesdk) |
| `Catalogo_Tortas_Cliente.pdf` | `tortas_cliente` | Cliente | 20.23 MB | `1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2` | [Download](https://drive.google.com/uc?export=download&id=1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2) | [Visualizar](https://drive.google.com/file/d/1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2/view?usp=drivesdk) |
| `Catalogo_Tortas_Revenda.pdf` | `tortas_revenda` | Revenda | 20.23 MB | `1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy` | [Download](https://drive.google.com/uc?export=download&id=1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy) | [Visualizar](https://drive.google.com/file/d/1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy/view?usp=drivesdk) |
| `Catalogo_Natal.pdf` | `natal_cliente` | Cliente | 5.37 MB | `1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl` | [Download](https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl) | [Visualizar](https://drive.google.com/file/d/1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl/view?usp=sharing) |
| `Catalogo_Natal.pdf` | `natal_revenda` | Revenda | 5.37 MB | `1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl` | [Download](https://drive.google.com/uc?export=download&id=1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl) | [Visualizar](https://drive.google.com/file/d/1X5RN7ahAE1t_6i0I_qyPBDDsLL-kw_jl/view?usp=sharing) |

##### 💻 cURL (POST via JSON):
```bash
curl -X POST "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/enviar-catalogo" \
  -H "Content-Type: application/json" \
  -d '{
    "conversationId": "cmu61ok4s0zf0v3qegqg37s9y",
    "catalogo": "tortas",
    "canal": "Cliente",
    "mensagem": "Aqui está o Catálogo de Tortas da Casa do Doce em PDF! 🍰📄"
  }'
```

##### 💻 cURL (GET via Query String):
```bash
curl -X GET "https://casadodoce-sistema.anderson-9d7.workers.dev/api/chatbot/enviar-catalogo?conversationId=cmu61ok4s0zf0v3qegqg37s9y&catalogo=doces_cliente"
```

##### Resposta (200 OK):
```json
{
  "sucesso": true,
  "mensagem": "Catálogo em PDF enviado com sucesso no WhatsApp!",
  "catalogo": {
    "chave": "tortas_cliente",
    "titulo": "Catálogo de Tortas",
    "canal": "Cliente",
    "nome_arquivo": "Catalogo_Tortas_Cliente.pdf",
    "google_drive_id": "1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2",
    "link_download": "https://drive.google.com/uc?export=download&id=1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2",
    "link_visualizacao": "https://drive.google.com/file/d/1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2/view?usp=drivesdk",
    "tamanho_bytes": 21216371,
    "tamanho": "20.23 MB"
  },
  "chatvolt_detalhes": {
    "success": true,
    "message": { "id": "msg_chatvolt_123" }
  },
  "atendimento": {
    "aberto_agora": true
  }
}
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

#### `PATCH /api/admin/clientes/:id/revenda` (Apenas `admin`)
Aprova ou revoga o canal Revenda do cliente, independente de PF/PJ. Grava `revenda_aprovada`, `revenda_aprovada_em`, `revenda_aprovada_por` (usuário) e `revenda_observacao` (na revogação, data e responsável passam a ser os da revogação) e registra `APROVAR_REVENDA`/`REVOGAR_REVENDA` em `logs_auditoria`. No painel: botão de loja na lista de clientes.
* **Conversa no Chatvolt**: grava na hora `canal` = `Revenda` (aprovação) ou `Cliente` (revogação) na última conversa do cliente (`ultima_conversa_id`, guardada quando a Recepção consulta/cadastra o cliente com `conversationId`). Ex.: a conversa da triagem, que estava como Cliente, passa a Revenda sem esperar uma conversa nova. A resposta traz `conversa_chatvolt: { conversationId, canal }`, ou `null` se o cliente ainda não tem conversa registrada.

##### 💻 cURL:
```bash
curl -X PATCH "https://casadodoce-sistema.anderson-9d7.workers.dev/api/admin/clientes/8888/revenda" \
  -H "Authorization: Bearer {TOKEN_JWT}" \
  -H "Content-Type: application/json" \
  -d '{ "revenda_aprovada": true, "observacao": "Aprovado pela equipe comercial" }'
```

##### Resposta (200 OK):
```json
{
  "sucesso": true,
  "revenda_aprovada": true,
  "mensagem": "Cliente aprovado para o canal Revenda.",
  "cliente": { "id": 8888, "nome": "AUTO POSTO OENNING", "tipo_pessoa": "PJ", "revenda_aprovada": 1, "revenda_aprovada_em": "2026-10-20 10:15:00", "revenda_observacao": "Aprovado pela equipe comercial" }
}
```
Para revogar: `{ "revenda_aprovada": false, "observacao": "Revenda suspensa" }`. Valor diferente de true/false retorna 400.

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

Regras atuais usadas no fechamento de pedidos:

- Atendimento humano no chat: segunda a sexta das 07:00 às 18:00; sábado das 08:00 às 12:00; domingo fechado.
- Pedidos para o mesmo dia, tanto entrega quanto retirada: somente até 11:00. Depois disso, retorna `PEDIDO_MESMO_DIA_FORA_LIMITE`.
- Entregas: segunda a sábado das 09:00 às 18:00 (18:00 incluso); entrega no domingo retorna `ENTREGA_DOMINGO` com `atendimento_humano: true` (a equipe combina).
- Retiradas: segunda a sexta das 07:00 às 20:30; sábado e domingo das 08:00 às 20:30.
- Feriados: não disponíveis para pedidos, entregas ou retiradas.
- Pedido para o dia seguinte: limite permanece às 18:00 do dia anterior.

O horário de retirada até 20:30 não significa que o atendimento humano no chat permaneça aberto até esse horário.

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
| **`400 Bad Request`** | Parâmetro Ausente/Inválido | Carrinho vazio ao fechar pedido. O cadastro do chatbot (`/api/chatbot/cliente`) não usa 400: dado errado volta 200 com `DADOS_INVALIDOS` |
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
