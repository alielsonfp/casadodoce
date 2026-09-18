import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { AuthJWTPayload, Env, OrderStatus, Pedido } from './types.js';
import {
  authMiddleware,
  generateSalt,
  hashPassword,
  rbacMiddleware,
  signJWT
} from './auth.js';
import {
  atualizarCatalogoDB,
  atualizarProduto,
  atualizarStatusPedido,
  atualizarUltimoLogin,
  atualizarUsuario,
  buscarPedidoPorId,
  buscarProdutoPorId,
  buscarProdutos,
  buscarUsuarioPorEmail,
  buscarUsuarioPorId,
  criarPedido,
  criarUsuario,
  listarCarrinhos,
  listarCatalogosDB,
  listarConfiguracoes,
  listarPedidos,
  listarUsuarios,
  obterCarrinho,
  obterConfiguracao,
  registrarLogAuditoria,
  removerCarrinho,
  salvarCarrinho,
  salvarConfiguracao
} from './db.js';
import {
  calcularStatusAtendimento,
  formatarMoeda,
  gerarIdPedido,
  normalizeText,
  obterDataSaoPaulo,
  obterRecomendacaoSazonal,
  parsePreco
} from './business.js';
import { CATALOGOS_CANONICOS } from './catalogos.js';
import { dispararEnvioChatvolt, salvarVariavelChatvolt } from './chatvolt.js';

// Inicialização do Hono com contexto tipado
const app = new Hono<{
  Bindings: Env;
  Variables: { user: AuthJWTPayload };
}>();

// =========================================================================
// 1. CORS UNIVERSAL
// =========================================================================
app.use('*', cors({
  origin: '*',
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'Authorization'],
  exposeHeaders: ['Content-Length', 'X-Total-Count'],
  maxAge: 86400,
  credentials: false
}));

// =========================================================================
// 2. HEALTHCHECK & STATUS ONLINE
// =========================================================================
app.get('/health', (c) => {
  return c.json({
    sucesso: true,
    status: 'online',
    servico: 'Casa do Doce - Cloudflare Worker API',
    data_hora: obterDataSaoPaulo().toISOString(),
    atendimento: calcularStatusAtendimento()
  });
});

// =========================================================================
// 3. AUTENTICAÇÃO E PERFIL
// =========================================================================
app.post('/api/auth/login', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const email = (body.email || '').toLowerCase().trim();
  const senha = body.senha || '';

  if (!email || !senha) {
    return c.json({ sucesso: false, erro: 'E-mail e senha são obrigatórios.' }, 400);
  }

  const usuario = await buscarUsuarioPorEmail(c.env.DB, email);
  if (!usuario) {
    return c.json({ sucesso: false, erro: 'Credenciais inválidas. Verifique seu e-mail e senha.' }, 401);
  }

  // Verificar hash da senha com o salt armazenado
  const hashCalculado = await hashPassword(senha, usuario.salt || '');
  if (hashCalculado !== usuario.senha_hash) {
    return c.json({ sucesso: false, erro: 'Credenciais inválidas. Verifique seu e-mail e senha.' }, 401);
  }

  // Atualizar data de último login
  await atualizarUltimoLogin(c.env.DB, usuario.id);

  // Emitir JWT assinado
  const jwtSecret = c.env.JWT_SECRET || 'casa_do_doce_jwt_secret_token_key_2026_super_forte';
  const token = await signJWT({
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    perfil: usuario.perfil
  }, jwtSecret);

  // Registrar auditoria
  await registrarLogAuditoria(c.env.DB, usuario.id, 'LOGIN', 'usuarios', usuario.id, 'Login efetuado com sucesso');

  return c.json({
    sucesso: true,
    token,
    usuario: {
      id: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil
    }
  });
});

app.get('/api/auth/me', authMiddleware, async (c) => {
  const userPayload = c.get('user');
  const usuario = await buscarUsuarioPorId(c.env.DB, userPayload.id);
  if (!usuario) {
    return c.json({ sucesso: false, erro: 'Usuário não encontrado.' }, 404);
  }
  return c.json({ sucesso: true, usuario });
});

app.post('/api/auth/alterar-senha', authMiddleware, async (c) => {
  const userPayload = c.get('user');
  const body = await c.req.json().catch(() => ({}));
  const senhaAtual = body.senha_atual || '';
  const novaSenha = body.nova_senha || '';

  if (!senhaAtual || !novaSenha) {
    return c.json({ sucesso: false, erro: 'Informe a senha atual e a nova senha.' }, 400);
  }

  const usuario = await buscarUsuarioPorEmail(c.env.DB, userPayload.email);
  if (!usuario) {
    return c.json({ sucesso: false, erro: 'Usuário não encontrado.' }, 404);
  }

  const hashAtual = await hashPassword(senhaAtual, usuario.salt || '');
  if (hashAtual !== usuario.senha_hash) {
    return c.json({ sucesso: false, erro: 'A senha atual informada está incorreta.' }, 400);
  }

  const novoSalt = generateSalt();
  const novoHash = await hashPassword(novaSenha, novoSalt);

  await atualizarUsuario(c.env.DB, usuario.id, { senha_hash: novoHash, salt: novoSalt });
  await registrarLogAuditoria(c.env.DB, usuario.id, 'ALTERAR_SENHA', 'usuarios', usuario.id, 'Senha alterada pelo próprio usuário');

  return c.json({ sucesso: true, mensagem: 'Senha alterada com sucesso!' });
});

// =========================================================================
// 4. GESTÃO DE PEDIDOS (KANBAN & LISTA)
// =========================================================================
app.get('/api/admin/pedidos', authMiddleware, async (c) => {
  const status = c.req.query('status') || '';
  const data = c.req.query('data') || '';
  const loja = c.req.query('loja') || '';
  const tipo = c.req.query('tipo') || '';
  const termo = c.req.query('termo') || '';

  const pedidos = await listarPedidos(c.env.DB, { status, data, loja, tipo, termo });

  return c.json({
    sucesso: true,
    total: pedidos.length,
    pedidos
  });
});

app.get('/api/admin/pedidos/:id', authMiddleware, async (c) => {
  const id = c.req.param('id') || '';
  if (!id) {
    return c.json({ sucesso: false, erro: 'ID do pedido é obrigatório.' }, 400);
  }
  const pedido = await buscarPedidoPorId(c.env.DB, id);
  if (!pedido) {
    return c.json({ sucesso: false, erro: 'Pedido não encontrado.' }, 404);
  }
  return c.json({ sucesso: true, pedido });
});

app.patch('/api/admin/pedidos/:id/status', authMiddleware, async (c) => {
  const id = c.req.param('id') || '';
  if (!id) {
    return c.json({ sucesso: false, erro: 'ID do pedido é obrigatório.' }, 400);
  }
  const body = await c.req.json().catch(() => ({}));
  const novoStatus = body.status as OrderStatus;
  const notificarCliente = !!body.notificar_cliente;

  const statusValidos: OrderStatus[] = [
    'Aguardando Pagamento',
    'Em Produção',
    'Pronto',
    'Pronto para Retirada',
    'Saiu para Entrega',
    'Entregue',
    'Cancelado'
  ];

  if (!novoStatus || !statusValidos.includes(novoStatus)) {
    return c.json({ sucesso: false, erro: `Status inválido. Permitidos: ${statusValidos.join(', ')}` }, 400);
  }

  const pedido = await buscarPedidoPorId(c.env.DB, id);
  if (!pedido) {
    return c.json({ sucesso: false, erro: 'Pedido não encontrado.' }, 404);
  }

  await atualizarStatusPedido(c.env.DB, id, novoStatus);
  const user = c.get('user');
  await registrarLogAuditoria(
    c.env.DB,
    user.id,
    'ATUALIZAR_STATUS_PEDIDO',
    'pedidos',
    id,
    `Status alterado de "${pedido.status}" para "${novoStatus}"`
  );

  // Notificar cliente via Chatvolt se solicitado e se houver conversation_id
  let notificacaoStatus = 'nao_solicitada';
  if (notificarCliente && pedido.conversation_id && c.env.CHATVOLT_API_KEY) {
    try {
      const msgTexto = `Olá, ${pedido.cliente}! Atualização do seu pedido *${pedido.id_pedido}*: o status foi alterado para *${novoStatus}*! 🎉 Em caso de dúvidas, estamos à disposição.`;
      await fetch(`https://api.chatvolt.ai/conversation/message/conversationId/${encodeURIComponent(pedido.conversation_id)}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${c.env.CHATVOLT_API_KEY}`
        },
        body: JSON.stringify({ message: msgTexto })
      });
      notificacaoStatus = 'enviada';
    } catch {
      notificacaoStatus = 'falha_envio';
    }
  }

  return c.json({
    sucesso: true,
    mensagem: `Status do pedido ${id} atualizado para "${novoStatus}".`,
    novo_status: novoStatus,
    notificacao_cliente: notificacaoStatus
  });
});

app.post('/api/admin/pedidos', authMiddleware, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const user = c.get('user');

  if (!body.cliente || !body.telefone || !body.itens_lista || !body.total_final) {
    return c.json({ sucesso: false, erro: 'Campos obrigatórios: cliente, telefone, itens_lista, total_final' }, 400);
  }

  const idPedido = body.id_pedido || gerarIdPedido();
  const novoPedido: Pedido = {
    id_pedido: idPedido,
    conversation_id: body.conversation_id || '',
    telefone: body.telefone,
    cliente: body.cliente,
    endereco: body.endereco || '',
    itens_lista: body.itens_lista,
    total_final: parsePreco(body.total_final),
    data_hora: obterDataSaoPaulo().toISOString(),
    status: (body.status as OrderStatus) || 'Em Produção',
    data_encomenda: body.data_encomenda || null,
    retirada_ou_entrega: body.retirada_ou_entrega || 'Retirada',
    loja: body.loja || 'Loja Centro',
    observacoes: body.observacoes || '',
    criado_por: user.id
  };

  await criarPedido(c.env.DB, novoPedido);
  await registrarLogAuditoria(c.env.DB, user.id, 'CRIAR_PEDIDO_MANUAL', 'pedidos', idPedido, `Criado manualmente por ${user.nome}`);

  return c.json({
    sucesso: true,
    mensagem: 'Pedido cadastrado com sucesso!',
    pedido: novoPedido
  }, 201);
});

// =========================================================================
// 5. MONITOR DE CARRINHOS (CHATBOT & ATENDIMENTO)
// =========================================================================
app.get('/api/admin/carrinhos', authMiddleware, async (c) => {
  const status = c.req.query('status') || 'todos';
  const carrinhos = await listarCarrinhos(c.env.DB, status);
  return c.json({
    sucesso: true,
    total: carrinhos.length,
    carrinhos
  });
});

app.delete('/api/admin/carrinhos/:chave', authMiddleware, async (c) => {
  const chave = c.req.param('chave') || '';
  if (!chave) {
    return c.json({ sucesso: false, erro: 'Chave do carrinho é obrigatória.' }, 400);
  }
  await removerCarrinho(c.env.DB, chave);
  const user = c.get('user');
  await registrarLogAuditoria(c.env.DB, user.id, 'REMOVER_CARRINHO', 'carrinhos', chave, 'Carrinho descartado/removido');
  return c.json({ sucesso: true, mensagem: `Carrinho ${chave} removido.` });
});

// =========================================================================
// 6. GESTÃO DO CATÁLOGO DE PRODUTOS (858 ITENS)
// =========================================================================
app.get('/api/admin/produtos', authMiddleware, async (c) => {
  const termo = c.req.query('termo') || '';
  const canal = c.req.query('canal') || '';
  const catalogo = c.req.query('catalogo') || '';
  const classe = c.req.query('classe') || '';
  const ativoStr = c.req.query('ativo');
  const limite = parseInt(c.req.query('limite') || '100', 10);
  const offset = parseInt(c.req.query('offset') || '0', 10);

  let ativo: number | undefined;
  if (ativoStr !== undefined && ativoStr !== '') {
    ativo = parseInt(ativoStr, 10);
  }

  const { total, produtos } = await buscarProdutos(c.env.DB, {
    termo,
    canal,
    catalogo,
    classe,
    ativo,
    limite,
    offset
  });

  return c.json({
    sucesso: true,
    total,
    limite,
    offset,
    produtos
  });
});

// Apenas administradores podem atualizar preços e status de produtos
app.patch('/api/admin/produtos/:id', authMiddleware, rbacMiddleware(['admin']), async (c) => {
  const idParam = c.req.param('id') || '';
  const id = parseInt(idParam, 10);
  const body = await c.req.json().catch(() => ({}));

  if (isNaN(id)) {
    return c.json({ sucesso: false, erro: 'ID do produto inválido.' }, 400);
  }

  const produtoExistente = await buscarProdutoPorId(c.env.DB, id);
  if (!produtoExistente) {
    return c.json({ sucesso: false, erro: 'Produto não encontrado.' }, 404);
  }

  const updates: any = {};
  if (body.preco !== undefined) {
    updates.preco = body.preco;
    updates.preco_numerico = parsePreco(body.preco);
  }
  if (body.preco_numerico !== undefined) {
    updates.preco_numerico = parseFloat(body.preco_numerico);
    if (!updates.preco) {
      updates.preco = formatarMoeda(updates.preco_numerico);
    }
  }
  if (body.ativo !== undefined) {
    updates.ativo = Number(body.ativo);
  }
  if (body.sob_consulta !== undefined) {
    updates.sob_consulta = Number(body.sob_consulta);
  }

  const atualizado = await atualizarProduto(c.env.DB, id, updates);
  const user = c.get('user');
  await registrarLogAuditoria(
    c.env.DB,
    user.id,
    'ATUALIZAR_PRODUTO',
    'produtos',
    String(id),
    JSON.stringify(updates)
  );

  return c.json({
    sucesso: true,
    mensagem: `Produto "${produtoExistente.nome}" atualizado com sucesso!`,
    produto: atualizado
  });
});

// =========================================================================
// 7. CENTRAL DE CATÁLOGOS PDF E INTEGRAÇÃO CLOUDFLARE R2
// =========================================================================
app.get('/api/admin/catalogos', authMiddleware, async (c) => {
  const catalogos = await listarCatalogosDB(c.env.DB);
  return c.json({
    sucesso: true,
    total: catalogos.length,
    catalogos
  });
});

// Upload direto de PDF para o Cloudflare R2
app.put('/api/admin/catalogos/:chave/upload', authMiddleware, rbacMiddleware(['admin']), async (c) => {
  const chave = c.req.param('chave') || '';
  if (!chave) {
    return c.json({ sucesso: false, erro: 'Chave do catálogo é obrigatória.' }, 400);
  }
  const catDef = CATALOGOS_CANONICOS[chave];

  if (!catDef) {
    return c.json({
      sucesso: false,
      erro: `Chave de catálogo desconhecida: "${chave}". Chaves válidas: ${Object.keys(CATALOGOS_CANONICOS).join(', ')}`
    }, 400);
  }

  const r2Key = `catalogos/${catDef.nome_arquivo}`;

  let buffer: ArrayBuffer;
  try {
    buffer = await c.req.arrayBuffer();
  } catch (err: any) {
    return c.json({ sucesso: false, erro: `Falha ao ler binário do PDF: ${err.message}` }, 400);
  }

  if (!buffer || buffer.byteLength === 0) {
    return c.json({ sucesso: false, erro: 'Nenhum dado binário recebido no corpo da requisição.' }, 400);
  }

  // Gravar no Bucket R2
  if (c.env.BUCKET_MIDIA) {
    await c.env.BUCKET_MIDIA.put(r2Key, buffer, {
      httpMetadata: {
        contentType: 'application/pdf',
        contentDisposition: `inline; filename="${catDef.nome_arquivo}"`
      },
      customMetadata: {
        chave,
        titulo: catDef.titulo,
        canal: catDef.canal,
        uploadPor: c.get('user').id,
        uploadEm: new Date().toISOString()
      }
    });
  }

  // URL pública canônica (domínio customizado ou rota do worker)
  const baseUrl = (c.env.BASE_URL_MIDIA || '').replace(/\/+$/, '');
  const urlPublica = baseUrl ? `${baseUrl}/${r2Key}` : `/api/midia/${r2Key}`;

  // Atualizar registro no D1
  await atualizarCatalogoDB(c.env.DB, chave, urlPublica, r2Key, buffer.byteLength);

  const user = c.get('user');
  await registrarLogAuditoria(
    c.env.DB,
    user.id,
    'UPLOAD_CATALOGO_R2',
    'catalogos_pdf',
    chave,
    `Upload de ${catDef.nome_arquivo} (${(buffer.byteLength / 1024 / 1024).toFixed(2)} MB)`
  );

  return c.json({
    sucesso: true,
    mensagem: `Catálogo "${catDef.titulo}" atualizado com sucesso no R2!`,
    chave,
    nome_arquivo: catDef.nome_arquivo,
    r2_object_key: r2Key,
    url_publica: urlPublica,
    tamanho_bytes: buffer.byteLength
  });
});

// Proxy de leitura de arquivos do R2
app.get('/api/midia/:caminho{.+}', async (c) => {
  const caminho = c.req.param('caminho') || '';
  if (!caminho || !c.env.BUCKET_MIDIA) {
    return c.text('R2 Storage não configurado ou caminho inválido.', 404);
  }

  const obj = await c.env.BUCKET_MIDIA.get(caminho);
  if (!obj) {
    return c.text('Arquivo não encontrado no R2.', 404);
  }

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('etag', obj.httpEtag);
  headers.set('Cache-Control', 'public, max-age=86400');

  return new Response(obj.body, { headers });
});

// =========================================================================
// 8. HORÁRIOS E FERIADOS (CONFIGURAÇÕES GERAIS)
// =========================================================================
app.get('/api/admin/configuracoes', authMiddleware, async (c) => {
  const configs = await listarConfiguracoes(c.env.DB);
  const atendimento = calcularStatusAtendimento(
    configs['horarios_semana'] ? JSON.parse(configs['horarios_semana']) : undefined,
    configs['feriados'] ? JSON.parse(configs['feriados']) : undefined
  );

  return c.json({
    sucesso: true,
    configuracoes: configs,
    status_loja: atendimento
  });
});

app.put('/api/admin/configuracoes', authMiddleware, rbacMiddleware(['admin']), async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const chave = body.chave;
  const valor = typeof body.valor === 'object' ? JSON.stringify(body.valor) : String(body.valor);
  const descricao = body.descricao || '';

  if (!chave || valor === undefined) {
    return c.json({ sucesso: false, erro: 'Chave e valor são obrigatórios.' }, 400);
  }

  await salvarConfiguracao(c.env.DB, chave, valor, descricao);
  const user = c.get('user');
  await registrarLogAuditoria(c.env.DB, user.id, 'ATUALIZAR_CONFIGURACAO', 'configuracoes', chave, valor);

  return c.json({
    sucesso: true,
    mensagem: `Configuração "${chave}" atualizada com sucesso!`
  });
});

// =========================================================================
// 9. GESTÃO DE USUÁRIOS E ACESSOS (RBAC ADMIN)
// =========================================================================
app.get('/api/admin/usuarios', authMiddleware, rbacMiddleware(['admin']), async (c) => {
  const usuarios = await listarUsuarios(c.env.DB);
  return c.json({ sucesso: true, total: usuarios.length, usuarios });
});

app.post('/api/admin/usuarios', authMiddleware, rbacMiddleware(['admin']), async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const nome = (body.nome || '').trim();
  const email = (body.email || '').toLowerCase().trim();
  const senha = body.senha || '';
  const perfil = body.perfil || 'operador';

  if (!nome || !email || !senha) {
    return c.json({ sucesso: false, erro: 'Nome, e-mail e senha são obrigatórios.' }, 400);
  }

  if (!['admin', 'operador', 'cozinha'].includes(perfil)) {
    return c.json({ sucesso: false, erro: 'Perfil inválido. Opções: admin, operador, cozinha.' }, 400);
  }

  const existente = await buscarUsuarioPorEmail(c.env.DB, email);
  if (existente) {
    return c.json({ sucesso: false, erro: 'Já existe um usuário cadastrado com este e-mail.' }, 409);
  }

  const salt = generateSalt();
  const senhaHash = await hashPassword(senha, salt);
  const id = `usr_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;

  await criarUsuario(c.env.DB, {
    id,
    nome,
    email,
    senha_hash: senhaHash,
    salt,
    perfil
  });

  const currentUser = c.get('user');
  await registrarLogAuditoria(c.env.DB, currentUser.id, 'CRIAR_USUARIO', 'usuarios', id, `Criou usuário ${nome} (${email}) como ${perfil}`);

  return c.json({
    sucesso: true,
    mensagem: `Usuário ${nome} criado com sucesso!`,
    usuario: { id, nome, email, perfil, ativo: 1 }
  }, 201);
});

app.patch('/api/admin/usuarios/:id', authMiddleware, rbacMiddleware(['admin']), async (c) => {
  const id = c.req.param('id') || '';
  if (!id) {
    return c.json({ sucesso: false, erro: 'ID do usuário é obrigatório.' }, 400);
  }
  const body = await c.req.json().catch(() => ({}));

  const usuario = await buscarUsuarioPorId(c.env.DB, id);
  if (!usuario) {
    return c.json({ sucesso: false, erro: 'Usuário não encontrado.' }, 404);
  }

  const updates: any = {};
  if (body.nome) updates.nome = body.nome.trim();
  if (body.perfil && ['admin', 'operador', 'cozinha'].includes(body.perfil)) {
    updates.perfil = body.perfil;
  }
  if (body.ativo !== undefined) {
    updates.ativo = Number(body.ativo);
  }
  if (body.senha) {
    const salt = generateSalt();
    updates.salt = salt;
    updates.senha_hash = await hashPassword(body.senha, salt);
  }

  await atualizarUsuario(c.env.DB, id, updates);
  const currentUser = c.get('user');
  await registrarLogAuditoria(c.env.DB, currentUser.id, 'EDITAR_USUARIO', 'usuarios', id, JSON.stringify(updates));

  return c.json({
    sucesso: true,
    mensagem: 'Usuário atualizado com sucesso!'
  });
});

// =========================================================================
// 10. MÉTRICAS E DASHBOARD STATS
// =========================================================================
app.get('/api/admin/dashboard/stats', authMiddleware, async (c) => {
  const hoje = obterDataSaoPaulo().toISOString().split('T')[0];

  // Contagem de pedidos por status
  const { results: statusCounts } = await c.env.DB.prepare(`
    SELECT status, COUNT(*) as count, SUM(total_final) as total_valor
    FROM pedidos
    GROUP BY status
  `).all<{ status: string; count: number; total_valor: number }>();

  // Pedidos hoje
  const { results: hojeStats } = await c.env.DB.prepare(`
    SELECT COUNT(*) as count_hoje, COALESCE(SUM(total_final), 0) as total_hoje
    FROM pedidos
    WHERE DATE(data_hora) = ?
  `).bind(hoje).all<{ count_hoje: number; total_hoje: number }>();

  // Carrinhos abertos e abandonados
  const { results: cartCounts } = await c.env.DB.prepare(`
    SELECT status, COUNT(*) as count, SUM(total_parcial) as total_parcial
    FROM carrinhos
    GROUP BY status
  `).all<{ status: string; count: number; total_parcial: number }>();

  // Status de atendimento atual
  const configs = await listarConfiguracoes(c.env.DB);
  const statusLoja = calcularStatusAtendimento(
    configs['horarios_semana'] ? JSON.parse(configs['horarios_semana']) : undefined,
    configs['feriados'] ? JSON.parse(configs['feriados']) : undefined
  );

  return c.json({
    sucesso: true,
    pedidos_por_status: statusCounts || [],
    hoje: {
      pedidos: hojeStats?.[0]?.count_hoje || 0,
      faturamento: hojeStats?.[0]?.total_hoje || 0
    },
    carrinhos: cartCounts || [],
    status_loja: statusLoja
  });
});

// =========================================================================
// 11. ENDPOINTS PÚBLICOS E COMPATIBILIDADE CHATBOT (CHATVOLT)
// =========================================================================

// Busca de produtos para o Chatbot
app.all('/api/chatbot/produtos', async (c) => {
  let params: any = {};
  if (c.req.method === 'POST') {
    params = await c.req.json().catch(() => ({}));
  } else {
    params = c.req.query();
  }

  const termo = params.termo || params.q || params.busca || '';
  const canal = params.canal || 'Cliente';
  const catalogo = params.catalogo || '';
  const classe = params.classe || '';

  const { total, produtos } = await buscarProdutos(c.env.DB, {
    termo,
    canal,
    catalogo,
    classe,
    ativo: 1,
    limite: 20
  });

  const recomendacao = obterRecomendacaoSazonal();

  return c.json({
    sucesso: true,
    total,
    produtos,
    recomendacao_sazonal: recomendacao
  });
});

// Consulta e gestão de Carrinho para o Chatbot
app.all('/api/chatbot/carrinho', async (c) => {
  let params: any = {};
  if (c.req.method === 'POST') {
    params = await c.req.json().catch(() => ({}));
  } else {
    params = c.req.query();
  }

  const chave = params.conversationId || params.conversation_id || params.telefone || params.chave || '';
  if (!chave) {
    return c.json({ sucesso: false, erro: 'conversationId ou telefone é obrigatório.' }, 400);
  }

  const carrinho = await obterCarrinho(c.env.DB, chave);
  const atendimento = calcularStatusAtendimento();

  return c.json({
    sucesso: true,
    chave,
    carrinho: carrinho ? {
      ...carrinho,
      itens: JSON.parse(carrinho.itens_json || '[]')
    } : {
      chave,
      itens: [],
      total_parcial: 0.0,
      status: 'aberto'
    },
    atendimento
  });
});

app.post('/api/chatbot/carrinho/item', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const chave = body.conversationId || body.conversation_id || body.telefone || body.chave || '';

  if (!chave) {
    return c.json({ sucesso: false, erro: 'conversationId ou telefone é obrigatório.' }, 400);
  }

  const nome = body.nome || body.produto || '';
  const tamanho = body.tamanho || '';
  const preco = body.preco || '';
  const precoNumerico = parsePreco(body.preco_numerico || preco);
  const quantidade = parseInt(body.quantidade || '1', 10);
  const modo = body.modo_atualizacao || 'somar'; // 'somar' ou 'substituir'

  if (!nome) {
    return c.json({ sucesso: false, erro: 'Nome do produto é obrigatório.' }, 400);
  }

  // Obter carrinho existente
  const carrinhoAtual = await obterCarrinho(c.env.DB, chave);
  let itens: any[] = [];
  if (carrinhoAtual && carrinhoAtual.itens_json) {
    try { itens = JSON.parse(carrinhoAtual.itens_json); } catch {}
  }

  // Verificar se o item já existe com o mesmo tamanho
  const itemIndex = itens.findIndex(i =>
    normalizeText(i.nome) === normalizeText(nome) &&
    (i.tamanho || '').toUpperCase() === tamanho.toUpperCase()
  );

  if (itemIndex >= 0) {
    if (modo === 'substituir') {
      itens[itemIndex].quantidade = quantidade;
    } else {
      itens[itemIndex].quantidade += quantidade;
    }
    itens[itemIndex].subtotal = itens[itemIndex].quantidade * (itens[itemIndex].preco_numerico || precoNumerico);
  } else {
    itens.push({
      nome,
      tamanho,
      preco,
      preco_numerico: precoNumerico,
      quantidade,
      subtotal: quantidade * precoNumerico
    });
  }

  // Recalcular total
  const totalParcial = itens.reduce((sum, item) => sum + (item.subtotal || 0), 0);

  // Salvar no D1
  await salvarCarrinho(c.env.DB, {
    chave,
    conversation_id: body.conversationId || body.conversation_id || chave,
    telefone: body.telefone || '',
    cliente: body.cliente || carrinhoAtual?.cliente || '',
    endereco: body.endereco || carrinhoAtual?.endereco || '',
    itens_json: JSON.stringify(itens),
    total_parcial: totalParcial,
    data_encomenda: body.data_encomenda || carrinhoAtual?.data_encomenda,
    retirada_ou_entrega: body.retirada_ou_entrega || carrinhoAtual?.retirada_ou_entrega,
    loja: body.loja || carrinhoAtual?.loja,
    status: 'aberto'
  });

  return c.json({
    sucesso: true,
    mensagem: `Item "${nome}" adicionado com sucesso ao carrinho!`,
    carrinho: {
      chave,
      itens,
      total_parcial: totalParcial
    },
    atendimento: calcularStatusAtendimento()
  });
});

// Fechamento de Pedido
app.post('/api/chatbot/pedido', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const chave = body.conversationId || body.conversation_id || body.telefone || '';

  if (!chave) {
    return c.json({ sucesso: false, erro: 'conversationId ou telefone é obrigatório.' }, 400);
  }

  const carrinho = await obterCarrinho(c.env.DB, chave);
  let itens: any[] = [];
  if (carrinho && carrinho.itens_json) {
    try { itens = JSON.parse(carrinho.itens_json); } catch {}
  }

  if (itens.length === 0 && !body.itens_lista) {
    return c.json({ sucesso: false, erro: 'Não é possível fechar um pedido com carrinho vazio.' }, 400);
  }

  // Gerar descrição dos itens
  const itensLista = body.itens_lista || itens.map(i =>
    `${i.quantidade}x ${i.nome}${i.tamanho ? ` (${i.tamanho})` : ''} - ${formatarMoeda(i.subtotal)}`
  ).join('\n');

  const totalFinal = parsePreco(body.total_final || (carrinho ? carrinho.total_parcial : 0));
  const idPedido = gerarIdPedido();

  const novoPedido: Pedido = {
    id_pedido: idPedido,
    conversation_id: chave,
    telefone: body.telefone || carrinho?.telefone || '',
    cliente: body.cliente || carrinho?.cliente || 'Cliente WhatsApp',
    endereco: body.endereco || carrinho?.endereco || '',
    itens_lista: itensLista,
    total_final: totalFinal,
    data_hora: obterDataSaoPaulo().toISOString(),
    status: 'Aguardando Pagamento',
    data_encomenda: body.data_encomenda || carrinho?.data_encomenda || null,
    retirada_ou_entrega: body.retirada_ou_entrega || carrinho?.retirada_ou_entrega || 'Retirada',
    loja: body.loja || carrinho?.loja || 'Loja Centro',
    observacoes: body.observacoes || '',
    criado_por: 'Chatbot'
  };

  await criarPedido(c.env.DB, novoPedido);

  // Marcar carrinho como convertido
  await salvarCarrinho(c.env.DB, {
    chave,
    itens_json: JSON.stringify(itens),
    total_parcial: totalFinal,
    status: 'convertido'
  });

  // Salvar variável na conversa do Chatvolt
  if (c.env.CHATVOLT_API_KEY && chave.startsWith('cmu')) {
    await salvarVariavelChatvolt(chave, 'ultimo_pedido_id', idPedido, c.env.CHATVOLT_API_KEY);
    await salvarVariavelChatvolt(chave, 'total_pedido', formatarMoeda(totalFinal), c.env.CHATVOLT_API_KEY);
  }

  return c.json({
    sucesso: true,
    mensagem: 'Pedido finalizado com sucesso!',
    pedido: novoPedido,
    atendimento: calcularStatusAtendimento()
  });
});

// Envio de Catálogo para Chatvolt
app.all('/api/chatbot/enviar-catalogo', async (c) => {
  let params: any = {};
  if (c.req.method === 'POST') {
    params = await c.req.json().catch(() => ({}));
  } else {
    params = c.req.query();
  }

  const conversationId = params.conversationId || params.conversation_id || '';
  const catalogoChave = params.catalogo || params.chave || params.nome || 'tortas_cliente';
  const canal = params.canal || 'Cliente';
  const apiKey = params.token || c.env.CHATVOLT_API_KEY;

  if (!conversationId) {
    return c.json({ sucesso: false, erro: 'conversationId é obrigatório.' }, 400);
  }

  const catDef = CATALOGOS_CANONICOS[catalogoChave];
  if (!catDef) {
    return c.json({ sucesso: false, erro: `Catálogo desconhecido: ${catalogoChave}` }, 400);
  }

  // Buscar URL mais recente no D1 (caso tenha havido upload no R2)
  const listaDb = await listarCatalogosDB(c.env.DB);
  const catDb = listaDb.find((item: any) => item.chave === catalogoChave);
  const urlFinal = catDb?.url_publica || catDef.drive_url;

  const msg = params.mensagem || `Aqui está o ${catDef.titulo} da Casa do Doce em PDF! 🍰📄`;

  const resultado = await dispararEnvioChatvolt(conversationId, {
    url: urlFinal,
    name: catDef.nome_arquivo,
    mimeType: 'application/pdf',
    size: catDb?.tamanho_bytes || catDef.size_bytes
  }, msg, apiKey);

  return c.json(resultado);
});

// Compatibilidade de rota raiz para ferramentas que chamam ?action=...
app.all('/', async (c) => {
  let payload: any = {};
  if (c.req.method === 'POST') {
    payload = await c.req.json().catch(() => ({}));
  } else {
    payload = c.req.query();
  }

  const acao = normalizeText(payload.action || payload.acao || '');
  const chave = payload.conversationId || payload.conversation_id || payload.telefone || '';

  // 1. Listar Catálogos
  if (acao === 'listar_catalogos' || acao === 'catalogos_pdf' || acao === 'catalogos') {
    const catalogos = await listarCatalogosDB(c.env.DB);
    return c.json({ sucesso: true, total: catalogos.length, catalogos });
  }

  // 2. Enviar Catálogo
  if (acao === 'enviar_catalogo' || acao === 'mandar_catalogo') {
    const catalogoChave = payload.nome || payload.catalogo || 'tortas_cliente';
    const catDef = CATALOGOS_CANONICOS[catalogoChave] || CATALOGOS_CANONICOS['tortas_cliente'];
    const msg = payload.mensagem || `Aqui está o ${catDef.titulo} da Casa do Doce em PDF! 🍰📄`;
    const resultado = await dispararEnvioChatvolt(chave, {
      url: catDef.drive_url,
      name: catDef.nome_arquivo,
      mimeType: 'application/pdf',
      size: catDef.size_bytes
    }, msg, payload.token || c.env.CHATVOLT_API_KEY);
    return c.json(resultado);
  }

  // 3. Buscar Produtos
  if (acao === 'produtos' || acao === 'buscar_produtos') {
    const { total, produtos } = await buscarProdutos(c.env.DB, {
      termo: payload.termo || payload.q || payload.busca || '',
      canal: payload.canal || 'Cliente',
      catalogo: payload.catalogo || '',
      classe: payload.classe || '',
      ativo: 1,
      limite: 20
    });
    return c.json({ sucesso: true, total, produtos });
  }

  // 4. Status de Atendimento
  if (acao === 'status_atendimento' || acao === 'atendimento') {
    return c.json({ sucesso: true, atendimento: calcularStatusAtendimento() });
  }

  // Se houver ASSETS (front-end estático unificado), entrega o front
  if (c.env.ASSETS) {
    return await c.env.ASSETS.fetch(c.req.raw);
  }

  // Default: Status e rotas disponíveis caso não haja assets compilados
  return c.json({
    sucesso: true,
    mensagem: 'Cloudflare Worker Casa do Doce ativo e operando em alta performance.',
    ambiente: 'Cloudflare Workers V8 Runtime',
    banco: 'Cloudflare D1 (SQLite)',
    storage: 'Cloudflare R2',
    atendimento: calcularStatusAtendimento()
  });
});

// Fallback universal para rotas do Front-end SPA (ex: /pedidos, /carrinhos, /produtos, /assets/*)
app.get('*', async (c) => {
  if (c.env.ASSETS) {
    return await c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('Not found', 404);
});

export default app;
