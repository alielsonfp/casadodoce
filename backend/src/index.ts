import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { AuthJWTPayload, Env, OrderStatus, Pedido, Produto } from './types.js';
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
  excluirPedido,
  atualizarUltimoLogin,
  atualizarUsuario,
  buscarClientePorDocumento,
  buscarClientePorId,
  buscarClientePorNome,
  buscarClientePorTelefone,
  buscarEnderecoPorCep,
  definirRevendaAprovada,
  formaDeEntrega,
  registrarConversaCliente,
  buscarPedidoPorId,
  buscarProdutoPorId,
  buscarProdutos,
  buscarUsuarioPorEmail,
  buscarUsuarioPorId,
  criarPedido,
  gerarIdPedidoLivre,
  criarProduto,
  removerProduto,
  criarUsuario,
  excluirCliente,
  fecharCarrinhoPeloConsultor,
  reindexarProdutos,
  limparCarrinho,
  listarCarrinhos,
  listarCatalogosDB,
  criarCatalogoDB,
  editarCatalogoDB,
  removerCatalogoDB,
  atualizarCatalogoArquivoDB,
  listarClientes,
  resumoClientes,
  listarConversasSemCadastro,
  listarConfiguracoes,
  limparTelefone,
  listarPedidos,
  listarTelefonesExtras,
  listarUsuarios,
  obterCarrinho,
  obterCatalogoPorChaveDB,
  buscarCatalogoFlexivelDB,
  obterConfiguracao,
  registrarLogAuditoria,
  removerCarrinho,
  salvarCarrinho,
  stmtSalvarCarrinho,
  salvarConfiguracao,
  salvarOuAtualizarCliente,
  validarItensParaFechamento,
  validarCNPJ,
  validarCPF,
  validarEmail
} from './db.js';
import {
  apresentarProduto,
  avisoHorarioEntrega,
  calcularStatusAtendimento,
  camposPreco,
  destinoDoEncaminhamento,
  classificarPreco,
  ehEntrega,
  formatarMoeda,
  MENSAGEM_PEDIR_CADASTRO,
  mensagemPedidoFechado,
  normalizeText,
  obterDataSaoPaulo,
  obterRecomendacaoSazonal,
  parsePreco,
  parseQuantidade,
  parseQuantidadeItem,
  periodoDoHorario,
  resumoPrecoItens,
  validarDataHorarioPedido
} from './business.js';
import {
  aplicarItens,
  avisoProduto,
  conferirCanal,
  dadosEncomendaDoCorpo,
  ehViolacaoUnica,
  idMensagemOrigem,
  itensDoCarrinho,
  mesclarItens,
  normalizarCanal,
  novoContextoCatalogo,
  obterOperacao,
  relatorioConflitosCatalogo,
  resolverItem,
  respostaDuplicada,
  stmtRegistrarOperacao,
  totalItens,
  validarLote
} from './carrinhoLote.js';
import { CATALOGOS_CANONICOS } from './catalogos.js';
import { comTelefoneDaConversa } from './telefoneConversa.js';
import { dispararEnvioChatvolt, salvarVariavelChatvolt, obterVariaveisChatvolt, obterTelefoneConversaChatvolt, ehConversaChatvolt, moverEtapaChatvolt, definirIaChatvolt, obterEtapasChatvolt, obterMensagensChatvolt } from './chatvolt.js';
import {
  canalDaChamada,
  canalDoCarrinho,
  identificacaoDaRequisicao,
  revendaAprovada,
  verificarAutorizacaoRevenda
} from './revenda.js';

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

// Exportar Pedidos filtrados para CSV
app.get('/api/admin/pedidos/exportar-csv', authMiddleware, async (c) => {
  const status = c.req.query('status') || '';
  const data = c.req.query('data') || '';
  const loja = c.req.query('loja') || '';
  const tipo = c.req.query('tipo') || '';
  const termo = c.req.query('termo') || '';

  const pedidos = await listarPedidos(c.env.DB, { status, data, loja, tipo, termo });

  const colunas = [
    'id_pedido',
    'data_hora',
    'cliente',
    'telefone',
    'status',
    'total_final',
    'retirada_ou_entrega',
    'data_encomenda',
    'loja',
    'endereco',
    'itens_lista',
    'observacoes'
  ];

  const celula = (valor: any) => {
    if (valor === null || valor === undefined) return '';
    let texto = String(valor);
    if (typeof valor === 'string' && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
    return /[",\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };

  const cabecalhoFormatado = [
    'ID Pedido',
    'Data/Hora',
    'Cliente',
    'Telefone',
    'Status',
    'Total (R$)',
    'Tipo (Entrega/Retirada)',
    'Data Encomenda',
    'Loja',
    'Endereço',
    'Itens',
    'Observações'
  ];

  const linhas = [cabecalhoFormatado.join(',')];
  for (const p of pedidos) {
    linhas.push(colunas.map(col => celula((p as any)[col])).join(','));
  }

  return new Response('\uFEFF' + linhas.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="pedidos_${new Date().toISOString().split('T')[0]}.csv"`
    }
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

  const idPedido = body.id_pedido || await gerarIdPedidoLivre(c.env.DB);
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

app.delete('/api/admin/pedidos/:id', authMiddleware, rbacMiddleware(['admin']), async (c) => {
  const id = c.req.param('id') || '';
  if (!id) {
    return c.json({ sucesso: false, erro: 'ID do pedido é obrigatório.' }, 400);
  }

  const pedido = await buscarPedidoPorId(c.env.DB, id);
  if (!pedido) {
    return c.json({ sucesso: false, erro: 'Pedido não encontrado.' }, 404);
  }

  await excluirPedido(c.env.DB, id);
  const user = c.get('user');
  await registrarLogAuditoria(
    c.env.DB,
    user.id,
    'EXCLUIR_PEDIDO',
    'pedidos',
    id,
    `Pedido de "${pedido.cliente}" (status "${pedido.status}", R$ ${pedido.total_final}) excluído por ${user.nome}`
  );

  return c.json({ sucesso: true, mensagem: `Pedido ${id} excluído.` });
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

function normalizarItensCarrinhoManual(itens: any[]) {
  let totalFinal = 0;
  const itensProcessados = itens.map((item: any) => {
    const qtdParsed = parseQuantidadeItem(item.quantidade);
    const qtd = qtdParsed.valida ? qtdParsed.valor : 1;
    const precoNum = item.preco_numerico !== undefined && !isNaN(Number(item.preco_numerico))
      ? Math.max(0, Number(item.preco_numerico))
      : Math.max(0, parsePreco(item.preco));
    const ehAvulso = Boolean(item.avulso) || !item.produto_id;
    const ehSobConsulta =
      item.preco_tipo === 'sob_consulta' ||
      (ehAvulso && precoNum === 0);
    const subtotal = ehSobConsulta ? 0 : Math.round(qtd * precoNum * 100) / 100;
    totalFinal += subtotal;

    return {
      produto_id: item.produto_id ? Number(item.produto_id) : null,
      nome: String(item.nome || 'Produto').trim() || 'Produto',
      tamanho: String(item.tamanho || '').trim(),
      preco: ehSobConsulta ? 'Sob consulta' : formatarMoeda(precoNum),
      preco_numerico: ehSobConsulta ? 0 : precoNum,
      quantidade: qtd,
      subtotal,
      observacao: String(item.observacao || '').trim(),
      ...(ehSobConsulta
        ? { preco_tipo: 'sob_consulta' }
        : item.preco_tipo
        ? { preco_tipo: item.preco_tipo }
        : {}),
      ...(item.unidade ? { unidade: String(item.unidade).trim() } : {}),
      ...(ehAvulso ? { avulso: true } : {}),
      personalizado: Boolean(item.personalizado),
      tipo_personalizado: item.tipo_personalizado || null,
      aprovado: Boolean(item.aprovado)
    };
  });

  return {
    itensProcessados,
    totalFinal: Math.round(totalFinal * 100) / 100
  };
}

// Edição manual de carrinho pela equipe (permite itens fora do catálogo como exceção, sem cadastrar em produtos)
app.put('/api/admin/carrinhos/:chave', authMiddleware, async (c) => {
  const chave = c.req.param('chave') || '';
  if (!chave) {
    return c.json({ sucesso: false, erro: 'Chave do carrinho é obrigatória.' }, 400);
  }

  const carrinho = await obterCarrinho(c.env.DB, chave);
  if (!carrinho) {
    return c.json({ sucesso: false, erro: 'Carrinho não encontrado.' }, 404);
  }

  if (carrinho.status === 'convertido') {
    return c.json({ sucesso: false, erro: 'Não é possível editar um carrinho já convertido em pedido.' }, 400);
  }

  const body = await c.req.json().catch(() => ({}));
  const user = c.get('user');

  const itensBrutos = Array.isArray(body.itens) ? body.itens : [];
  const itensValidos = itensBrutos.filter((i: any) => {
    const q = parseQuantidadeItem(i?.quantidade);
    return q.valida && q.valor > 0 && String(i?.nome || '').trim().length > 0;
  });

  const { itensProcessados, totalFinal } = normalizarItensCarrinhoManual(itensValidos);

  const retiradaOuEntrega = body.retirada_ou_entrega !== undefined
    ? formaDeEntrega(body.retirada_ou_entrega)
    : carrinho.retirada_ou_entrega || null;
  const loja = body.loja !== undefined ? (body.loja || null) : carrinho.loja || null;
  const endereco = body.endereco !== undefined ? (body.endereco || null) : carrinho.endereco || null;
  const dataEncomenda = body.data_encomenda !== undefined ? (body.data_encomenda || null) : carrinho.data_encomenda || null;
  const periodoEntrega = body.periodo_entrega !== undefined ? (body.periodo_entrega || null) : carrinho.periodo_entrega || null;
  const horarioEntrega = body.horario_entrega !== undefined ? (body.horario_entrega || null) : carrinho.horario_entrega || null;
  const cliente = body.cliente !== undefined ? (body.cliente || null) : carrinho.cliente || null;
  const telefone = body.telefone !== undefined ? (body.telefone || null) : carrinho.telefone || null;

  await c.env.DB.prepare(`
    UPDATE carrinhos
    SET cliente = ?,
        telefone = ?,
        endereco = ?,
        itens_json = ?,
        total_parcial = ?,
        data_encomenda = ?,
        retirada_ou_entrega = ?,
        loja = ?,
        periodo_entrega = ?,
        horario_entrega = ?,
        ultima_atualizacao = datetime('now', 'localtime')
    WHERE chave = ?
  `).bind(
    cliente,
    telefone,
    endereco,
    JSON.stringify(itensProcessados),
    totalFinal,
    dataEncomenda,
    retiradaOuEntrega,
    loja,
    periodoEntrega,
    horarioEntrega,
    chave
  ).run();

  const avulsosCount = itensProcessados.filter(i => i.avulso).length;
  await registrarLogAuditoria(
    c.env.DB,
    user.id,
    'EDITAR_CARRINHO_MANUAL',
    'carrinhos',
    chave,
    `Carrinho ${chave} editado manualmente (${itensProcessados.length} item(ns)${avulsosCount ? `, ${avulsosCount} exceção(ões) fora do catálogo` : ''}). Total: R$ ${totalFinal.toFixed(2)}.`
  );

  const carrinhoAtualizado = await obterCarrinho(c.env.DB, chave);
  return c.json({
    sucesso: true,
    mensagem: 'Carrinho atualizado com sucesso!',
    carrinho: carrinhoAtualizado
  });
});

// Fechamento manual de pedido/carrinho pela equipe
app.post('/api/admin/carrinhos/:chave/fechar', authMiddleware, async (c) => {
  const chave = c.req.param('chave') || '';
  if (!chave) {
    return c.json({ sucesso: false, erro: 'Chave do carrinho é obrigatória.' }, 400);
  }

  const carrinho = await obterCarrinho(c.env.DB, chave);
  if (!carrinho) {
    return c.json({ sucesso: false, erro: 'Carrinho não encontrado.' }, 404);
  }

  const conversationId = carrinho.conversation_id || chave;

  // Garantia de idempotência: se o carrinho já foi convertido ou se já existe pedido para esta conversa
  const pedidoExistente = await c.env.DB.prepare(
    'SELECT * FROM pedidos WHERE conversation_id = ? OR id_pedido = ? LIMIT 1'
  ).bind(conversationId, chave).first<Pedido>();

  if (carrinho.status === 'convertido' && pedidoExistente) {
    return c.json({
      sucesso: true,
      mensagem: 'Este carrinho já foi fechado e convertido anteriormente.',
      pedido: pedidoExistente,
      ja_convertido: true
    });
  }

  const body = await c.req.json().catch(() => ({}));
  const user = c.get('user');

  // Itens: usar os enviados no body ou os já salvos no carrinho
  let itens: any[] = [];
  if (Array.isArray(body.itens) && body.itens.length > 0) {
    itens = body.itens;
  } else if (carrinho.itens_json) {
    try { itens = JSON.parse(carrinho.itens_json); } catch { itens = []; }
  }

  if (itens.length === 0) {
    return c.json({ sucesso: false, erro: 'Não é possível fechar um carrinho sem itens.' }, 400);
  }

  // Recalcular subtotais e total_final com suporte a quantidades fracionadas (kg) e itens fora do catálogo (exceção)
  const { itensProcessados, totalFinal } = normalizarItensCarrinhoManual(itens);

  const retiradaOuEntrega = formaDeEntrega(body.retirada_ou_entrega || carrinho.retirada_ou_entrega) || 'Retirada';
  const loja = body.loja || carrinho.loja || (retiradaOuEntrega === 'Retirada' ? 'Loja Centro' : '');
  const endereco = body.endereco || carrinho.endereco || '';
  const dataEncomenda = body.data_encomenda || carrinho.data_encomenda || '';
  const periodoEntrega = body.periodo_entrega || carrinho.periodo_entrega || '';
  const horarioEntrega = body.horario_entrega || carrinho.horario_entrega || '';
  const observacoes = body.observacoes || '';
  const aprovacaoExcecao = Boolean(body.aprovacao_excecao);
  const motivoExcecao = (body.motivo_excecao || body.justificativa_excecao || '').trim();

  // Validação de horário de funcionamento e antecedência
  let validacao: { valido: boolean; mensagem?: string } = { valido: true };
  if (dataEncomenda) {
    validacao = validarDataHorarioPedido({
      data_encomenda: dataEncomenda,
      retirada_ou_entrega: retiradaOuEntrega,
      periodo_entrega: periodoEntrega,
      horario_entrega: horarioEntrega || (/^manh/i.test(periodoEntrega) ? '10:00' : '15:00')
    });
  }

  if (!validacao.valido && !aprovacaoExcecao) {
    return c.json({
      sucesso: false,
      erro: validacao.mensagem || 'Horário de entrega inválido conforme as regras da loja.',
      pode_aprovar_excecao: true,
      mensagem: `${validacao.mensagem || ''} Você pode fechar com aprovação de exceção justificando o motivo.`
    }, 400);
  }

  if (aprovacaoExcecao && motivoExcecao.length < 10) {
    return c.json({
      sucesso: false,
      erro: 'Para fechar com aprovação de exceção, é obrigatório preencher uma justificativa detalhada (mínimo de 10 caracteres).'
    }, 400);
  }

  // Travas de itens: só dado corrompido (valor zerado com preço definido, produto
  // removido). Personalizado/sob consulta/preço divergente não bloqueiam - quem
  // fecha pelo painel já é a equipe. Com aprovação de exceção, pula tudo.
  if (!aprovacaoExcecao) {
    const validacaoItens = await validarItensParaFechamento(c.env.DB, itensProcessados);
    if (!validacaoItens.valido) {
      return c.json({
        sucesso: false,
        codigo: validacaoItens.codigo,
        erro: validacaoItens.mensagem,
        pode_aprovar_excecao: validacaoItens.codigo !== 'ITEM_CARRINHO_INVALIDO',
        mensagem: `${validacaoItens.mensagem} Você pode fechar com aprovação de exceção justificando o motivo.`
      }, 400);
    }
  }

  // Criar número único do pedido
  const idPedido = await gerarIdPedidoLivre(c.env.DB);

  // Montar lista legível de itens
  const itensLista = itensProcessados.map(i => {
    const tamStr = i.tamanho ? ` (${i.tamanho})` : '';
    const unStr = i.unidade === 'kg' ? ' kg' : 'x';
    const excStr = i.avulso ? ' [Exceção]' : '';
    const valorStr = i.preco_tipo === 'sob_consulta' && i.subtotal === 0 ? 'Sob consulta' : `R$ ${i.subtotal.toFixed(2)}`;
    const obsStr = i.observacao ? ` [Obs: ${i.observacao}]` : '';
    return `${i.quantidade}${unStr} ${i.nome}${tamStr}${excStr} - ${valorStr}${obsStr}`;
  }).join('\n');

  let obsFinal = observacoes;
  if (aprovacaoExcecao) {
    const notaExcecao = `[APROVAÇÃO DE EXCEÇÃO por ${user.nome} (${user.perfil}): ${motivoExcecao}]`;
    obsFinal = obsFinal ? `${obsFinal}\n${notaExcecao}` : notaExcecao;
  }

  const clienteNome = body.cliente || carrinho.cliente || 'Cliente';
  const telefone = body.telefone || carrinho.telefone || '';

  // Criar o Pedido no banco
  const novoPedido: Pedido = {
    id_pedido: idPedido,
    conversation_id: conversationId,
    telefone,
    cliente: clienteNome,
    endereco,
    itens_lista: itensLista,
    total_final: totalFinal,
    data_hora: new Date().toISOString(),
    status: 'Aguardando Pagamento',
    data_encomenda: dataEncomenda,
    retirada_ou_entrega: retiradaOuEntrega,
    periodo_entrega: periodoEntrega,
    horario_entrega: horarioEntrega,
    loja,
    observacoes: obsFinal,
    criado_por: `Operador: ${user.nome} (${user.id})`
  };

  await criarPedido(c.env.DB, novoPedido);

  // Atualizar o status do carrinho para 'convertido'
  await c.env.DB.prepare(`
    UPDATE carrinhos 
    SET status = 'convertido',
        itens_json = ?,
        total_parcial = ?,
        ultima_atualizacao = datetime('now', 'localtime')
    WHERE chave = ?
  `).bind(JSON.stringify(itensProcessados), totalFinal, chave).run();

  // Chatvolt: mesma etapa de pedido fechado (Finalizado) do fechamento pelo chatbot
  if (c.env.CHATVOLT_API_KEY && ehConversaChatvolt(conversationId)) {
    c.executionCtx.waitUntil((async () => {
      try {
        if (c.env.CHATVOLT_ETAPA_VENDA_FECHADA) {
          await moverEtapaChatvolt(conversationId, c.env.CHATVOLT_ETAPA_VENDA_FECHADA, c.env.CHATVOLT_API_KEY);
        }
        await salvarVariavelChatvolt(conversationId, 'ultimo_pedido_id', idPedido, c.env.CHATVOLT_API_KEY);
      } catch (e) {
        console.error('Falha ao atualizar Chatvolt após fechar pedido:', e);
      }
    })());
  }

  // Registrar auditoria
  await registrarLogAuditoria(
    c.env.DB,
    user.id,
    aprovacaoExcecao ? 'FECHAR_CARRINHO_EXCECAO' : 'FECHAR_CARRINHO_MANUAL',
    'pedidos',
    idPedido,
    `Pedido ${idPedido} fechado manualmente para carrinho ${chave}. Total: R$ ${totalFinal.toFixed(2)}.${aprovacaoExcecao ? ' Motivo de exceção: ' + motivoExcecao : ''}`
  );

  return c.json({
    sucesso: true,
    mensagem: 'Pedido fechado com sucesso!',
    id_pedido: idPedido,
    pedido: novoPedido
  });
});

// =========================================================================
// 6. GESTÃO DO CATÁLOGO DE PRODUTOS (858 ITENS)
// =========================================================================
// Exportação de todos os produtos em CSV (uso interno)
app.get('/api/admin/produtos/exportar', authMiddleware, async (c) => {
  const colunas = [
    'id', 'nome', 'tamanho', 'massa', 'recheio', 'cobertura', 'preco', 'preco_numerico',
    'unidade', 'classe', 'catalogo', 'canal', 'sob_consulta', 'preco_tipo', 'personalizado',
    'tipo_personalizado', 'ativo'
  ];
  const { results } = await c.env.DB
    .prepare(`SELECT ${colunas.join(', ')} FROM produtos ORDER BY id ASC`)
    .all<Record<string, any>>();

  const celula = (valor: any): string => {
    if (valor === null || valor === undefined) return '';
    let texto = String(valor);
    // evita que planilhas interpretem texto como fórmula
    if (typeof valor === 'string' && /^[=+\-@\t\r]/.test(texto)) texto = `'${texto}`;
    return /[",\r\n]/.test(texto) ? `"${texto.replace(/"/g, '""')}"` : texto;
  };

  const linhas = [colunas.join(',')];
  for (const p of results || []) {
    linhas.push(colunas.map(col => celula(p[col])).join(','));
  }

  // BOM para o Excel abrir os acentos corretamente
  return new Response('\uFEFF' + linhas.join('\r\n'), {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="produtos.csv"'
    }
  });
});

// Cadastros que deixam o pedido ambíguo (para revisão comercial)
app.get('/api/admin/produtos/conflitos-variacao', authMiddleware, async (c) => {
  const { results } = await c.env.DB.prepare('SELECT * FROM produtos WHERE ativo = 1 ORDER BY canal, nome, id').all<Produto>();
  return c.json({ sucesso: true, ...relatorioConflitosCatalogo(results || []) });
});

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

// Atualizar produto (edição rápida de preço/status ou edição completa)
app.patch('/api/admin/produtos/:id', authMiddleware, rbacMiddleware(['admin', 'operador']), async (c) => {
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
  if (body.nome !== undefined) updates.nome = body.nome;
  if (body.classe !== undefined) updates.classe = body.classe;
  if (body.recheio !== undefined) updates.recheio = body.recheio;
  if (body.massa !== undefined) updates.massa = body.massa;
  if (body.cobertura !== undefined) updates.cobertura = body.cobertura;
  if (body.unidade !== undefined) updates.unidade = body.unidade;
  if (body.tamanho !== undefined) updates.tamanho = body.tamanho;
  if (body.catalogo !== undefined) updates.catalogo = body.catalogo;
  if (body.canal !== undefined) updates.canal = body.canal;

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
    user?.id || null,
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

// Excluir produto
app.delete('/api/admin/produtos/:id', authMiddleware, rbacMiddleware(['admin', 'operador']), async (c) => {
  const idParam = c.req.param('id') || '';
  const id = parseInt(idParam, 10);

  if (isNaN(id)) {
    return c.json({ sucesso: false, erro: 'ID do produto inválido.' }, 400);
  }

  const produtoExistente = await buscarProdutoPorId(c.env.DB, id);
  if (!produtoExistente) {
    return c.json({ sucesso: false, erro: 'Produto não encontrado.' }, 404);
  }

  await removerProduto(c.env.DB, id);
  const user = c.get('user');
  await registrarLogAuditoria(
    c.env.DB,
    user?.id || null,
    'EXCLUIR_PRODUTO',
    'produtos',
    String(id),
    `Produto "${produtoExistente.nome}" excluído via painel`
  );

  return c.json({
    sucesso: true,
    mensagem: `Produto "${produtoExistente.nome}" excluído com sucesso.`
  });
});

// Reindexação manual e protegida de produtos existentes com normalização Unicode/NFD
app.post('/api/admin/produtos/reindexar', authMiddleware, rbacMiddleware(['admin']), async (c) => {
  try {
    const res = await reindexarProdutos(c.env.DB);
    const user = c.get('user');
    await registrarLogAuditoria(
      c.env.DB,
      user?.id || null,
      'REINDEXAR_PRODUTOS',
      'produtos',
      null,
      `Reindexação executada com sucesso: ${res.atualizados} de ${res.total} produtos normalizados`
    );
    return c.json({
      sucesso: true,
      mensagem: `Reindexação concluída: ${res.atualizados} produtos normalizados.`,
      ...res
    });
  } catch (err: any) {
    return c.json({ sucesso: false, erro: err.message || 'Falha ao reindexar produtos.' }, 500);
  }
});

// Criar novo produto com preenchimento automático das colunas normalizadas
app.post('/api/admin/produtos', authMiddleware, rbacMiddleware(['admin', 'operador']), async (c) => {
  const body = await c.req.json().catch(() => ({}));
  if (!body.nome || !body.preco) {
    return c.json({ sucesso: false, erro: 'Nome e preço são obrigatórios para cadastrar um produto.' }, 400);
  }
  try {
    const novoProduto = await criarProduto(c.env.DB, body);
    const user = c.get('user');
    await registrarLogAuditoria(
      c.env.DB,
      user.id,
      'CRIAR_PRODUTO',
      'produtos',
      String(novoProduto.id),
      `Produto ${novoProduto.nome} criado via painel administrativo`
    );
    return c.json({ sucesso: true, produto: novoProduto }, 201);
  } catch (err: any) {
    return c.json({ sucesso: false, erro: err.message || 'Falha ao cadastrar produto.' }, 400);
  }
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

function extrairGoogleDriveIdCatalogo(valor?: string): string | undefined {
  if (!valor || typeof valor !== 'string') return undefined;
  const raw = valor.trim().replace(/^["']+|["']+$/g, '').trim();
  if (!raw) return undefined;
  const matchD = raw.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (matchD?.[1]) return matchD[1];
  const matchId = raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (matchId?.[1]) return matchId[1];
  if (!raw.includes('/') && !raw.includes('http')) return raw;
  return undefined;
}

// Criar novo catálogo
app.post('/api/admin/catalogos', authMiddleware, rbacMiddleware(['admin', 'operador']), async (c) => {
  const body = await c.req.json().catch(() => ({}));
  let { chave, titulo, canal, nome_arquivo, google_drive_id, link_visualizacao, link_download, url_publica } = body;

  titulo = (titulo || '').trim();
  if (!titulo) {
    return c.json({ sucesso: false, erro: 'Título do catálogo é obrigatório.' }, 400);
  }

  canal = canal === 'Revenda' ? 'Revenda' : 'Cliente';

  // Gerar chave normalizada caso não fornecida
  chave = (chave || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '_');
  if (!chave) {
    const slug = titulo.toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '');
    chave = `${slug}_${canal.toLowerCase()}`;
  }

  // Verificar duplicidade de chave
  const existente = await obterCatalogoPorChaveDB(c.env.DB, chave);
  if (existente) {
    return c.json({ sucesso: false, erro: `Já existe um catálogo cadastrado com a chave "${chave}".` }, 400);
  }

  let safeFilename = (nome_arquivo || `Catalogo_${titulo.replace(/\s+/g, '_')}.pdf`).trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!safeFilename.toLowerCase().endsWith('.pdf')) {
    safeFilename += '.pdf';
  }

  const driveIdFinal =
    extrairGoogleDriveIdCatalogo(google_drive_id) ||
    extrairGoogleDriveIdCatalogo(url_publica) ||
    extrairGoogleDriveIdCatalogo(link_download) ||
    extrairGoogleDriveIdCatalogo(link_visualizacao);

  const driveDownloadUrl = driveIdFinal ? `https://drive.google.com/uc?export=download&id=${driveIdFinal}` : '';
  const driveViewUrl = driveIdFinal ? `https://drive.google.com/file/d/${driveIdFinal}/view?usp=drivesdk` : '';

  const baseUrl = (c.env.BASE_URL_MIDIA || '').replace(/\/+$/, '');
  const r2Key = `catalogos/${safeFilename}`;
  const urlPadrao = baseUrl ? `${baseUrl}/${r2Key}` : `/api/midia/${r2Key}`;
  const urlFinal = url_publica || link_download || driveDownloadUrl || urlPadrao;
  const linkDownFinal = link_download || driveDownloadUrl || urlFinal;
  const linkVisFinal = link_visualizacao || driveViewUrl || urlFinal;

  await criarCatalogoDB(c.env.DB, {
    chave,
    titulo,
    canal,
    nome_arquivo: safeFilename,
    google_drive_id: driveIdFinal,
    r2_object_key: r2Key,
    url_publica: urlFinal,
    link_download: linkDownFinal,
    link_visualizacao: linkVisFinal
  });

  const user = c.get('user');
  await registrarLogAuditoria(
    c.env.DB,
    user?.id || null,
    'CRIAR_CATALOGO',
    'catalogos_pdf',
    chave,
    `Catálogo "${titulo}" criado para o canal ${canal}`
  );

  const novoCatalogo = await obterCatalogoPorChaveDB(c.env.DB, chave);
  return c.json({
    sucesso: true,
    mensagem: `Catálogo "${titulo}" criado com sucesso!`,
    catalogo: novoCatalogo
  }, 201);
});

// Editar metadados do catálogo
app.put('/api/admin/catalogos/:chave', authMiddleware, rbacMiddleware(['admin', 'operador']), async (c) => {
  const chave = c.req.param('chave') || '';
  if (!chave) {
    return c.json({ sucesso: false, erro: 'Chave do catálogo é obrigatória.' }, 400);
  }

  const existente = await obterCatalogoPorChaveDB(c.env.DB, chave);
  if (!existente) {
    return c.json({ sucesso: false, erro: 'Catálogo não encontrado.' }, 404);
  }

  const body = await c.req.json().catch(() => ({}));
  const { titulo, canal, nome_arquivo, google_drive_id, link_visualizacao, link_download, url_publica } = body;

  let safeFilename = nome_arquivo ? nome_arquivo.trim().replace(/[^a-zA-Z0-9._-]/g, '_') : undefined;
  if (safeFilename && !safeFilename.toLowerCase().endsWith('.pdf')) {
    safeFilename += '.pdf';
  }

  const driveIdExplitico = extrairGoogleDriveIdCatalogo(google_drive_id);
  const driveIdInferido =
    driveIdExplitico ||
    extrairGoogleDriveIdCatalogo(url_publica) ||
    extrairGoogleDriveIdCatalogo(link_download) ||
    extrairGoogleDriveIdCatalogo(link_visualizacao);

  const linkVisFinal =
    link_visualizacao?.trim() ||
    (driveIdExplitico && !url_publica && !link_download
      ? `https://drive.google.com/file/d/${driveIdExplitico}/view?usp=drivesdk`
      : undefined);
  const linkDownFinal =
    link_download?.trim() ||
    (driveIdExplitico && !url_publica && !link_visualizacao
      ? `https://drive.google.com/uc?export=download&id=${driveIdExplitico}`
      : undefined);
  const urlPubFinal =
    url_publica?.trim() ||
    (driveIdExplitico && !link_download && !link_visualizacao
      ? `https://drive.google.com/uc?export=download&id=${driveIdExplitico}`
      : undefined);

  await editarCatalogoDB(c.env.DB, chave, {
    titulo: titulo?.trim(),
    canal: canal === 'Revenda' || canal === 'Cliente' ? canal : undefined,
    nome_arquivo: safeFilename,
    google_drive_id: driveIdInferido,
    link_visualizacao: linkVisFinal,
    link_download: linkDownFinal,
    url_publica: urlPubFinal
  });

  const user = c.get('user');
  await registrarLogAuditoria(
    c.env.DB,
    user?.id || null,
    'EDITAR_CATALOGO',
    'catalogos_pdf',
    chave,
    `Catálogo atualizado`
  );

  const catalogoAtualizado = await obterCatalogoPorChaveDB(c.env.DB, chave);
  return c.json({
    sucesso: true,
    mensagem: 'Catálogo atualizado com sucesso!',
    catalogo: catalogoAtualizado
  });
});

// Excluir catálogo
app.delete('/api/admin/catalogos/:chave', authMiddleware, rbacMiddleware(['admin', 'operador']), async (c) => {
  const chave = c.req.param('chave') || '';
  if (!chave) {
    return c.json({ sucesso: false, erro: 'Chave do catálogo é obrigatória.' }, 400);
  }

  const existente = await obterCatalogoPorChaveDB(c.env.DB, chave);
  if (!existente) {
    return c.json({ sucesso: false, erro: 'Catálogo não encontrado.' }, 404);
  }

  // Deletar do R2 se existir
  if (existente.r2_object_key && c.env.BUCKET_MIDIA) {
    try {
      await c.env.BUCKET_MIDIA.delete(existente.r2_object_key);
    } catch (err: any) {
      console.warn(`[R2] Falha ao excluir objeto ${existente.r2_object_key}:`, err?.message);
    }
  }

  await removerCatalogoDB(c.env.DB, chave);

  const user = c.get('user');
  await registrarLogAuditoria(
    c.env.DB,
    user?.id || null,
    'EXCLUIR_CATALOGO',
    'catalogos_pdf',
    chave,
    `Catálogo "${existente.titulo || chave}" excluído`
  );

  return c.json({
    sucesso: true,
    mensagem: `Catálogo "${existente.titulo || chave}" excluído com sucesso.`
  });
});

// Upload direto ou substituição de PDF para o Cloudflare R2
app.put('/api/admin/catalogos/:chave/upload', authMiddleware, rbacMiddleware(['admin', 'operador']), async (c) => {
  const chave = c.req.param('chave') || '';
  if (!chave) {
    return c.json({ sucesso: false, erro: 'Chave do catálogo é obrigatória.' }, 400);
  }

  const catDb = await obterCatalogoPorChaveDB(c.env.DB, chave);
  const catCanonico = CATALOGOS_CANONICOS[chave];

  if (!catDb && !catCanonico) {
    return c.json({
      sucesso: false,
      erro: `Catálogo não encontrado para a chave: "${chave}". Crie o catálogo antes de fazer o upload.`
    }, 404);
  }

  const titulo = catDb?.titulo || catCanonico?.titulo || chave;
  const canal = catDb?.canal || catCanonico?.canal || 'Cliente';

  // Obter nome de arquivo informado pelo frontend ou existente
  const rawFilename = c.req.query('filename') || c.req.header('x-filename') || catDb?.nome_arquivo || catCanonico?.nome_arquivo || `${chave}.pdf`;
  let safeFilename = decodeURIComponent(rawFilename).trim().replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!safeFilename.toLowerCase().endsWith('.pdf')) {
    safeFilename += '.pdf';
  }

  const r2Key = `catalogos/${safeFilename}`;

  let buffer: ArrayBuffer;
  try {
    buffer = await c.req.arrayBuffer();
  } catch (err: any) {
    return c.json({ sucesso: false, erro: `Falha ao ler binário do PDF: ${err.message}` }, 400);
  }

  if (!buffer || buffer.byteLength === 0) {
    return c.json({ sucesso: false, erro: 'Nenhum dado binário recebido no corpo da requisição.' }, 400);
  }

  const user = c.get('user');

  // Gravar no Bucket R2 se configurado
  if (c.env.BUCKET_MIDIA) {
    await c.env.BUCKET_MIDIA.put(r2Key, buffer, {
      httpMetadata: {
        contentType: 'application/pdf',
        contentDisposition: `inline; filename="${safeFilename}"`
      },
      customMetadata: {
        chave,
        titulo,
        canal,
        uploadPor: user?.id || 'admin',
        uploadEm: new Date().toISOString()
      }
    });
  }

  // URL pública canônica (domínio customizado ou rota do worker)
  const baseUrl = (c.env.BASE_URL_MIDIA || '').replace(/\/+$/, '');
  const urlPublica = baseUrl ? `${baseUrl}/${r2Key}` : `/api/midia/${r2Key}`;
  const tamanhoFormatado = `${(buffer.byteLength / 1024 / 1024).toFixed(2)} MB`;

  // Atualizar registro no D1
  if (catDb) {
    await atualizarCatalogoArquivoDB(c.env.DB, chave, {
      urlPublica,
      r2ObjectKey: r2Key,
      tamanhoBytes: buffer.byteLength,
      tamanhoFormatado,
      nomeArquivo: safeFilename
    });
  } else if (catCanonico) {
    await c.env.DB.prepare(`
      INSERT INTO catalogos_pdf (
        chave, titulo, canal, nome_arquivo, google_drive_id,
        link_download, link_visualizacao, r2_object_key,
        url_publica, tamanho_bytes, tamanho_formatado, atualizado_em
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
    `).bind(
      chave,
      catCanonico.titulo,
      catCanonico.canal,
      safeFilename,
      catCanonico.google_drive_id || null,
      urlPublica,
      catCanonico.drive_view_url || urlPublica,
      r2Key,
      urlPublica,
      buffer.byteLength,
      tamanhoFormatado
    ).run();
  }

  await registrarLogAuditoria(
    c.env.DB,
    user?.id || null,
    'UPLOAD_CATALOGO_R2',
    'catalogos_pdf',
    chave,
    `Upload de ${safeFilename} (${tamanhoFormatado})`
  );

  return c.json({
    sucesso: true,
    mensagem: `Arquivo do catálogo "${titulo}" atualizado com sucesso!`,
    chave,
    nome_arquivo: safeFilename,
    r2_object_key: r2Key,
    url_publica: urlPublica,
    tamanho_bytes: buffer.byteLength,
    tamanho_formatado: tamanhoFormatado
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
// 9.1. SINCRONIZAÇÃO ASSÍNCRONA COM CHATVOLT CRM
// =========================================================================
async function sincronizarChatvoltCliente(
  db: D1Database,
  apiKey: string | undefined,
  conversationId: string | undefined,
  cliente: { id: number; nome: string; telefone: string; endereco?: string; revenda_aprovada?: number }
): Promise<void> {
  if (!ehConversaChatvolt(conversationId)) return;
  // guarda a conversa: a aprovação/revogação de Revenda atualiza o canal dela
  await registrarConversaCliente(db, cliente.id, conversationId);
  if (!apiKey) return;

  const urlBase = 'https://api.chatvolt.ai';
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${apiKey}`
  };

  try {
    // 1. Gravar variáveis no Chatvolt
    const vars = [
      { varName: 'cliente_nome', varValue: cliente.nome },
      { varName: 'cliente_telefone', varValue: cliente.telefone },
      { varName: 'cliente_endereco', varValue: cliente.endereco || '' }
    ];

    // Canal padrão do cadastro: Revenda só com revenda_aprovada (PF ou PJ); o
    // resto = Cliente. Conversa sem canal recebe o padrão; a escolha de um
    // aprovado é mantida; Revenda de quem não é aprovado volta para Cliente.
    // Sem conseguir ler as variáveis, não grava.
    const existentes = await obterVariaveisChatvolt(conversationId, apiKey);
    if (Array.isArray(existentes)) {
      const aprovado = revendaAprovada(cliente);
      const atual = normalizarCanal(existentes.find(v => v.varName === 'canal')?.varValue);
      if (!atual) {
        vars.push({ varName: 'canal', varValue: aprovado ? 'Revenda' : 'Cliente' });
      } else if (atual === 'Revenda' && !aprovado) {
        vars.push({ varName: 'canal', varValue: 'Cliente' });
      }
    }

    await Promise.all(vars.map(v =>
      fetch(`${urlBase}/variables`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ conversationId, ...v })
      }).catch(err => console.error('Erro ao salvar variável Chatvolt:', err))
    ));

    // A consulta apenas sincroniza os dados do cliente.
    // A conversa só deve ir para "Cliente Cadastrado" depois que o Agente 1
    // definir o canal e chamar explicitamente "Encaminhar para Pedidos".
  } catch (err) {
    console.error('Falha na sincronização em background com Chatvolt:', err);
  }
}

// =========================================================================
// 9.2. GESTÃO DE CLIENTES (PAINEL ADMINISTRATIVO & ATENDIMENTO)
// =========================================================================
app.get('/api/admin/clientes', authMiddleware, async (c) => {
  const termo = c.req.query('termo') || '';
  const limite = parseInt(c.req.query('limite') || '50', 10);
  const offset = parseInt(c.req.query('offset') || '0', 10);
  const tipo = c.req.query('tipo') || '';
  const revenda = c.req.query('revenda') || '';
  const com_pedidos = ['1', 'true', 'sim'].includes(String(c.req.query('com_pedidos') || '').toLowerCase());

  const { total, clientes } = await listarClientes(c.env.DB, {
    termo,
    limite: Math.min(Math.max(limite || 50, 1), 200),
    offset: Math.max(offset || 0, 0),
    tipo,
    revenda,
    com_pedidos
  }, c.env.KV_CACHE);
  return c.json({ sucesso: true, total, clientes });
});

// Cards da tela de clientes: total, revendedores aprovados e clientes com pedido
app.get('/api/admin/clientes-resumo', authMiddleware, async (c) => {
  const resumo = await resumoClientes(c.env.DB, c.env.KV_CACHE);
  return c.json({ sucesso: true, ...resumo });
});

// Números que pediram pelo WhatsApp e não têm cadastro (atendidos como Cliente)
app.get('/api/admin/clientes-sem-cadastro', authMiddleware, async (c) => {
  const dias = parseInt(c.req.query('dias') || '30', 10) || 30;
  const conversas = await listarConversasSemCadastro(c.env.DB, dias);
  return c.json({ sucesso: true, total: conversas.length, conversas });
});

app.get('/api/admin/clientes/:id', authMiddleware, async (c) => {
  const id = parseInt(c.req.param('id') || '', 10);
  if (!id) return c.json({ sucesso: false, erro: 'ID inválido.' }, 400);

  const cliente = await buscarClientePorId(c.env.DB, id);
  if (!cliente) return c.json({ sucesso: false, erro: 'Cliente não encontrado.' }, 404);

  const extras = (await listarTelefonesExtras(c.env.DB, [id]))[id] || [];
  cliente.telefones_extras = extras;

  // Buscar pedidos relacionados ao cliente pelo sufixo do telefone principal e dos extras
  const sufixos = [cliente.telefone_sufixo8, ...extras.map(t => limparTelefone(t).slice(-8))].filter(Boolean) as string[];
  const porId = new Map<string, any>();
  for (const suf of Array.from(new Set(sufixos))) {
    for (const p of await listarPedidos(c.env.DB, { termo: suf })) porId.set(p.id_pedido, p);
  }
  const pedidos = Array.from(porId.values()).sort((a, b) => String(b.data_hora).localeCompare(String(a.data_hora)));

  return c.json({ sucesso: true, cliente, pedidos });
});

const comTelefonesExtras = async (db: D1Database, cliente: any) => {
  cliente.telefones_extras = (await listarTelefonesExtras(db, [cliente.id]))[cliente.id] || [];
  return cliente;
};

app.post('/api/admin/clientes', authMiddleware, async (c) => {
  const body = await c.req.json().catch(() => ({}));
  try {
    const { cliente, criado, atualizado } = await salvarOuAtualizarCliente(c.env.DB, body);
    const user = c.get('user');
    await registrarLogAuditoria(
      c.env.DB,
      user.id,
      criado ? 'CRIAR_CLIENTE' : 'ATUALIZAR_CLIENTE',
      'clientes',
      String(cliente.id),
      `Cliente ${cliente.nome} (${cliente.telefone}) ${criado ? 'cadastrado' : 'atualizado'}`
    );

    return c.json({ sucesso: true, cliente: await comTelefonesExtras(c.env.DB, cliente), criado, atualizado });
  } catch (err: any) {
    return c.json({ sucesso: false, erro: err.message || 'Erro ao cadastrar cliente.' }, 400);
  }
});

app.put('/api/admin/clientes/:id', authMiddleware, async (c) => {
  const id = parseInt(c.req.param('id') || '', 10);
  if (!id) return c.json({ sucesso: false, erro: 'ID inválido.' }, 400);

  const body = await c.req.json().catch(() => ({}));
  try {
    const { cliente, criado, atualizado } = await salvarOuAtualizarCliente(c.env.DB, { ...body, id });
    const user = c.get('user');
    await registrarLogAuditoria(
      c.env.DB,
      user.id,
      'EDITAR_CLIENTE',
      'clientes',
      String(cliente.id),
      `Cliente ${cliente.nome} atualizado via painel admin`
    );

    return c.json({ sucesso: true, cliente: await comTelefonesExtras(c.env.DB, cliente), criado, atualizado });
  } catch (err: any) {
    return c.json({ sucesso: false, erro: err.message || 'Erro ao atualizar cliente.' }, 400);
  }
});

// Aprovação/revogação do canal Revenda (preço de revenda = só admin)
app.patch('/api/admin/clientes/:id/revenda', authMiddleware, rbacMiddleware(['admin']), async (c) => {
  const id = parseInt(c.req.param('id') || '', 10);
  if (!id) return c.json({ sucesso: false, erro: 'ID inválido.' }, 400);

  const body = await c.req.json().catch(() => ({}));
  const valor = body.revenda_aprovada;
  const aprovada = valor === true || valor === 1 || valor === '1' || valor === 'true' ? true
    : valor === false || valor === 0 || valor === '0' || valor === 'false' ? false
    : null;
  if (aprovada === null) {
    return c.json({ sucesso: false, erro: 'Informe revenda_aprovada: true ou false.' }, 400);
  }

  const existente = await buscarClientePorId(c.env.DB, id);
  if (!existente) return c.json({ sucesso: false, erro: 'Cliente não encontrado.' }, 404);

  const observacao = String(body.observacao || '').trim();
  const user = c.get('user');
  const cliente = await definirRevendaAprovada(c.env.DB, id, aprovada, user.id, observacao);

  // Troca o canal da última conversa do cliente (ex.: a da triagem, que
  // ficou como Cliente) sem esperar a próxima consulta
  const conversa = cliente?.ultima_conversa_id;
  const canalConversa = aprovada ? 'Revenda' : 'Cliente';
  const conversaAtualizada = c.env.CHATVOLT_API_KEY && ehConversaChatvolt(conversa)
    ? await salvarVariavelChatvolt(conversa, 'canal', canalConversa, c.env.CHATVOLT_API_KEY)
    : false;
  await registrarLogAuditoria(
    c.env.DB,
    user.id,
    aprovada ? 'APROVAR_REVENDA' : 'REVOGAR_REVENDA',
    'clientes',
    String(id),
    `Revenda ${aprovada ? 'aprovada' : 'revogada'} para ${existente.nome} (${existente.tipo_pessoa || 'PF'})${observacao ? `: ${observacao}` : ''}`
  );

  return c.json({
    sucesso: true,
    revenda_aprovada: aprovada,
    mensagem: aprovada ? 'Cliente aprovado para o canal Revenda.' : 'Revenda revogada: o cliente passa a ser atendido como Cliente.',
    conversa_chatvolt: conversaAtualizada ? { conversationId: conversa, canal: canalConversa } : null,
    cliente: await comTelefonesExtras(c.env.DB, cliente)
  });
});

app.delete('/api/admin/clientes/:id', authMiddleware, rbacMiddleware(['admin']), async (c) => {
  const id = parseInt(c.req.param('id') || '', 10);
  if (!id) return c.json({ sucesso: false, erro: 'ID inválido.' }, 400);

  const removido = await excluirCliente(c.env.DB, id);
  if (!removido) return c.json({ sucesso: false, erro: 'Cliente não encontrado.' }, 404);

  const user = c.get('user');
  await registrarLogAuditoria(
    c.env.DB,
    user.id,
    'EXCLUIR_CLIENTE',
    'clientes',
    String(id),
    `Cliente ID ${id} excluído`
  );

  return c.json({ sucesso: true, mensagem: 'Cliente removido com sucesso.' });
});

// =========================================================================
// 10. MÉTRICAS E DASHBOARD STATS (COM CACHE EM MEMÓRIA & RANGE QUERY)
// =========================================================================
let cacheStatsMemoria: { data: any; expiraEm: number } | null = null;

app.get('/api/admin/dashboard/stats', authMiddleware, async (c) => {
  const agora = Date.now();
  // Se já calculou há menos de 25 segundos, devolve da RAM do Worker (0 leituras no D1)
  if (cacheStatsMemoria && cacheStatsMemoria.expiraEm > agora) {
    return c.json(cacheStatsMemoria.data);
  }

  const hoje = obterDataSaoPaulo().toISOString().split('T')[0];
  const inicioHoje = `${hoje} 00:00:00`;
  const fimHoje = `${hoje} 23:59:59`;

  // Contagem de pedidos por status
  const { results: statusCounts } = await c.env.DB.prepare(`
    SELECT status, COUNT(*) as count, SUM(total_final) as total_valor
    FROM pedidos
    GROUP BY status
  `).all<{ status: string; count: number; total_valor: number }>();

  // Pedidos hoje (usando range BETWEEN para aproveitar o índice B-tree sem full scan)
  const { results: hojeStats } = await c.env.DB.prepare(`
    SELECT COUNT(*) as count_hoje, COALESCE(SUM(total_final), 0) as total_hoje
    FROM pedidos
    WHERE data_hora BETWEEN ? AND ?
  `).bind(inicioHoje, fimHoje).all<{ count_hoje: number; total_hoje: number }>();

  // Carrinhos abertos e abandonados
  const { results: cartCounts } = await c.env.DB.prepare(`
    SELECT status, COUNT(*) as count, SUM(total_parcial) as total_parcial
    FROM carrinhos
    GROUP BY status
  `).all<{ status: string; count: number; total_parcial: number }>();

  // Status de atendimento atual (usando cache em memória de configurações)
  const configs = await listarConfiguracoes(c.env.DB);
  const statusLoja = calcularStatusAtendimento(
    configs['horarios_semana'] ? JSON.parse(configs['horarios_semana']) : undefined,
    configs['feriados'] ? JSON.parse(configs['feriados']) : undefined
  );

  const payload = {
    sucesso: true,
    pedidos_por_status: statusCounts || [],
    hoje: {
      pedidos: hojeStats?.[0]?.count_hoje || 0,
      faturamento: hojeStats?.[0]?.total_hoje || 0
    },
    carrinhos: cartCounts || [],
    status_loja: statusLoja
  };

  cacheStatsMemoria = { data: payload, expiraEm: agora + 25000 }; // 25s de TTL
  return c.json(payload);
});

// =========================================================================
// 11. ENDPOINTS PÚBLICOS E COMPATIBILIDADE CHATBOT (CHATVOLT)
// =========================================================================

// Busca de produtos para o Chatbot
const handleChatbotProdutos = async (c: any) => {
  let params: any = {};
  if (c.req.method === 'POST') {
    params = await c.req.json().catch(() => ({}));
  } else {
    params = c.req.query();
  }

  const termo = params.termo || params.q || params.busca || '';
  // chamada sem o que buscar (ex.: argumentos de outra ferramenta) não devolve
  // o catálogo inteiro: a IA tomaria a lista como resposta
  if (!String(termo).trim() && !params.catalogo && !params.classe) {
    return c.json({
      sucesso: false,
      codigo: 'BUSCA_VAZIA',
      total: 0,
      produtos: [],
      mensagem: 'Nenhum produto foi buscado: o campo "q" veio vazio. Chame Buscar Produtos de novo com o nome ou sabor do produto no "q". Não responda ao cliente com base nesta chamada.'
    });
  }
  const identificacao = identificacaoDaRequisicao(params);
  // revendedor aprovado não recebe lista de produtos: vai direto para a equipe
  const revendaEquipe = await passarRevendaParaEquipe(
    c, { conversationId: identificacao.conversationId || c.req.header('conversationId') || '', telefone: identificacao.telefone }, 'busca de produtos'
  );
  if (revendaEquipe) return c.json({ ...revendaEquipe, total: 0, produtos: [] });
  const autorizacao = await verificarAutorizacaoRevenda(c.env.DB, {
    ...identificacao,
    canal: await canalDaChamada(c.env.DB, { ...identificacao, canal: params.canal })
  });
  if (!autorizacao.ok) {
    return c.json({ ...autorizacao.resposta, total: 0, produtos: [] });
  }
  const canal = autorizacao.canal || 'Cliente';
  const catalogo = params.catalogo || '';
  const classe = params.classe || '';
  const tamanho = params.tamanho || '';

  const { total, produtos } = await buscarProdutos(c.env.DB, {
    termo,
    canal,
    catalogo,
    classe,
    tamanho,
    ativo: 1,
    limite: 20
  });

  const recomendacao = obterRecomendacaoSazonal();

  // Monte Seu Presente: o total = produtos escolhidos + embalagem, então
  // devolve as embalagens (preço fixo) para o agente montar a estimativa
  let embalagensDisponiveis: any[] | undefined;
  if (produtos.some(p => p.tipo_personalizado === 'linha_presente_personalizada')) {
    const { results } = await c.env.DB.prepare(`
      SELECT id, nome, preco, preco_numerico FROM produtos
      WHERE canal = 'Cliente' AND ativo = 1 AND nome LIKE 'Embalagem -%'
      ORDER BY id
    `).all();
    embalagensDisponiveis = results || [];
  }

  return c.json({
    sucesso: true,
    total,
    produtos: produtos.map(apresentarProduto),
    ...(embalagensDisponiveis ? {
      embalagens_disponiveis: embalagensDisponiveis,
      mensagem_agente_monte_seu_presente: 'Monte Seu Presente: o valor é estimado (produtos escolhidos + embalagem). Pergunte a embalagem e os produtos, adicione cada um ao carrinho e informe que o valor final será confirmado pela equipe comercial.'
    } : {}),
    paginacao: {
      total_itens: total,
      total_paginas: Math.ceil(total / 20) || 1,
      pagina_atual: 1,
      itens_por_pagina: 20,
      tem_proxima_pagina: total > 20,
      tem_pagina_anterior: false
    },
    filtros_aplicados: {
      canal: canal.toLowerCase(),
      catalogo: catalogo ? catalogo.toLowerCase() : 'todos',
      tamanho: tamanho ? tamanho.toLowerCase() : undefined,
      busca_global: termo
    },
    recomendacao_sazonal: recomendacao
  });
};

app.all('/api/chatbot/produtos', handleChatbotProdutos);
app.all('/api/chatbot/buscar-produtos', handleChatbotProdutos);

const ETAPA_FECHAR_CONSULTOR_PADRAO = 'cmwf8p4wj079r9cr7rd3jt3h6';
const ETAPA_CONSULTAR_CLIENTE_PADRAO = 'cmt1oty8s01yd10iarjl17w9d';
const LIMITE_LEITURA_CHATVOLT_MS = 4000;
const MENSAGEM_FECHADO_PELO_CONSULTOR =
  'O pedido foi finalizado pelo consultor, o espelho do pedido já foi enviado como pdf na conversa, tire duvidas do pedido realizado, caso o cliente queira fazer um novo pedido adicione no carrinho os novos produtos';

const verificarCadastroCompleto = (cli: any): boolean => {
  if (!cli) return false;
  if (cli.endereco_pendente) return false;
  if (!cli.nome || !cli.telefone) return false;
  const temEndereco = Boolean((cli.cep && cli.numero) || cli.endereco);
  const tp = String(cli.tipo_pessoa || '').toUpperCase();
  if (tp === 'PF') {
    return !!(cli.cpf || cli.documento) && !!cli.email && !!cli.data_nascimento && temEndereco;
  }
  if (tp === 'PJ') {
    return !!(cli.cnpj || cli.documento) && !!cli.email && temEndereco;
  }
  return temEndereco;
};

const ehFechadoPeloConsultor = (carrinho: any): boolean =>
  Boolean(carrinho && Number(carrinho.fechado_pelo_consultor) === 1);

const respostaFechadoPeloConsultor = () => ({
  sucesso: true,
  codigo: 'FECHADO_PELO_CONSULTOR',
  fechado_pelo_consultor: true,
  mensagem: MENSAGEM_FECHADO_PELO_CONSULTOR
});

// Webhook Chatvolt: ao entrar na etapa do consultor (cmwf8p4wj079r9cr7rd3jt3h6),
// fecha automaticamente o carrinho da conversa independentemente de campos faltando
// e marca a flag fechado_pelo_consultor = 1.
app.post('/api/webhooks/chatvolt/fechar-carrinho', async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const eventType = String(body.eventType || '').trim();
  const stepId = String(body.stepId || body.step_id || '').trim();
  const stepName = String(body.stepName || body.step_name || '').trim();
  const conversationId = String(body.conversationId || body.conversation_id || '').trim();
  const etapaEsperada = (c.env.CHATVOLT_ETAPA_FECHAR_CONSULTOR || ETAPA_FECHAR_CONSULTOR_PADRAO).trim();

  if (eventType && eventType !== 'STEP_ENTERED') {
    return c.json({
      sucesso: true,
      ignorado: true,
      motivo: `Evento "${eventType}" ignorado (esperado STEP_ENTERED).`
    });
  }

  if (!stepId || stepId !== etapaEsperada) {
    return c.json({
      sucesso: true,
      ignorado: true,
      motivo: 'Etapa diferente da etapa configurada para fechamento pelo consultor.',
      stepId: stepId || null,
      stepId_esperado: etapaEsperada
    });
  }

  if (!conversationId) {
    return c.json({
      sucesso: false,
      erro: 'conversationId é obrigatório no payload do webhook.'
    }, 400);
  }

  const carrinhoAntes = await obterCarrinho(c.env.DB, conversationId);
  const jaEstavaFechado = ehFechadoPeloConsultor(carrinhoAntes);

  await fecharCarrinhoPeloConsultor(c.env.DB, {
    chave: conversationId,
    conversation_id: conversationId,
    cliente: String(body.userName || '').trim() || undefined,
    telefone: String(body.userPhoneNumber || '').trim() || undefined
  });

  await registrarLogAuditoria(
    c.env.DB,
    null,
    'FECHAR_CARRINHO_WEBHOOK_CONSULTOR',
    'carrinhos',
    conversationId,
    `Carrinho fechado automaticamente via webhook Chatvolt (etapa ${stepId}${stepName ? ` - ${stepName}` : ''}).`
  );

  return c.json({
    sucesso: true,
    mensagem: 'Carrinho fechado automaticamente pelo consultor com sucesso.',
    conversationId,
    stepId,
    fechado_pelo_consultor: true,
    ja_estava_fechado: jaEstavaFechado
  });
});

// Webhook Chatvolt: ao entrar na etapa de início/consulta (cmt1oty8s01yd10iarjl17w9d),
// consulta o cliente daquela conversa (por telefone, carrinho, última conversa, KV ou Chatvolt)
// e sincroniza as variáveis da conversa.
const handleWebhookConsultarCliente = async (c: any) => {
  let body: any = {};
  if (c.req.method === 'POST') {
    body = await c.req.json().catch(() => ({}));
  } else {
    body = c.req.query();
  }

  const eventType = String(body.eventType || body.event_type || '').trim();
  const stepId = String(body.stepId || body.step_id || '').trim();
  const stepName = String(body.stepName || body.step_name || '').trim();
  const conversationId = String(body.conversationId || body.conversation_id || c.req.header('conversationId') || '').trim();
  const userPhoneNumber = String(body.userPhoneNumber || body.user_phone_number || body.telefone || body.phone || '').trim();
  const userName = String(body.userName || body.user_name || body.nome || body.name || '').trim();
  const etapaEsperada = (c.env.CHATVOLT_ETAPA_CONSULTAR_CLIENTE || ETAPA_CONSULTAR_CLIENTE_PADRAO).trim();

  if (eventType && eventType !== 'STEP_ENTERED') {
    return c.json({
      sucesso: true,
      ignorado: true,
      motivo: `Evento "${eventType}" ignorado (esperado STEP_ENTERED).`
    });
  }

  if (stepId && stepId !== etapaEsperada) {
    return c.json({
      sucesso: true,
      ignorado: true,
      motivo: 'Etapa diferente da etapa configurada para consulta de cliente.',
      stepId,
      stepId_esperado: etapaEsperada
    });
  }

  if (!conversationId && !userPhoneNumber && !userName) {
    return c.json({
      sucesso: false,
      erro: 'conversationId, userPhoneNumber ou userName é obrigatório no payload do webhook.'
    }, 400);
  }

  let cliente: any = null;
  let telefoneConsultado = userPhoneNumber;
  let metodoBusca = '';

  // 1. Busca por telefone enviado diretamente no payload
  if (userPhoneNumber && /\d/.test(userPhoneNumber)) {
    cliente = await buscarClientePorTelefone(c.env.DB, userPhoneNumber);
    if (cliente) {
      metodoBusca = 'telefone_payload';
    }
  }

  // 2. Se não achou e tem conversationId, tenta pelo carrinho ativo/recente da conversa
  let carrinho: any = null;
  if (conversationId) {
    try {
      carrinho = await obterCarrinho(c.env.DB, conversationId);
      if (!cliente && carrinho?.telefone && /\d/.test(carrinho.telefone)) {
        telefoneConsultado = carrinho.telefone;
        cliente = await buscarClientePorTelefone(c.env.DB, carrinho.telefone);
        if (cliente) {
          metodoBusca = 'telefone_carrinho';
        }
      }
    } catch (err) {
      console.error('[Webhook Cliente] Erro ao obter carrinho:', err);
    }
  }

  // 3. Se não achou e tem conversationId, tenta por cliente com ultima_conversa_id = conversationId
  if (!cliente && conversationId) {
    try {
      cliente = await c.env.DB.prepare('SELECT * FROM clientes WHERE ultima_conversa_id = ? ORDER BY id DESC LIMIT 1')
        .bind(conversationId)
        .first();
      if (cliente) {
        metodoBusca = 'ultima_conversa_id';
      }
    } catch (err) {
      console.error('[Webhook Cliente] Erro ao buscar por ultima_conversa_id:', err);
    }
  }

  // 4. Se não achou e tem conversationId, tenta buscar telefone no KV_CACHE
  if (!cliente && conversationId && c.env.KV_CACHE) {
    try {
      const telKv = await c.env.KV_CACHE.get(`telefone_conversa:${conversationId}`);
      if (telKv && /\d/.test(telKv)) {
        telefoneConsultado = telKv;
        cliente = await buscarClientePorTelefone(c.env.DB, telKv);
        if (cliente) {
          metodoBusca = 'telefone_kv';
        }
      }
    } catch (err) {
      console.error('[Webhook Cliente] Erro ao ler KV_CACHE:', err);
    }
  }

  // 5. Se não achou e é conversa Chatvolt com API key, busca telefone na API da Chatvolt
  if (!cliente && conversationId && ehConversaChatvolt(conversationId) && c.env.CHATVOLT_API_KEY) {
    try {
      const telChatvolt = await obterTelefoneConversaChatvolt(conversationId, c.env.CHATVOLT_API_KEY, LIMITE_LEITURA_CHATVOLT_MS);
      if (telChatvolt && /\d/.test(telChatvolt)) {
        telefoneConsultado = telChatvolt;
        cliente = await buscarClientePorTelefone(c.env.DB, telChatvolt);
        if (cliente) {
          metodoBusca = 'telefone_chatvolt_api';
        }
      }
    } catch (err) {
      console.error('[Webhook Cliente] Erro ao obter telefone no Chatvolt:', err);
    }
  }

  // 6. Por nome, só quando não há telefone nenhum: com telefone, contato sem cadastro é cliente
  // sem cadastro. 30/11: "Carol" (sem cadastro neste número) pegou o cadastro de outra Carolina
  // e gravou o telefone e o nome dela nas variáveis da conversa
  const nomeBusca = userName || carrinho?.cliente || '';
  if (!cliente && nomeBusca && !/\d{8}/.test(String(telefoneConsultado || '').replace(/\D/g, ''))) {
    try {
      const encontrados = await buscarClientePorNome(c.env.DB, nomeBusca);
      if (encontrados && encontrados.length > 0) {
        cliente = encontrados[0];
        metodoBusca = 'nome';
      }
    } catch (err) {
      console.error('[Webhook Cliente] Erro ao buscar por nome:', err);
    }
  }

  // Telefones extras
  if (cliente && cliente.id) {
    try {
      const extrasMap = await listarTelefonesExtras(c.env.DB, [cliente.id]);
      if (extrasMap[cliente.id]) {
        cliente.telefones_extras = extrasMap[cliente.id];
      }
    } catch (err) {
      console.error('[Webhook Cliente] Erro ao listar telefones extras:', err);
    }
  }

  // Sincronização em background com Chatvolt se o cliente foi localizado (nunca por nome: pode ser
  // outra pessoa, e o canal dela iria para a conversa)
  if (conversationId && cliente && metodoBusca !== 'nome') {
    if (c.executionCtx) {
      c.executionCtx.waitUntil(sincronizarChatvoltCliente(c.env.DB, c.env.CHATVOLT_API_KEY, conversationId, cliente));
    } else {
      sincronizarChatvoltCliente(c.env.DB, c.env.CHATVOLT_API_KEY, conversationId, cliente).catch(() => {});
    }
  }

  const existe = Boolean(cliente);
  const aprovado = existe ? revendaAprovada(cliente) : false;
  const canalPadrao = aprovado ? 'Revenda' : 'Cliente';
  const cadastroCompleto = verificarCadastroCompleto(cliente);
  // conversa de revendedor aprovado entrando no Início vai direto para a equipe
  // (só cliente achado pelo telefone ou pela própria conversa; nunca pelo nome)
  let revendaEquipe: Record<string, any> | null = null;
  if (aprovado && conversationId && metodoBusca !== 'nome') {
    revendaEquipe = await passarRevendaParaEquipe(c, { conversationId, cliente }, 'etapa Início');
  }

  const resumoCarrinhoInfo = carrinho ? {
    tem_carrinho: true,
    status: carrinho.status || 'aberto',
    fechado_pelo_consultor: ehFechadoPeloConsultor(carrinho),
    total_itens: Array.isArray(carrinho.itens) ? carrinho.itens.length : 0,
    valor_total: Array.isArray(carrinho.itens) ? totalItens(carrinho.itens) : 0,
    ultima_atualizacao: carrinho.ultima_atualizacao || null
  } : {
    tem_carrinho: false
  };

  return c.json({
    sucesso: true,
    existe,
    encontrado: existe,
    mensagem: existe
      ? `Cliente ${cliente.nome} encontrado com sucesso.`
      : 'Cliente não encontrado na base de dados.',
    conversationId: conversationId || null,
    stepId: stepId || null,
    stepName: stepName || null,
    telefone_consultado: telefoneConsultado || null,
    metodo_busca: metodoBusca || null,
    cliente: cliente || null,
    // Atalhos para mapeamento direto no Chatvolt
    cliente_id: cliente?.id || null,
    cliente_nome: cliente?.nome || null,
    cliente_telefone: cliente?.telefone || null,
    cliente_tipo_pessoa: cliente?.tipo_pessoa || null,
    cliente_documento: cliente?.documento || cliente?.cpf || cliente?.cnpj || null,
    cliente_cpf: cliente?.cpf || null,
    cliente_cnpj: cliente?.cnpj || null,
    cliente_email: cliente?.email || null,
    cliente_endereco: cliente?.endereco || null,
    cliente_cep: cliente?.cep || null,
    cliente_logradouro: cliente?.logradouro || null,
    cliente_numero: cliente?.numero || null,
    cliente_complemento: cliente?.complemento || null,
    cliente_bairro: cliente?.bairro || null,
    cliente_cidade: cliente?.cidade || null,
    cliente_uf: cliente?.uf || null,
    revenda_aprovada: aprovado,
    canal_padrao: canalPadrao,
    cadastro_completo: cadastroCompleto,
    carrinho: resumoCarrinhoInfo,
    ...(revendaEquipe ? { encaminhado_para_equipe: true, codigo: 'REVENDA_ATENDIMENTO_HUMANO' } : {})
  });
};

app.post('/api/webhooks/chatvolt/consultar-cliente', handleWebhookConsultarCliente);
app.get('/api/webhooks/chatvolt/consultar-cliente', handleWebhookConsultarCliente);
app.post('/api/webhooks/chatvolt/cliente', handleWebhookConsultarCliente);
app.get('/api/webhooks/chatvolt/cliente', handleWebhookConsultarCliente);

// Consulta e gestão de Carrinho para o Chatbot
const handleChatbotCarrinho = async (c: any) => {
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
  if (ehFechadoPeloConsultor(carrinho)) {
    return c.json(respostaFechadoPeloConsultor());
  }

  const atendimento = calcularStatusAtendimento();
  let itensCarrinho: any[] = [];
  try { itensCarrinho = JSON.parse(carrinho?.itens_json || '[]'); } catch {}

  return c.json({
    sucesso: true,
    chave,
    carrinho: carrinho ? {
      ...carrinho,
      itens: itensCarrinho.map(i => ({ ...i, ...camposPreco(i) })),
      itens_count: itensCarrinho.length,
      ...resumoPrecoItens(itensCarrinho),
      ...avisoHorarioEntrega(carrinho.retirada_ou_entrega, carrinho.horario_entrega, carrinho.periodo_entrega),
      ...horarioInvalidoDoCarrinho(carrinho)
    } : {
      chave,
      itens: [],
      total_parcial: 0.0,
      itens_count: 0,
      status: 'aberto'
    },
    atendimento
  });
};

// Data e horário já gravados que o fechamento vai recusar (entrega às 19:00, domingo):
// o agente vê ao consultar o carrinho e resolve antes do resumo, não só no fechamento
function horarioInvalidoDoCarrinho(carrinho: any) {
  const temQuando = carrinho.horario_entrega || (ehEntrega(carrinho.retirada_ou_entrega) && carrinho.periodo_entrega);
  if (!carrinho.data_encomenda || !temQuando) return {};
  const v = validarDataHorarioPedido({
    data_encomenda: carrinho.data_encomenda,
    retirada_ou_entrega: carrinho.retirada_ou_entrega,
    periodo_entrega: carrinho.periodo_entrega,
    horario_entrega: carrinho.horario_entrega
  });
  return v.valido ? {} : { horario_invalido: { codigo: v.codigo, mensagem: v.mensagem, atendimento_humano: !!v.atendimento_humano } };
}

app.all('/api/chatbot/carrinho', handleChatbotCarrinho);
app.all('/api/chatbot/consultar-carrinho', handleChatbotCarrinho);

// Log estruturado (sem dados pessoais): rota, conversa, código de negócio e tempo
const logChatbot = (rota: string, conversationId: string, codigo: string, httpStatus: number, inicio: number) => {
  console.log(JSON.stringify({ route: rota, conversationId, codigo, httpStatus, elapsedMs: Date.now() - inicio }));
};

// Completa nome/endereço do carrinho pelo cadastro de clientes (telefone)
const completarCliente = async (db: D1Database, body: any, carrinhoAtual: any, chave: string) => {
  let cliente = body.cliente || carrinhoAtual?.cliente || '';
  let endereco = body.endereco || carrinhoAtual?.endereco || '';
  const telConsulta = body.telefone || carrinhoAtual?.telefone || chave;
  if ((!cliente || !endereco) && telConsulta) {
    const cliDb = await buscarClientePorTelefone(db, telConsulta);
    if (cliDb) {
      if (!cliente) cliente = cliDb.nome;
      if (!endereco) endereco = cliDb.endereco;
    }
  }
  return { cliente, endereco };
};

// Carrinho como o chatbot recebe nas respostas de item/lote
const resumoCarrinho = (chave: string, canal: string, itens: any[], dados: any, carrinhoAtual: any) => {
  const carrinhoAnterior =
    carrinhoAtual && carrinhoAtual.status !== 'convertido' && !ehFechadoPeloConsultor(carrinhoAtual)
      ? carrinhoAtual
      : null;
  const retiradaOuEntrega = dados.retirada_ou_entrega || carrinhoAnterior?.retirada_ou_entrega || '';
  const horarioEntrega = dados.horario_entrega || carrinhoAnterior?.horario_entrega || '';
  const periodoEntrega = dados.periodo_entrega || carrinhoAnterior?.periodo_entrega || '';
  return {
    chave,
    canal,
    itens: itens.map(i => ({ ...i, ...camposPreco(i) })),
    total_parcial: totalItens(itens),
    itens_count: itens.length,
    ...resumoPrecoItens(itens),
    data_encomenda: dados.data_encomenda || carrinhoAnterior?.data_encomenda || '',
    retirada_ou_entrega: retiradaOuEntrega,
    loja: dados.loja || carrinhoAnterior?.loja || '',
    periodo_entrega: periodoEntrega,
    horario_entrega: horarioEntrega,
    ...avisoHorarioEntrega(retiradaOuEntrega, horarioEntrega, periodoEntrega)
  };
};

// Adicionar Item no Carrinho (um item por chamada; o lote fica em /carrinho/adicionar-lote).
// Mesmas regras do lote: produto e preço sempre do catálogo, tamanho/variação e
// peso obrigatórios quando o produto pede. sourceMessageId é opcional aqui.
const STATUS_LEGADO_ITEM: Record<string, number> = { QUANTIDADE_INVALIDA: 400 };

const handleChatbotAdicionarItem = async (c: any) => {
  const body = await c.req.json().catch(() => ({}));
  const chave = body.conversationId || body.conversation_id || body.telefone || body.chave || '';

  if (!chave) {
    return c.json({ sucesso: false, erro: 'conversationId ou telefone é obrigatório.' }, 400);
  }

  if (!parseQuantidadeItem(body.quantidade).valida) {
    return c.json({
      sucesso: false,
      codigo: 'QUANTIDADE_INVALIDA',
      erro: 'Quantidade inválida. Informe um valor maior que zero (ex: 1, 0.5, 2.5).'
    }, 400);
  }

  const modo = body.modo_atualizacao === 'substituir' ? 'substituir' : 'somar';
  const dados = dadosEncomendaDoCorpo(body);

  // se a chamada já traz data, período e horário, não aceita combinação inválida
  if (dados.data_encomenda && dados.periodo_entrega && dados.horario_entrega) {
    const valHorario = validarDataHorarioPedido(dados);
    if (!valHorario.valido) {
      return c.json({
        sucesso: false,
        codigo: valHorario.codigo,
        atendimento_humano: !!valHorario.atendimento_humano,
        erro: valHorario.erro || valHorario.mensagem,
        mensagem: valHorario.mensagem
      });
    }
  }

  const carrinhoAtual = await obterCarrinho(c.env.DB, chave);
  const canal = conferirCanal(await canalDaChamada(c.env.DB, body, carrinhoAtual), carrinhoAtual);
  if (typeof canal !== 'string') {
    return c.json({ ...canal, erro: canal.mensagem });
  }
  const autorizacao = await verificarAutorizacaoRevenda(c.env.DB, {
    telefone: body.telefone || carrinhoAtual?.telefone || '',
    canal
  });
  if (!autorizacao.ok) return c.json(autorizacao.resposta);

  const conversationId = body.conversationId || body.conversation_id || chave;
  const origem = await idMensagemOrigem(body);
  if (origem) {
    const anterior = await obterOperacao(c.env.DB, conversationId, origem, 'adicionar_item');
    if (anterior) return c.json(respostaDuplicada(anterior));
  }

  const r = await resolverItem(c.env.DB, canal, body, novoContextoCatalogo(), false);
  if (!r.ok) {
    const qtd = parseQuantidadeItem(body.quantidade);
    return c.json({
      sucesso: false,
      ...r.pendencia,
      item: r.pendencia.item || body.nome || body.produto || '',
      quantidade: qtd.valida && qtd.informada ? qtd.valor : null,
      erro: r.pendencia.mensagem
    }, STATUS_LEGADO_ITEM[r.pendencia.codigo] || 200);
  }

  const itens = mesclarItens(itensDoCarrinho(carrinhoAtual), [r.item], modo);
  const { cliente, endereco } = await completarCliente(c.env.DB, body, carrinhoAtual, chave);
  const aviso = avisoProduto(r.produto);

  const resposta = {
    sucesso: true,
    mensagem: 'Item adicionado/atualizado no carrinho com sucesso!',
    carrinho: resumoCarrinho(chave, canal, itens, dados, carrinhoAtual),
    // classificação de preço do produto que acabou de entrar
    ...camposPreco(r.produto),
    ...(aviso?.codigo === 'PRODUTO_PERSONALIZADO' ? {
      personalizado: true,
      codigo: aviso.codigo,
      tipo_personalizado: aviso.tipo_personalizado,
      precisa_atendimento_humano: true,
      mensagem_agente: aviso.mensagem_agente
    } : {})
  };

  const salvar = stmtSalvarCarrinho(c.env.DB, {
    chave,
    conversation_id: conversationId,
    telefone: body.telefone || carrinhoAtual?.telefone || '',
    cliente,
    endereco,
    itens_json: JSON.stringify(itens),
    total_parcial: totalItens(itens),
    ...dados,
    canal,
    status: 'aberto'
  });

  if (!origem) {
    await salvar.run();
  } else {
    try {
      await c.env.DB.batch([salvar, stmtRegistrarOperacao(c.env.DB, conversationId, origem, 'adicionar_item', body.requestId || '', resposta)]);
    } catch (e) {
      if (!ehViolacaoUnica(e)) throw e;
      return c.json(respostaDuplicada(await obterOperacao(c.env.DB, conversationId, origem, 'adicionar_item')));
    }
  }

  return c.json({ ...resposta, atendimento: calcularStatusAtendimento() });
};

app.post('/api/chatbot/carrinho/item', handleChatbotAdicionarItem);
app.all('/api/chatbot/adicionar-item', handleChatbotAdicionarItem);
app.all('/api/chatbot/adicionar-carrinho', handleChatbotAdicionarItem);

// Itens em lote: validar-lote só confere (não grava nada); adicionar-lote valida
// de novo e grava a lista inteira numa transação junto com o registro de
// idempotência. Qualquer pendência = nenhum item entra no carrinho.
const handleChatbotLote = (gravar: boolean) => async (c: any) => {
  const inicioMs = Date.now();
  const rota = gravar ? '/api/chatbot/carrinho/adicionar-lote' : '/api/chatbot/carrinho/validar-lote';
  const body = await c.req.json().catch(() => ({}));
  const conversationId = String(body.conversationId || body.conversation_id || '').trim();
  if (!conversationId) {
    return c.json({ sucesso: false, codigo: 'CONVERSATION_ID_OBRIGATORIO', mensagem: 'conversationId é obrigatório.' }, 400);
  }

  let origem = '';
  const requestId = String(body.requestId || body.request_id || '').trim();
  if (gravar) {
    origem = await idMensagemOrigem(body);
    if (!origem) {
      return c.json({ sucesso: false, codigo: 'SOURCE_MESSAGE_ID_OBRIGATORIO', mensagem: 'sourceMessageId (ou sourceMessageIds) é obrigatório.' }, 400);
    }
    if (!requestId) {
      return c.json({ sucesso: false, codigo: 'REQUEST_ID_OBRIGATORIO', mensagem: 'requestId é obrigatório.' }, 400);
    }
    const anterior = await obterOperacao(c.env.DB, conversationId, origem, 'adicionar_lote');
    if (anterior) {
      logChatbot(rota, conversationId, 'DUPLICADO', 200, inicioMs);
      return c.json(respostaDuplicada(anterior));
    }
  }

  const carrinhoAtual = await obterCarrinho(c.env.DB, conversationId);
  body.canal = await canalDaChamada(c.env.DB, body, carrinhoAtual);
  const autorizacao = await verificarAutorizacaoRevenda(c.env.DB, {
    telefone: body.telefone || carrinhoAtual?.telefone || '',
    canal: body.canal
  });
  if (!autorizacao.ok) {
    logChatbot(rota, conversationId, autorizacao.resposta.codigo, 200, inicioMs);
    return c.json(autorizacao.resposta);
  }
  const validacao = await validarLote(c.env.DB, body, carrinhoAtual);
  if (!validacao.ok) {
    logChatbot(rota, conversationId, validacao.resposta.codigo, 200, inicioMs);
    return c.json(validacao.resposta);
  }

  const { canal, itens: novos, modos, avisos, dados } = validacao;
  if (!gravar) {
    // o que adicionar-lote faria com cada item no carrinho atual (adicionado/somado/substituido)
    const { operacoes: previstas } = aplicarItens(itensDoCarrinho(carrinhoAtual), novos, modos);
    logChatbot(rota, conversationId, 'LOTE_VALIDO', 200, inicioMs);
    return c.json({
      sucesso: true,
      codigo: 'LOTE_VALIDO',
      mensagem: 'Todos os itens são válidos. Nada foi gravado.',
      canal,
      itens: novos.map((i, idx) => ({ ...i, ...camposPreco(i), operacao: previstas[idx] })),
      total_lote: totalItens(novos),
      ...resumoPrecoItens(novos),
      avisos
    });
  }

  const { itens, operacoes } = aplicarItens(itensDoCarrinho(carrinhoAtual), novos, modos);
  const { cliente, endereco } = await completarCliente(c.env.DB, body, carrinhoAtual, conversationId);
  const contagem = (op: string) => operacoes.filter(o => o === op).length;
  const partes = [
    [contagem('adicionado'), 'adicionado(s)'],
    [contagem('somado'), 'somado(s) ao que já havia'],
    [contagem('substituido'), 'com quantidade substituída']
  ].filter(([n]) => n).map(([n, texto]) => `${n} ${texto}`);
  const resposta = {
    sucesso: true,
    codigo: 'ITENS_ADICIONADOS',
    mensagem: operacoes.every(o => o === 'adicionado')
      ? `${novos.length} ${novos.length === 1 ? 'item adicionado' : 'itens adicionados'} ao carrinho.`
      : `Carrinho atualizado: ${partes.join(', ')}.`,
    sourceMessageId: origem,
    requestId,
    itens_adicionados: novos.map((i, idx) => ({ ...i, ...camposPreco(i), operacao: operacoes[idx] })),
    avisos,
    carrinho: resumoCarrinho(conversationId, canal, itens, dados, carrinhoAtual)
  };

  try {
    await c.env.DB.batch([
      stmtSalvarCarrinho(c.env.DB, {
        chave: conversationId,
        conversation_id: conversationId,
        telefone: body.telefone || carrinhoAtual?.telefone || '',
        cliente,
        endereco,
        itens_json: JSON.stringify(itens),
        total_parcial: totalItens(itens),
        ...dados,
        canal,
        status: 'aberto'
      }),
      stmtRegistrarOperacao(c.env.DB, conversationId, origem, 'adicionar_lote', requestId, resposta)
    ]);
  } catch (e) {
    if (!ehViolacaoUnica(e)) throw e;
    // outra chamada igual gravou primeiro: esta foi desfeita inteira
    logChatbot(rota, conversationId, 'DUPLICADO', 200, inicioMs);
    return c.json(respostaDuplicada(await obterOperacao(c.env.DB, conversationId, origem, 'adicionar_lote')));
  }

  logChatbot(rota, conversationId, 'ITENS_ADICIONADOS', 200, inicioMs);
  return c.json({ ...resposta, atendimento: calcularStatusAtendimento() });
};

app.post('/api/chatbot/carrinho/validar-lote', handleChatbotLote(false));
app.post('/api/chatbot/carrinho/validar-itens', handleChatbotLote(false));
app.post('/api/chatbot/carrinho/adicionar-lote', handleChatbotLote(true));
app.post('/api/chatbot/carrinho/itens', handleChatbotLote(true));

// Remover Item do Carrinho
const handleChatbotRemoverItem = async (c: any) => {
  let params: any = {};
  if (c.req.method === 'POST' || c.req.method === 'DELETE') {
    params = await c.req.json().catch(() => ({}));
  } else {
    params = c.req.query();
  }

  const chave = params.conversationId || params.conversation_id || params.telefone || params.chave || '';
  if (!chave) {
    return c.json({ sucesso: false, erro: 'conversationId ou telefone é obrigatório.' }, 400);
  }

  const nome = params.nome || params.produto || '';
  const produtoId = parseInt(String(params.produto_id || ''), 10) || null;
  const tamanho = params.tamanho || '';
  const quantidadeRemover = parseQuantidade(params.quantidade, 0);

  if (!nome && !produtoId) {
    return c.json({ sucesso: false, erro: 'Informe o produto_id ou o nome do produto a remover.' }, 400);
  }

  const carrinhoAtual = await obterCarrinho(c.env.DB, chave);
  if (!carrinhoAtual || !carrinhoAtual.itens_json) {
    return c.json({ sucesso: false, erro: 'Carrinho não encontrado ou já está vazio.' }, 404);
  }

  let itens: any[] = [];
  try { itens = JSON.parse(carrinhoAtual.itens_json); } catch {}

  // produto_id é exato; pelo nome, o tamanho desempata
  const itemIndex = produtoId
    ? itens.findIndex(i => Number(i.produto_id) === produtoId)
    : itens.findIndex(i =>
      normalizeText(i.nome) === normalizeText(nome) &&
      (!tamanho || (i.tamanho || '').toUpperCase() === tamanho.toUpperCase())
    );

  if (itemIndex === -1) {
    return c.json({
      sucesso: false,
      erro: `Item "${nome || `produto_id ${produtoId}`}" não encontrado no carrinho.`,
      carrinho: {
        chave,
        itens,
        total_parcial: carrinhoAtual.total_parcial,
        itens_count: itens.length
      }
    }, 404);
  }

  const itemAlvo = itens[itemIndex];

  if (quantidadeRemover > 0 && quantidadeRemover < itemAlvo.quantidade) {
    itemAlvo.quantidade -= quantidadeRemover;
    itemAlvo.subtotal = itemAlvo.quantidade * (itemAlvo.preco_numerico || 0);
  } else {
    itens.splice(itemIndex, 1);
  }

  const totalParcial = itens.reduce((sum, item) => sum + (item.subtotal || 0), 0);

  await salvarCarrinho(c.env.DB, {
    chave,
    conversation_id: carrinhoAtual.conversation_id || chave,
    telefone: carrinhoAtual.telefone,
    cliente: carrinhoAtual.cliente,
    endereco: carrinhoAtual.endereco,
    itens_json: JSON.stringify(itens),
    total_parcial: totalParcial,
    data_encomenda: carrinhoAtual.data_encomenda,
    retirada_ou_entrega: carrinhoAtual.retirada_ou_entrega,
    loja: carrinhoAtual.loja,
    status: 'aberto'
  });

  return c.json({
    sucesso: true,
    mensagem: `Item "${itemAlvo.nome}" removido/atualizado com sucesso!`,
    item_removido: itemAlvo.nome,
    carrinho: {
      chave,
      itens,
      total_parcial: totalParcial,
      itens_count: itens.length,
      data_encomenda: carrinhoAtual.data_encomenda || '',
      retirada_ou_entrega: carrinhoAtual.retirada_ou_entrega || '',
      loja: carrinhoAtual.loja || ''
    },
    atendimento: calcularStatusAtendimento()
  });
};

app.post('/api/chatbot/carrinho/remover-item', handleChatbotRemoverItem);
app.delete('/api/chatbot/carrinho/item', handleChatbotRemoverItem);
app.all('/api/chatbot/remover-item', handleChatbotRemoverItem);
app.all('/api/chatbot/remover-carrinho-item', handleChatbotRemoverItem);

// Limpar / Esvaziar Carrinho
const handleChatbotLimparCarrinho = async (c: any) => {
  let params: any = {};
  if (c.req.method === 'POST' || c.req.method === 'DELETE') {
    params = await c.req.json().catch(() => ({}));
  } else {
    params = c.req.query();
  }

  const chave = params.conversationId || params.conversation_id || params.telefone || params.chave || '';
  if (!chave) {
    return c.json({ sucesso: false, erro: 'conversationId ou telefone é obrigatório.' }, 400);
  }

  await limparCarrinho(c.env.DB, chave);

  return c.json({
    sucesso: true,
    mensagem: 'Carrinho limpo e esvaziado com sucesso!',
    carrinho: {
      chave,
      itens: [],
      total_parcial: 0,
      itens_count: 0,
      status: 'aberto'
    },
    atendimento: calcularStatusAtendimento()
  });
};

app.post('/api/chatbot/limpar-carrinho', handleChatbotLimparCarrinho);
app.post('/api/chatbot/carrinho/limpar', handleChatbotLimparCarrinho);
app.delete('/api/chatbot/carrinho', handleChatbotLimparCarrinho);
app.all('/api/chatbot/limpar-carrinho', handleChatbotLimparCarrinho);
app.all('/api/chatbot/esvaziar-carrinho', handleChatbotLimparCarrinho);

// Definir Dados da Encomenda
const handleChatbotEncomenda = async (c: any) => {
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

  const carrinhoAtual = await obterCarrinho(c.env.DB, chave);
  if (ehFechadoPeloConsultor(carrinhoAtual)) {
    return c.json(respostaFechadoPeloConsultor());
  }
  await salvarCarrinho(c.env.DB, {
    chave,
    conversation_id: params.conversationId || params.conversation_id || chave,
    telefone: params.telefone || carrinhoAtual?.telefone || '',
    cliente: params.cliente || carrinhoAtual?.cliente || '',
    endereco: params.endereco || carrinhoAtual?.endereco || '',
    itens_json: carrinhoAtual?.itens_json || '[]',
    total_parcial: carrinhoAtual?.total_parcial || 0,
    data_encomenda: params.data_encomenda || carrinhoAtual?.data_encomenda,
    retirada_ou_entrega: params.retirada_ou_entrega || carrinhoAtual?.retirada_ou_entrega,
    loja: params.loja || carrinhoAtual?.loja,
    // só o horário ("às 14h"): o período sai dele
    periodo_entrega: params.periodo_entrega || periodoDoHorario(params.horario_entrega) || carrinhoAtual?.periodo_entrega,
    horario_entrega: params.horario_entrega || carrinhoAtual?.horario_entrega,
    status: 'aberto'
  });

  return c.json({
    sucesso: true,
    mensagem: 'Dados da encomenda definidos com sucesso!',
    carrinho: await obterCarrinho(c.env.DB, chave)
  });
};

app.all('/api/chatbot/encomenda', handleChatbotEncomenda);

// =========================================================================
// Encaminhar para a equipe (ferramentas "Encaminhar para ..." dos agentes).
// Mover pela etapa do CRM só desliga a IA quando a conversa muda de etapa: se ela
// já estava no Comercial (a equipe religou a IA), a IA seguia respondendo depois de
// "encaminhada para atendimento humano". Aqui a IA é desligada sempre, depois de
// mover (a mensagem inicial da etapa sai) e antes de a ferramenta responder (a
// resposta que o agente estava escrevendo não sai).
// a conversa passa por aqui (sem mensagem) quando já está na etapa de destino
const ETAPA_INICIO = 'cmt1oty8s01yd10iarjl17w9d'; // Início da conversa
const ETAPAS_EQUIPE: Record<string, string> = {
  comercial: 'cmueyz5tm0c7s9bkwmrz86sll', // Atendimento comercial
  emergencia: 'cmu4i3p8v0ew5120pvhuwwebn', // Emergência
  cadastro: 'cmuevqkcg0bgy9bkwo3wh3wkn' // Cadastro aguardando atendimento
};

// O agente às vezes chama o Comercial no lugar de Fechar carrinho logo depois do "sim"
// ao resumo (27/10, cliente sem cadastro: foi para a equipe sem o pedido de cadastro).
// Com o carrinho aberto e a última mensagem do agente sendo o resumo ("Posso fechar o
// pedido?") respondido com confirmação, o encaminhamento vira o fechamento. Se o
// fechamento não pedir o cadastro nem criar o pedido, segue para o Comercial.
const CONFIRMA_FECHAMENTO = /\b(sim|pode|fecha|fechar|isso|confirmo|confirmado|ok|certo|correto|perfeito)\b/;
const NEGA_FECHAMENTO = /\b(nao|espera|muda|mudar|troca|trocar|altera|alterar|tira|tirar|falta|faltou|errado|corrige)\b/;
const clienteConfirmouResumo = async (conversationId: string, apiKey: string, timeoutMs?: number): Promise<boolean> => {
  const mensagens = (await obterMensagensChatvolt(conversationId, apiKey, 10, timeoutMs))?.filter(m => m.text.trim());
  if (!mensagens?.length) return false;
  let i = mensagens.length;
  while (i > 0 && mensagens[i - 1].from === 'human') i--;
  const respostas = mensagens.slice(i).map(m => normalizeText(m.text)).join(' ');
  const resumo = mensagens[i - 1];
  if (!respostas || !resumo || !/posso fechar o pedido/.test(normalizeText(resumo.text))) return false;
  return CONFIRMA_FECHAMENTO.test(respostas) && !NEGA_FECHAMENTO.test(respostas);
};
const fecharNoLugarDoComercial = async (c: any, conversationId: string, apiKey: string, timeoutMs?: number) => {
  const carrinho = await obterCarrinho(c.env.DB, conversationId);
  let itens: any[] = [];
  try { itens = JSON.parse(carrinho?.itens_json || '[]'); } catch {}
  if (carrinho?.status !== 'aberto' || !itens.length) return null;
  if (!await clienteConfirmouResumo(conversationId, apiKey, timeoutMs)) return null;
  const { resposta } = await fecharPedidoChatbot(c, { conversationId, telefone: carrinho.telefone || '' });
  const codigo = resposta.sucesso ? 'PEDIDO_CRIADO' : resposta.codigo;
  console.log(`[Encaminhar] ${conversationId}: cliente confirmou o resumo; fechamento no lugar do Comercial -> ${codigo}`);
  if (resposta.sucesso || (resposta.codigo === 'CADASTRO_NECESSARIO' && resposta.cadastro_solicitado)) {
    return { ...resposta, fechamento_no_lugar_do_comercial: true };
  }
  return null;
};

// O Chatvolt corta a ferramenta aos 30 s e a API dele às vezes fica lenta (29/10: o
// encaminhar ficou 30 s esperando, a ferramenta "falhou" e o agente contou a falha ao
// cliente). As leituras (etapa, mensagens) são opcionais e têm limite curto; mover
// para a etapa fica com o resto do prazo. Se não der para mover a tempo, a ferramenta
// responde "a equipe vai continuar" e a passagem para a equipe segue em segundo plano
// (sem a mensagem da etapa: quem avisa é o agente).
const PRAZO_ENCAMINHAR_MS = 22000;
// LIMITE_LEITURA_CHATVOLT_MS definido acima (4000 ms)
const LIMITE_CHAMADA_CHATVOLT_MS = 8000; // segunda tentativa, em segundo plano
const ESPERA_RESPOSTA_AGENTE_MS = 8000; // a resposta do agente sai antes de a IA ser desligada
// Fora do horário do atendimento humano o encaminhamento vale igual (a equipe vê na
// abertura), mas o cliente precisa saber quando: 25/11 a IA respondeu ao comprovante
// das 18:33 "não consegui encaminhar, envie de novo amanhã". O aviso sai pelo sistema.
const avisoForaDoHorario = (): string => {
  const status = calcularStatusAtendimento();
  if (status.aberto_agora) return '';
  const quando = status.proxima_abertura.charAt(0).toLowerCase() + status.proxima_abertura.slice(1);
  return `Nosso atendimento humano está fora do horário agora (segunda a sexta das 07:00 às 18:00 e sábado das 08:00 às 12:00). Sua mensagem já ficou registrada e a equipe continua por aqui ${quando}. Não precisa enviar de novo.`;
};
const RESPOSTA_ENCAMINHAMENTO_PENDENTE = {
  sucesso: true,
  codigo: 'ENCAMINHAMENTO_EM_ANDAMENTO',
  mensagem: 'A equipe vai continuar o atendimento por aqui. Diga isso ao cliente em uma frase curta, sem falar em erro, falha, ferramenta ou sistema.'
};

// Passa a conversa para a equipe (usado pela ferramenta Encaminhar e pela passagem automática
// do revendedor). Devolve o status HTTP e o corpo da resposta em vez de responder.
type ResultadoEncaminhar = { status: number; corpo: Record<string, any> };
const encaminharConversa = async (
  c: any,
  conversationId: string,
  destinoPedido: string,
  motivo: string,
  opcoes: { fecharSeConfirmou?: boolean } = {}
): Promise<ResultadoEncaminhar> => {
  // Emergência sem reclamação de pedido no motivo vai para o Comercial (cliente não recebe o número de emergência)
  const { destino, trocado } = destinoDoEncaminhamento(destinoPedido, motivo);
  // "revenda" é a etapa Revenda do CRM (configurada no deploy: CHATVOLT_ETAPA_REVENDA)
  const etapa = destino === 'revenda' ? String(c.env.CHATVOLT_ETAPA_REVENDA || '').trim() : ETAPAS_EQUIPE[destino];
  if (!ehConversaChatvolt(conversationId) || !etapa) {
    return { status: 400, corpo: { sucesso: false, erro: `Envie conversationId e destino (${Object.keys(ETAPAS_EQUIPE).join(', ')}).` } };
  }
  console.log(`[Encaminhar] ${conversationId} -> ${destino}${trocado ? ' (pedido: emergencia, sem reclamação de pedido no motivo)' : ''}${motivo ? `: ${motivo}` : ' (sem motivo)'}`);
  const apiKey = c.env.CHATVOLT_API_KEY;
  const inicioMs = Date.now();
  const fimMs = inicioMs + PRAZO_ENCAMINHAR_MS;
  const restante = () => fimMs - Date.now();
  const leitura = () => Math.min(LIMITE_LEITURA_CHATVOLT_MS, restante());
  const passo = (texto: string) => console.log(`[Encaminhar] ${conversationId}: ${texto} (${Date.now() - inicioMs} ms)`);
  const foraDoHorario = destino === 'comercial' ? avisoForaDoHorario() : '';
  // resposta para o agente dizer ao cliente quando a mensagem da etapa não sai
  const respostaPendente = foraDoHorario
    ? { ...RESPOSTA_ENCAMINHAMENTO_PENDENTE, mensagem: `Diga ao cliente exatamente: "${foraDoHorario}" Sem falar em erro, falha, ferramenta ou sistema.` }
    : RESPOSTA_ENCAMINHAMENTO_PENDENTE;

  if (destino === 'comercial' && opcoes.fecharSeConfirmou !== false) {
    const fechamento = await fecharNoLugarDoComercial(c, conversationId, apiKey, leitura());
    if (fechamento) return { status: 200, corpo: fechamento };
  }
  // já na etapa (a equipe religou a IA e deixou no Comercial): mover para a mesma etapa não
  // manda a mensagem inicial e o cliente ficava sem resposta; passa pelo Início e volta
  const etapas = await obterEtapasChatvolt(conversationId, apiKey, leitura());
  passo(etapas ? 'etapa lida' : 'etapa não lida');
  if (etapas?.includes(etapa) && restante() > 0) {
    await moverEtapaChatvolt(conversationId, ETAPA_INICIO, apiKey, false, leitura());
    passo('passou pelo Início');
  }
  const movida = restante() > 0 && await moverEtapaChatvolt(conversationId, etapa, apiKey, true, restante());
  passo(movida ? `movida para ${destino}` : `não foi movida para ${destino}`);
  if (!movida) {
    const passarDepois = (async () => {
      const ok = await moverEtapaChatvolt(conversationId, etapa, apiKey, false, LIMITE_CHAMADA_CHATVOLT_MS);
      passo(ok ? `movida para ${destino} em segundo plano` : `segunda tentativa de mover para ${destino} falhou`);
      if (!ok) return;
      await new Promise(r => setTimeout(r, ESPERA_RESPOSTA_AGENTE_MS));
      if (!await definirIaChatvolt(conversationId, false, apiKey, LIMITE_CHAMADA_CHATVOLT_MS)) {
        console.error(`[Encaminhar] ${conversationId}: movida em segundo plano, mas a IA não foi desligada`);
      }
    })();
    if (c.executionCtx?.waitUntil) c.executionCtx.waitUntil(passarDepois);
    return { status: 200, corpo: { ...respostaPendente, destino } };
  }
  // sem saber a etapa, a conversa pode já estar no destino: aí a mensagem da etapa não
  // sai, então o agente avisa o cliente (e a IA fica ligada até ele responder)
  if (!etapas) {
    const desligarDepois = (async () => {
      await new Promise(r => setTimeout(r, ESPERA_RESPOSTA_AGENTE_MS));
      if (!await definirIaChatvolt(conversationId, false, apiKey, LIMITE_CHAMADA_CHATVOLT_MS)) {
        console.error(`[Encaminhar] ${conversationId}: movida para ${destino}, mas a IA não foi desligada`);
      }
    })();
    if (c.executionCtx?.waitUntil) c.executionCtx.waitUntil(desligarDepois);
    return { status: 200, corpo: { ...respostaPendente, destino } };
  }
  const iaDesligada = await definirIaChatvolt(conversationId, false, apiKey, Math.max(restante(), 1000));
  if (!iaDesligada) console.error(`[Encaminhar] ${conversationId}: movida para ${destino}, mas a IA não foi desligada`);
  // aqui a mensagem da etapa Comercial já saiu, e ela já fala do horário do atendimento:
  // o aviso de fora do horário só vai quando a etapa não manda mensagem (respostaPendente)
  return { status: 200, corpo: { sucesso: true, destino, ia_desligada: iaDesligada, mensagem: 'Conversa encaminhada; a etapa já avisou o cliente. Não escreva mais nada.' } };
};

app.post('/api/chatbot/encaminhar', async (c) => {
  const body = await c.req.json().catch(() => ({} as any));
  const conversationId = String(body.conversationId || '').trim();
  const destinoPedido = normalizeText(String(body.destino || '')).replace(/[^a-z]/g, '');
  // motivo/resumo que o agente mandou: no Workers Logs, para saber por que ele encaminhou
  const motivo = String(body.motivo || body.resumo || '').trim().slice(0, 500);
  const { status, corpo } = await encaminharConversa(c, conversationId, destinoPedido, motivo);
  return c.json(corpo, status as any);
});

// =========================================================================
// Revendedor aprovado vai direto para a equipe (Graciele, 25/11): as revendas fixas
// pedem todo dia e a IA fazia perguntas e oferecia produtos sem necessidade. Quando
// o telefone da conversa é de cliente com revenda aprovada, a conversa vai para o
// Comercial (a etapa avisa o cliente e a IA é desligada) antes de qualquer pergunta.
// Só pelo telefone (nunca pelo nome). Chamado pelo Worker de pedidos (antes do
// Intérprete), pela consulta do cliente no início e pela busca/catálogo.
// =========================================================================
const MENSAGEM_REVENDA_EQUIPE = 'Recebemos sua mensagem! 😊 Vou passar para a nossa equipe, que já continua o seu atendimento e o seu pedido por aqui.';
const RESPOSTA_REVENDA_EQUIPE = {
  sucesso: true,
  codigo: 'REVENDA_ATENDIMENTO_HUMANO',
  revenda_aprovada: true,
  encaminhado_para_equipe: true,
  mensagem: 'Revendedor aprovado: a conversa já foi passada para a equipe, que faz o pedido. Não escreva nada ao cliente e não chame outra ferramenta.'
};
const telefoneDaConversa = async (c: any, conversationId: string, telefone?: string): Promise<string> => {
  if (telefone && /\d{8}/.test(telefone.replace(/\D/g, ''))) return telefone;
  const doCarrinho = conversationId ? (await obterCarrinho(c.env.DB, conversationId).catch(() => null))?.telefone : '';
  if (doCarrinho && /\d{8}/.test(String(doCarrinho).replace(/\D/g, ''))) return doCarrinho;
  if (ehConversaChatvolt(conversationId) && c.env.CHATVOLT_API_KEY) {
    return (await obterTelefoneConversaChatvolt(conversationId, c.env.CHATVOLT_API_KEY, LIMITE_LEITURA_CHATVOLT_MS).catch(() => '')) || '';
  }
  return '';
};
// null = não é revendedor aprovado (segue o fluxo normal); senão, a resposta para quem chamou
const passarRevendaParaEquipe = async (
  c: any,
  { conversationId, telefone, cliente }: { conversationId: string; telefone?: string; cliente?: any },
  origem: string
): Promise<Record<string, any> | null> => {
  if (!ehConversaChatvolt(conversationId)) return null;
  const tel = cliente ? '' : await telefoneDaConversa(c, conversationId, telefone);
  const cadastro = cliente || (tel ? await buscarClientePorTelefone(c.env.DB, tel) : null);
  if (!revendaAprovada(cadastro)) return null;
  // várias ferramentas na mesma rodada (e a etapa Início, quando a conversa passa por ela)
  // não podem mover a conversa de novo: a marca vale 2 minutos
  const chave = `revenda_equipe:${conversationId}`;
  if (c.env.KV_CACHE && await c.env.KV_CACHE.get(chave).catch(() => null)) {
    return { ...RESPOSTA_REVENDA_EQUIPE, ja_encaminhado: true };
  }
  if (c.env.KV_CACHE) await c.env.KV_CACHE.put(chave, origem, { expirationTtl: 120 }).catch(() => undefined);
  console.log(`[Revenda] ${conversationId}: revendedor aprovado (${cadastro.nome}, cliente ${cadastro.id}) pela ${origem}; passando para a equipe`);
  // etapa Revenda do CRM (humano, IA desligada, tag REVENDA; Graciele/usuário 27/11); sem ela
  // configurada no deploy, continua indo para o Comercial
  const destinoRevenda = String(c.env.CHATVOLT_ETAPA_REVENDA || '').trim() ? 'revenda' : 'comercial';
  const { corpo } = await encaminharConversa(
    c, conversationId, destinoRevenda,
    `Revendedor aprovado (${cadastro.nome}): atendimento direto pela equipe, pedido feito pelo consultor.`,
    { fecharSeConfirmou: false }
  );
  // sem a mensagem da etapa (não deu para mover na hora ou ler a etapa), o sistema avisa o cliente
  if (corpo.codigo === 'ENCAMINHAMENTO_EM_ANDAMENTO') {
    const envio = await dispararEnvioChatvolt(conversationId, null, MENSAGEM_REVENDA_EQUIPE, c.env.CHATVOLT_API_KEY);
    if (!envio.success) console.error(`[Revenda] ${conversationId}: aviso ao revendedor não enviado: ${envio.error}`);
  }
  return { ...RESPOSTA_REVENDA_EQUIPE, ia_desligada: corpo.ia_desligada ?? null };
};

// Worker de pedidos (v3.14) pergunta antes de chamar o Intérprete
app.post('/api/chatbot/revenda-equipe', async (c) => {
  const body = await c.req.json().catch(() => ({} as any));
  const { conversationId, telefone } = identificacaoDaRequisicao(body);
  const resposta = await passarRevendaParaEquipe(c, { conversationId, telefone }, 'mensagem de pedido');
  return c.json(resposta || { sucesso: true, codigo: 'NAO_E_REVENDA', encaminhado_para_equipe: false });
});
app.all('/api/chatbot/definir-dados-encomenda', handleChatbotEncomenda);

// Fechamento de Pedido

// Passagem para a Recepção quando o fechamento pede cadastro. Devolve true se a
// mensagem saiu (aí a conversa foi para a etapa de cadastro); false = nada feito
// e o agente segue o caminho antigo (ferramenta de transferência).
// Ordem importa: mover para a etapa liga a IA (padrão da etapa), então a IA é
// desligada DEPOIS de mover; assim a resposta que o Vendas escreve ao receber
// esta ferramenta não sai. Religada 15 s depois, a Recepção atende os dados.
const ESPERA_RELIGAR_IA_MS = 15000;
const pedirCadastroNaConversa = async (c: any, conversationId: string): Promise<boolean> => {
  const apiKey = c.env.CHATVOLT_API_KEY;
  const etapa = c.env.CHATVOLT_ETAPA_CADASTRO;
  if (!apiKey || !etapa || !ehConversaChatvolt(conversationId)) return false;
  if (!await moverEtapaChatvolt(conversationId, etapa, apiKey)) {
    console.error(`Conversa ${conversationId} não foi movida para a etapa de cadastro`);
    return false;
  }
  if (!await definirIaChatvolt(conversationId, false, apiKey)) {
    console.error(`IA da conversa ${conversationId} não foi desligada`);
  }
  const envio = await dispararEnvioChatvolt(conversationId, null, MENSAGEM_PEDIR_CADASTRO, apiKey);
  if (!envio.success) {
    console.error(`Pedido de cadastro não enviado para ${conversationId}:`, envio.error);
    await definirIaChatvolt(conversationId, true, apiKey);
    return false;
  }
  const religar = (async () => {
    await new Promise(r => setTimeout(r, ESPERA_RELIGAR_IA_MS));
    await definirIaChatvolt(conversationId, true, apiKey);
  })();
  if (c.executionCtx?.waitUntil) c.executionCtx.waitUntil(religar);
  else await religar;
  return true;
};

// Fechamento usado pela ferramenta do agente e, depois do cadastro, pelo próprio
// cadastro: devolve a resposta e o status HTTP em vez de responder.
const responder = (resposta: any, status = 200) => ({ resposta, status });

const fecharPedidoChatbot = async (c: any, body: any): Promise<{ resposta: any; status: number }> => {
  const inicioMs = Date.now();
  const chave = body.conversationId || body.conversation_id || body.telefone || '';

  if (!chave) {
    return responder({ sucesso: false, erro: 'conversationId ou telefone é obrigatório.' }, 400);
  }

  const telefone = body.telefone || '';

  // Carrinho que já virou pedido nunca gera outro, a qualquer tempo: devolve o
  // pedido existente (o cadastro já fechou sozinho, a ferramenta foi chamada
  // de novo...). Item novo no carrinho volta o status para 'aberto'.
  const carrinho = await obterCarrinho(c.env.DB, chave);
  if (ehFechadoPeloConsultor(carrinho)) {
    logChatbot('/api/chatbot/pedido', chave, 'FECHADO_PELO_CONSULTOR', 200, inicioMs);
    return responder(respostaFechadoPeloConsultor());
  }
  if (carrinho?.status === 'convertido') {
    const existente = await c.env.DB.prepare(
      'SELECT * FROM pedidos WHERE conversation_id = ? ORDER BY data_hora DESC LIMIT 1'
    ).bind(carrinho.conversation_id || chave).first() as Pedido | null;
    logChatbot('/api/chatbot/pedido', chave, 'CARRINHO_JA_CONVERTIDO', 200, inicioMs);
    const mensagem = existente
      ? `Este carrinho já foi fechado no pedido ${existente.id_pedido}. Nenhum pedido novo foi criado.`
      : 'Este carrinho já foi fechado. Nenhum pedido novo foi criado.';
    return responder({
      sucesso: !!existente,
      codigo: 'CARRINHO_JA_CONVERTIDO',
      ja_convertido: true,
      mensagem,
      ...(existente ? { pedido: existente } : { erro: mensagem })
    });
  }

  // 1. Checagem de DUPLICIDADE / IDEMPOTÊNCIA (pedidos da conversa nos últimos 5 minutos).
  // Só pela conversa: pelo telefone, o 2º pedido do mesmo cliente em outra conversa
  // devolvia o pedido anterior e não criava o novo.
  const pedidoDuplicado = await (c.env.DB.prepare(`
    SELECT * FROM pedidos
    WHERE conversation_id = ?
      AND datetime(data_hora) >= datetime('now', '-5 minutes')
    ORDER BY data_hora DESC LIMIT 1
  `).bind(chave) as any).first() as Pedido | null;

  if (pedidoDuplicado) {
    return responder({
      sucesso: true,
      mensagem: 'Este pedido já havia sido fechado há poucos minutos (repetição detectada) — devolvendo o pedido já existente.',
      duplicado: true,
      pedido: {
        ...pedidoDuplicado,
        duplicado: true,
        mensagem: 'Este pedido já havia sido fechado há poucos minutos (repetição detectada) — devolvendo o pedido já existente.'
      },
      atendimento: calcularStatusAtendimento()
    });
  }

  // 2. Itens do carrinho
  let itens: any[] = [];
  if (carrinho && carrinho.itens_json) {
    try { itens = JSON.parse(carrinho.itens_json); } catch {}
  }

  if (itens.length === 0 && !body.itens_lista) {
    return responder({ sucesso: false, erro: 'Não é possível fechar um pedido com carrinho vazio.' }, 400);
  }

  // Revenda é conferida de novo aqui: a aprovação pode ter sido revogada
  // depois que os itens entraram no carrinho
  const canalPedido = await canalDoCarrinho(c.env.DB, carrinho, itens);
  if (canalPedido === 'Revenda') {
    const autorizacao = await verificarAutorizacaoRevenda(c.env.DB, {
      telefone: telefone || carrinho?.telefone || '',
      canal: canalPedido
    });
    if (!autorizacao.ok) {
      logChatbot('/api/chatbot/pedido', chave, autorizacao.resposta.codigo, 200, inicioMs);
      return responder({
        ...autorizacao.resposta,
        mensagem: `${autorizacao.resposta.mensagem} O carrinho tem preços de Revenda: limpe-o e monte o pedido de novo como Cliente.`
      });
    }
  }

  // trava final: só bloqueia dado corrompido (quantidade/valor zerado, produto
  // removido). Personalizado, sob consulta e preço divergente viram pendências:
  // o pedido fecha e a equipe revisa (sempre há atendimento humano no pagamento).
  const validacaoItens = await validarItensParaFechamento(c.env.DB, itens);
  if (!validacaoItens.valido) {
    logChatbot('/api/chatbot/pedido', chave, validacaoItens.codigo, 200, inicioMs);
    return responder({
      sucesso: false,
      codigo: validacaoItens.codigo,
      atendimento_humano: validacaoItens.atendimento_humano,
      erro: validacaoItens.mensagem,
      mensagem: validacaoItens.mensagem,
      ...(validacaoItens.item ? { item_invalido: validacaoItens.item } : {})
    }, validacaoItens.codigo === 'ITEM_CARRINHO_INVALIDO' ? 400 : 200);
  }

  const telFinal = telefone || carrinho?.telefone || '';
  const retiradaOuEntrega = formaDeEntrega(body.retirada_ou_entrega || carrinho?.retirada_ou_entrega) || 'Retirada';

  const dataEncomenda = body.data_encomenda || carrinho?.data_encomenda || null;
  const horarioInformado = body.horario_entrega || carrinho?.horario_entrega || '';
  // sem período, vale o do horário ("às 14h" = tarde); horário novo nesta chamada manda no período
  const periodoEntrega = body.periodo_entrega || periodoDoHorario(body.horario_entrega) ||
    carrinho?.periodo_entrega || periodoDoHorario(horarioInformado);
  // entrega não tem horário exato: no pedido fica só o período
  const horarioEntrega = ehEntrega(retiradaOuEntrega) ? '' : horarioInformado;

  // regra de horário/fechamento: a API é a autoridade, roda antes de gravar
  const validacaoHorario = validarDataHorarioPedido({
    data_encomenda: dataEncomenda,
    retirada_ou_entrega: retiradaOuEntrega,
    periodo_entrega: periodoEntrega,
    horario_entrega: horarioEntrega
  });
  if (!validacaoHorario.valido) {
    logChatbot('/api/chatbot/pedido', chave, validacaoHorario.codigo || 'HORARIO_INVALIDO', 200, inicioMs);
    return responder({
      sucesso: false,
      codigo: validacaoHorario.codigo,
      atendimento_humano: !!validacaoHorario.atendimento_humano,
      erro: validacaoHorario.erro || validacaoHorario.mensagem,
      mensagem: validacaoHorario.mensagem
    });
  }

  // Cadastro por último: o pedido só nasce para cliente achado pelo telefone. Sem
  // ele, nada é criado: o carrinho fica guardado como 'aguardando_cadastro', com
  // os dados desta chamada, e o cadastro feito pela Recepção fecha o pedido
  // sozinho (fecharAposCadastro).
  const cliDb = telFinal ? await buscarClientePorTelefone(c.env.DB, telFinal) : null;
  const clienteEndereco = body.endereco || carrinho?.endereco || cliDb?.endereco || '';
  // Cliente já cadastrado não volta ao cadastro: na entrega sem endereço, o
  // agente pergunta o endereço e fecha de novo com ele (vai no pedido, não no cadastro)
  if (cliDb && retiradaOuEntrega === 'Entrega' && !clienteEndereco) {
    logChatbot('/api/chatbot/pedido', chave, 'ENDERECO_NECESSARIO', 200, inicioMs);
    const mensagem = 'Falta o endereço de entrega. O pedido NÃO foi criado e o carrinho continua igual: pergunte ao cliente o endereço completo (rua, número, bairro, cidade) e chame o fechamento de novo com o campo "endereco". Não encaminhe para cadastro.';
    return responder({
      sucesso: false,
      codigo: 'ENDERECO_NECESSARIO',
      campo: 'endereco',
      carrinho_preservado: true,
      mensagem,
      erro: mensagem
    });
  }
  if (!cliDb) {
    const jaPediuCadastro = carrinho?.status === 'aguardando_cadastro';
    await salvarCarrinho(c.env.DB, {
      chave,
      conversation_id: carrinho?.conversation_id || chave,
      telefone: telFinal,
      endereco: body.endereco || '',
      itens_json: JSON.stringify(itens),
      total_parcial: carrinho?.total_parcial || 0,
      data_encomenda: dataEncomenda || '',
      retirada_ou_entrega: retiradaOuEntrega,
      loja: body.loja || '',
      periodo_entrega: periodoEntrega || '',
      horario_entrega: horarioEntrega,
      status: 'aguardando_cadastro'
    });
    logChatbot('/api/chatbot/pedido', chave, 'CADASTRO_NECESSARIO', 200, inicioMs);
    // A API mesma pede os dados e passa a conversa para a Recepção: IA desligada
    // (a resposta que o Vendas está escrevendo não sai), mensagem fixa, etapa de
    // cadastro e IA religada depois de 5 s. Só na primeira vez: carrinho que já
    // esperava cadastro não recebe a mensagem de novo.
    const cadastroSolicitado = jaPediuCadastro || await pedirCadastroNaConversa(c, chave);
    const mensagem = cadastroSolicitado
      ? 'Cliente sem cadastro. O pedido NÃO foi criado e o carrinho está guardado. O sistema JÁ pediu os dados ao cliente e passou a conversa para o cadastro: não escreva nada sobre isso e não chame ferramenta de transferência. Ao concluir o cadastro, o pedido é fechado automaticamente.'
      : 'Cliente sem cadastro. O pedido NÃO foi criado e o carrinho está guardado: encaminhe para o cadastro. Ao concluir o cadastro, o pedido é fechado automaticamente.';
    return responder({
      sucesso: false,
      codigo: 'CADASTRO_NECESSARIO',
      campo: 'cadastro',
      carrinho_preservado: true,
      cadastro_solicitado: cadastroSolicitado,
      mensagem,
      erro: mensagem
    });
  }
  const clienteNome = cliDb.nome || body.cliente || carrinho?.cliente || '';

  // 5. Gerar descrição dos itens (marca o que é estimado ou sem preço, para a equipe)
  const itensValidados = validacaoItens.itens;
  const pendencias = validacaoItens.pendencias;
  const resumoPreco = resumoPrecoItens(itensValidados);
  const itensLista = body.itens_lista || itensValidados.map((i: any) => {
    const tipo = classificarPreco(i);
    const valor = tipo === 'sob_consulta' || !(Number(i.preco_numerico) > 0)
      ? 'preço a definir'
      : `${formatarMoeda(i.subtotal)}${tipo === 'estimado' ? ' (estimado)' : ''}`;
    const unidade = (i.unidade || '').toLowerCase() === 'kg' ? ' kg' : 'x';
    const obs = i.observacao ? ` [Obs: ${i.observacao}]` : '';
    return `${i.quantidade}${unidade} ${i.nome}${i.tamanho ? ` (${i.tamanho})` : ''} - ${valor}${obs}`;
  }).join('\n');

  const notasEquipe: string[] = [];
  if (pendencias.length > 0) {
    notasEquipe.push(`[REQUER ANÁLISE HUMANA: ${pendencias.map(p => `${p.item} - ${p.mensagem}`).join('; ')}]`);
  }
  if (resumoPreco.total_estimado) {
    notasEquipe.push(resumoPreco.possui_item_sem_preco
      ? '[TOTAL PARCIAL: há item sem preço definido; itens por kg ajustam na pesagem]'
      : '[TOTAL ESTIMADO: itens por kg ajustam na pesagem]');
  }
  const observacoesPedido = [body.observacoes || '', ...notasEquipe].filter(Boolean).join('\n');

  const totalFinal = parsePreco(body.total_final || (carrinho ? carrinho.total_parcial : 0));
  const idPedido = await gerarIdPedidoLivre(c.env.DB);

  const novoPedido: Pedido = {
    id_pedido: idPedido,
    conversation_id: chave,
    telefone: telFinal,
    cliente: clienteNome,
    endereco: clienteEndereco,
    itens_lista: itensLista,
    total_final: totalFinal,
    data_hora: obterDataSaoPaulo().toISOString(),
    status: 'Aguardando Pagamento',
    data_encomenda: dataEncomenda,
    retirada_ou_entrega: retiradaOuEntrega,
    periodo_entrega: periodoEntrega,
    horario_entrega: horarioEntrega,
    loja: body.loja || carrinho?.loja || '',
    observacoes: observacoesPedido,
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

  const atendimentoAtual: any = calcularStatusAtendimento();
  if (!atendimentoAtual.aberto_agora) {
    atendimentoAtual.aviso = 'Pedido registrado. A confirmação definitiva será feita no próximo dia útil.';
  }
  const requerAtendimentoHumano = pendencias.length > 0;

  // Chatvolt: variáveis, confirmação ao cliente e, só depois de ela sair, a etapa
  // de pedido fechado, o Finalizado (mover antes cortaria a mensagem).
  // Sem confirmação enviada a conversa fica onde está e o agente avisa o cliente.
  let confirmacaoEnviada = false;
  if (c.env.CHATVOLT_API_KEY && ehConversaChatvolt(chave)) {
    await salvarVariavelChatvolt(chave, 'ultimo_pedido_id', idPedido, c.env.CHATVOLT_API_KEY);
    await salvarVariavelChatvolt(chave, 'total_pedido', formatarMoeda(totalFinal), c.env.CHATVOLT_API_KEY);
    const confirmacao = mensagemPedidoFechado(novoPedido, itensValidados, {
      estimado: !!resumoPreco.total_estimado,
      revisao: requerAtendimentoHumano,
      foraDoHorario: !atendimentoAtual.aberto_agora
    });
    // IA desligada antes da confirmação: a resposta que o agente (Vendas ou Recepção) está
    // escrevendo para a ferramenta não sai depois do "✅ Pedido registrado", e daí em
    // diante quem fala é a equipe (o Finalizado também deixa a IA desligada por 12 h).
    await definirIaChatvolt(chave, false, c.env.CHATVOLT_API_KEY);
    const envio = await dispararEnvioChatvolt(chave, null, confirmacao, c.env.CHATVOLT_API_KEY);
    confirmacaoEnviada = envio.success;
    if (!envio.success) {
      console.error(`Confirmação do pedido ${idPedido} não enviada:`, envio.error);
      await definirIaChatvolt(chave, true, c.env.CHATVOLT_API_KEY);
    }
    if (confirmacaoEnviada && c.env.CHATVOLT_ETAPA_VENDA_FECHADA) {
      await moverEtapaChatvolt(chave, c.env.CHATVOLT_ETAPA_VENDA_FECHADA, c.env.CHATVOLT_API_KEY);
    }
  }

  logChatbot('/api/chatbot/pedido', chave, 'PEDIDO_CRIADO', 200, inicioMs);

  const orientacoes: string[] = [];
  if (requerAtendimentoHumano) {
    orientacoes.push('Informe ao cliente que a equipe comercial vai revisar os itens (personalização e/ou preço a definir) e confirmar os detalhes e o valor antes da produção. Não informe preço para itens sem preço definido.');
  }
  if (resumoPreco.total_estimado) {
    orientacoes.push('Informe que o total é estimado: itens vendidos por kg têm o valor final ajustado na pesagem do dia da retirada/entrega.');
  }
  // entrega por motoboy: horario_entrega é preferência para a rota, não garantia
  const entrega = retiradaOuEntrega === 'Entrega';
  if (entrega) {
    orientacoes.push(`O horário de entrega (${horarioEntrega}) é aproximado: depende da rota do motoboy e pode variar um pouco. Não confirme horário exato ao cliente.`);
  }

  return responder({
    sucesso: true,
    mensagem: 'Pedido finalizado e registrado com sucesso!',
    pedido: novoPedido,
    ...(entrega ? { horario_aproximado: true } : {}),
    requer_atendimento_humano: requerAtendimentoHumano,
    pendencias,
    ...resumoPreco,
    confirmacao_enviada: confirmacaoEnviada,
    ...(confirmacaoEnviada
      ? { mensagem_agente: 'O sistema já enviou a confirmação do pedido ao cliente e passou a conversa para a equipe. Não envie outro resumo nem outra confirmação.' }
      : orientacoes.length ? { mensagem_agente: orientacoes.join(' ') } : {}),
    atendimento: atendimentoAtual
  });
};

const handleChatbotPedido = async (c: any) => {
  const body = await c.req.json().catch(() => ({}));
  const { resposta, status } = await fecharPedidoChatbot(c, body);
  return c.json(resposta, status);
};

app.post('/api/chatbot/pedido', handleChatbotPedido);
app.all('/api/chatbot/fechar-carrinho', handleChatbotPedido);
app.all('/api/chatbot/fechar-pedido', handleChatbotPedido);

// =========================================================================
// 12. ENDPOINTS DE CLIENTES PARA O CHATBOT (APPS SCRIPT / CHATVOLT COMPAT)
// =========================================================================
// Cadastro concluído com carrinho esperando por ele (CADASTRO_NECESSARIO no
// fechamento): fecha o pedido na hora, o cliente já confirmou com o Vendas.
// Se o fechamento falhar, o caso vai para atendimento humano.
const fecharAposCadastro = async (c: any, conversationId: string, telefone: string) => {
  if (!conversationId) return null;
  const carrinho = await obterCarrinho(c.env.DB, conversationId);
  if (carrinho?.status !== 'aguardando_cadastro') return null;
  const { resposta } = await fecharPedidoChatbot(c, { conversationId, telefone });
  if (resposta.sucesso) return { pedido_fechado: true, ...resposta };
  const motivo = resposta.mensagem || resposta.erro || 'falha ao fechar o pedido.';
  return {
    pedido_fechado: false,
    atendimento_humano: true,
    codigo: resposta.codigo || 'FECHAMENTO_FALHOU',
    mensagem: `Cadastro salvo, mas o pedido não foi fechado: ${motivo} Encaminhe para atendimento humano.`
  };
};

// Resultado do fechamento automático na resposta do cadastro; etapa_crm só
// aparece quando a conversa foi movida de fato (pedido fechado)
const camposDoFechamento = (c: any, fechamento: any) => !fechamento ? {} : {
  fechamento,
  ...(fechamento.pedido_fechado && fechamento.confirmacao_enviada && c.env.CHATVOLT_ETAPA_VENDA_FECHADA
    ? { etapa_crm: c.env.CHATVOLT_ETAPA_VENDA_FECHADA }
    : {})
};

// Erros de dado do cadastro voltam com HTTP 200 e o campo errado: com 400 o
// agente não via o motivo (só "a ferramenta falhou") e mandava para o humano em
// vez de pedir a correção.
const CAMPOS_DOS_ERROS: [RegExp, string][] = [
  [/conversationid/, 'conversationId'],
  [/tipo_pessoa/, 'tipo_pessoa'],
  [/cnpj/, 'cnpj'],
  [/cpf/, 'cpf'],
  [/e-?mail/, 'email'],
  [/nascimento/, 'data_nascimento'],
  [/numero do endereco/, 'numero'],
  [/rua e o bairro/, 'logradouro'],
  [/telefone/, 'telefone'],
  [/nome|razao social/, 'nome']
];
const campoDoErro = (erro: string) =>
  CAMPOS_DOS_ERROS.find(([re]) => re.test(normalizeText(erro)))?.[1] || 'cadastro';

const respostaDadosInvalidos = (erros: string[]) => {
  const mensagem = `Cadastro não salvo: ${erros.join(' ')} Diga ao cliente qual dado está errado e peça só a correção dele.`;
  return {
    sucesso: false,
    codigo: 'DADOS_INVALIDOS',
    campos: [...new Set(erros.map(campoDoErro))],
    erros,
    mensagem,
    erro: mensagem
  };
};

// CPF/CNPJ/telefone que já pertence a outro cliente: atendimento humano, sem
// mostrar ao agente quem é o outro cliente
const RESPOSTA_CONFLITO_CLIENTE = {
  sucesso: false,
  codigo: 'CONFLITO_CLIENTE',
  atendimento_humano: true,
  mensagem: 'Este CPF/CNPJ ou telefone já está cadastrado para outro cliente. Encaminhe para atendimento humano.',
  erro: 'Este CPF/CNPJ ou telefone já está cadastrado para outro cliente. Encaminhe para atendimento humano.'
};

// Erro lançado ao salvar (validações do db.ts): conflito com outro cliente ou dado inválido
const respostaErroCadastro = (err: any) => {
  const texto = String(err?.message || 'Falha ao salvar cliente.');
  return /j[aá] (cadastrado|pertence)/i.test(texto) ? RESPOSTA_CONFLITO_CLIENTE : respostaDadosInvalidos([texto]);
};

const handleChatbotCliente = async (c: any) => {
  let params: any = {};
  if (c.req.method === 'POST') {
    params = await c.req.json().catch(() => ({}));
  } else {
    params = c.req.query();
  }

  const action = (params.action || '').toLowerCase();
  const telefone = params.telefone || params.phone || '';
  const nome = params.nome || params.name || '';
  const conversationId = params.conversationId || params.conversation_id || '';
  const temCamposNovos = !!(params.tipo_pessoa || params.cep || params.cpf || params.cnpj);
  const ehCadastro = action.includes('cadastr') || action.includes('criar') || action.includes('salvar') || (c.req.method === 'POST' && nome && telefone);

  if (ehCadastro && temCamposNovos) {
    if (!telefone) {
      return c.json(respostaDadosInvalidos(['Telefone é obrigatório.']));
    }

    // consulta o CEP por dentro (função direta, não é ferramenta nova pro agente)
    const resultadoCep = await buscarEnderecoPorCep(params.cep);
    if (!resultadoCep.ok && resultadoCep.motivo === 'CEP_NAO_ENCONTRADO') {
      // CEP não existe = não cadastra; o agente pede para conferir e, na 2ª vez, atendimento humano
      return c.json({
        sucesso: false,
        codigo: resultadoCep.motivo,
        campos: ['cep'],
        mensagem: 'CEP não encontrado. Peça ao cliente para conferir o CEP e chame o cadastro de novo. Se o CEP não for encontrado pela segunda vez, encaminhe para atendimento de cadastro.'
      }, 200);
    }
    // Todas as APIs de CEP fora do ar = não bloqueia o atendimento: cadastra sem
    // endereço validado e marca como pendente pra equipe completar depois
    const cadastroParcial = !resultadoCep.ok;
    const endereco = resultadoCep.ok
      ? resultadoCep.endereco
      : { cep: (params.cep || '').replace(/\D/g, ''), logradouro: '', bairro: '', cidade: '', uf: '', estado: '' };

    const tipoPessoa = (params.tipo_pessoa || '').toUpperCase();
    const erros: string[] = [];
    if (!nome) erros.push('Nome é obrigatório.');
    if (!conversationId) erros.push('conversationId é obrigatório.');
    if (tipoPessoa !== 'PF' && tipoPessoa !== 'PJ') {
      erros.push('tipo_pessoa deve ser PF ou PJ.');
    }
    if (tipoPessoa === 'PF') {
      const cpf = params.cpf || params.documento || '';
      if (!cpf) erros.push('CPF é obrigatório para pessoa física.');
      else if (!validarCPF(cpf)) erros.push('CPF inválido.');
      if (!params.data_nascimento) erros.push('Data de nascimento é obrigatória para pessoa física.');
    } else if (tipoPessoa === 'PJ') {
      const cnpj = params.cnpj || params.documento || '';
      if (!cnpj) erros.push('CNPJ é obrigatório para pessoa jurídica.');
      else if (!validarCNPJ(cnpj)) erros.push('CNPJ inválido.');
    }
    if (!params.email) erros.push('E-mail é obrigatório.');
    else if (!validarEmail(params.email)) erros.push('E-mail inválido.');
    if (!params.numero && !cadastroParcial) erros.push('Número do endereço é obrigatório.');
    // CEP geral da cidade (88840-000 etc.) não traz rua nem bairro: vêm do cliente, senão o
    // pedido sai com endereço incompleto
    if (resultadoCep.ok && !endereco.logradouro) {
      endereco.logradouro = String(params.logradouro || params.rua || '').trim();
      endereco.bairro = endereco.bairro || String(params.bairro || '').trim();
      if (!endereco.logradouro || !endereco.bairro) erros.push('CEP geral da cidade: informe a rua e o bairro.');
    }

    if (erros.length > 0) {
      return c.json(respostaDadosInvalidos(erros));
    }

    const cpfLimpo = (params.cpf || '').replace(/\D/g, '');
    const cnpjLimpo = (params.cnpj || '').replace(/\D/g, '');
    const documentoLimpo = (params.documento || '').replace(/\D/g, '') || cpfLimpo || cnpjLimpo;

    if (documentoLimpo) {
      const porDocumento = await buscarClientePorDocumento(c.env.DB, documentoLimpo);
      const porTelefone = await buscarClientePorTelefone(c.env.DB, telefone);
      if (porDocumento && porTelefone && porDocumento.id !== porTelefone.id) {
        return c.json(RESPOSTA_CONFLITO_CLIENTE);
      }
    }

    let res: Awaited<ReturnType<typeof salvarOuAtualizarCliente>>;
    try {
      res = await salvarOuAtualizarCliente(c.env.DB, {
      nome,
      telefone,
      tipo_pessoa: tipoPessoa,
      razao_social: params.razao_social || '',
      nome_fantasia: params.nome_fantasia || '',
      documento: documentoLimpo,
      cpf: cpfLimpo,
      cnpj: cnpjLimpo,
      data_nascimento: params.data_nascimento || '',
      email: params.email || '',
      cep: endereco.cep,
      logradouro: endereco.logradouro,
      numero: params.numero || '',
      complemento: params.complemento || '',
      bairro: endereco.bairro,
      cidade: endereco.cidade,
      estado: endereco.estado,
      uf: endereco.uf,
      edificio: params.edificio || '',
      apartamento: params.apartamento || '',
      bloco: params.bloco || '',
      endereco_pendente: cadastroParcial
      });
    } catch (err: any) {
      return c.json(respostaErroCadastro(err));
    }

    if (conversationId && c.executionCtx) {
      c.executionCtx.waitUntil(sincronizarChatvoltCliente(c.env.DB, c.env.CHATVOLT_API_KEY, conversationId, res.cliente));
    }
    const fechamento = await fecharAposCadastro(c, conversationId, telefone);

    if (cadastroParcial) {
      return c.json({
        sucesso: true,
        cadastro_parcial: true,
        endereco_pendente: true,
        codigo: 'CADASTRO_SEM_VALIDACAO_CEP',
        criado: res.criado,
        atualizado: res.atualizado,
        mensagem: 'Cliente cadastrado. Não foi possível validar o CEP agora; o endereço ficou pendente e a equipe vai completar depois. Siga o atendimento normalmente.',
        cliente: res.cliente,
        ...camposDoFechamento(c, fechamento)
      });
    }

    return c.json({
      sucesso: true,
      criado: res.criado,
      atualizado: res.atualizado,
      ...(res.telefone_vinculado ? { telefone_vinculado: true } : {}),
      mensagem: res.criado
        ? 'Cliente cadastrado com sucesso!'
        : res.telefone_vinculado
          ? 'Cliente já era cadastrado com esse CPF/CNPJ: este número foi vinculado ao cadastro dele.'
          : 'Cliente já era cadastrado — dados atualizados com sucesso!',
      cliente: res.cliente,
      ...camposDoFechamento(c, fechamento)
    });
  }

  // Cadastro / Atualização Simples (Legado)
  if (ehCadastro) {
    const endereco = params.endereco || params.address || '';
    if (!nome || !telefone) {
      return c.json(respostaDadosInvalidos([!nome ? 'Nome é obrigatório.' : 'Telefone é obrigatório.']));
    }

    let res: Awaited<ReturnType<typeof salvarOuAtualizarCliente>>;
    try {
      res = await salvarOuAtualizarCliente(c.env.DB, { nome, telefone, endereco });
    } catch (err: any) {
      return c.json(respostaErroCadastro(err));
    }

    if (conversationId && c.executionCtx) {
      c.executionCtx.waitUntil(sincronizarChatvoltCliente(c.env.DB, c.env.CHATVOLT_API_KEY, conversationId, res.cliente));
    }
    const fechamento = await fecharAposCadastro(c, conversationId, telefone);

    return c.json({
      sucesso: true,
      criado: res.criado,
      atualizado: res.atualizado,
      mensagem: res.criado ? 'Cliente cadastrado com sucesso!' : 'Cliente já era cadastrado — dados atualizados com sucesso!',
      cliente: res.cliente,
      ...camposDoFechamento(c, fechamento)
    });
  }

  // Consulta por Telefone ou Nome
  let cliente: any = null;
  let encontrados: any[] = [];

  // A tool da primeira interação manda {user-phone-number} sem valor ou nada: o
  // telefone vem do contato da conversa, cujo id o Chatvolt manda no cabeçalho
  let telefoneConsulta = telefone;
  const conversaConsulta = conversationId || c.req.header('conversationId') || '';
  if (!/\d/.test(telefone) && !nome && ehConversaChatvolt(conversaConsulta) && c.env.CHATVOLT_API_KEY) {
    telefoneConsulta = await obterTelefoneConversaChatvolt(conversaConsulta, c.env.CHATVOLT_API_KEY, LIMITE_LEITURA_CHATVOLT_MS) || '';
    console.log(`[Cliente] ${conversaConsulta}: telefone pela conversa = ${telefoneConsulta || 'não encontrado'}`);
  }

  if (telefoneConsulta) {
    cliente = await buscarClientePorTelefone(c.env.DB, telefoneConsulta);
    if (cliente) encontrados = [cliente];
  } else if (nome) {
    encontrados = await buscarClientePorNome(c.env.DB, nome);
    if (encontrados.length > 0) cliente = encontrados[0];
  }

  const existe = !!cliente;
  if (existe && conversaConsulta && c.executionCtx) {
    c.executionCtx.waitUntil(sincronizarChatvoltCliente(c.env.DB, c.env.CHATVOLT_API_KEY, conversaConsulta, cliente));
  }
  // revendedor aprovado (achado pelo telefone, nunca pelo nome) vai direto para a equipe
  if (existe && telefoneConsulta && revendaAprovada(cliente)) {
    const revendaEquipe = await passarRevendaParaEquipe(c, { conversationId: conversaConsulta, cliente }, 'consulta do cliente');
    if (revendaEquipe) return c.json({ ...revendaEquipe, existe: true, cliente, canal_padrao: 'Revenda' });
  }

  return c.json({
    sucesso: true,
    existe,
    mensagem: existe
      ? `Cliente já cadastrado (${encontrados.length} registro(s) encontrado(s)).`
      : 'Cliente não encontrado na base.',
    total_encontrados: encontrados.length,
    cliente: cliente || null,
    // PF/PJ não libera Revenda: só revenda_aprovada (marcada pela equipe)
    ...(existe ? { revenda_aprovada: revendaAprovada(cliente), canal_padrao: revendaAprovada(cliente) ? 'Revenda' : 'Cliente' } : {}),
    encontrados
  });
};

app.all('/api/chatbot/cliente', handleChatbotCliente);
app.all('/api/chatbot/consultar-cliente', handleChatbotCliente);
app.all('/api/chatbot/cadastrar-cliente', handleChatbotCliente);

app.get('/api/chatbot/cep', async (c) => {
  const cepParam = c.req.query('cep') || '';
  const resultado = await buscarEnderecoPorCep(cepParam);
  if (!resultado.ok) {
    return c.json({
      sucesso: false,
      codigo: resultado.motivo,
      mensagem: resultado.motivo === 'CEP_API_INDISPONIVEL'
        ? 'Não foi possível consultar o CEP no momento. Siga com o cadastro normalmente; o endereço ficará pendente para a equipe completar.'
        : 'Não foi possível localizar o CEP. Atendimento humano necessário.'
    }, 200);
  }
  return c.json({ sucesso: true, ...resultado.endereco });
});

// Catálogo: confere o canal pedido e o do catálogo encontrado (a chave pode
// apontar para um catálogo de Revenda mesmo com canal=Cliente)
const autorizarCanalCatalogo = async (db: D1Database, params: any, canal: any) => {
  const autorizacao = await verificarAutorizacaoRevenda(db, { ...identificacaoDaRequisicao(params), canal });
  return autorizacao.ok ? null : autorizacao.resposta;
};

// Envio de Catálogo para Chatvolt
app.all('/api/chatbot/enviar-catalogo', async (c) => {
  let params: any = {};
  if (c.req.method === 'POST') {
    params = await c.req.json().catch(() => ({}));
  } else {
    params = c.req.query();
  }

  const conversationId = params.conversationId || params.conversation_id || params.telefone || params.chave || '';
  const catalogoChave = (params.catalogo || params.chave || params.nome || params.termo || 'tortas_cliente').trim();
  const apiKey = params.token || c.env.CHATVOLT_API_KEY;

  if (!conversationId) {
    return c.json({ sucesso: false, erro: 'conversationId ou telefone é obrigatório.' }, 400);
  }
  // revendedor aprovado: a equipe atende (e manda o catálogo de Revenda se ele pedir)
  const revendaEquipe = await passarRevendaParaEquipe(
    c, { conversationId: String(params.conversationId || params.conversation_id || c.req.header('conversationId') || ''), telefone: String(params.telefone || '') }, 'pedido de catálogo'
  );
  if (revendaEquipe) return c.json(revendaEquipe);

  params.canal = await canalDaChamada(c.env.DB, { ...identificacaoDaRequisicao(params), canal: params.canal });
  const bloqueioCanal = await autorizarCanalCatalogo(c.env.DB, params, params.canal);
  if (bloqueioCanal) return c.json(bloqueioCanal);
  const canal: string = normalizarCanal(params.canal) || 'Cliente';

  // 1. Busca no Banco de Dados D1 (Prioridade Total aos links do Google Drive salvos)
  let catDb = await buscarCatalogoFlexivelDB(c.env.DB, catalogoChave, canal);

  // 2. Se não encontrou no D1, busca nos canônicos
  let catCanonico = CATALOGOS_CANONICOS[catalogoChave.toLowerCase()];
  if (!catCanonico && !catDb) {
    catCanonico = CATALOGOS_CANONICOS[`${catalogoChave.toLowerCase()}_${canal.toLowerCase()}`];
  }

  // Fallback padrão se não achar nenhum
  if (!catDb && !catCanonico) {
    catCanonico = canal.toLowerCase() === 'revenda' ? CATALOGOS_CANONICOS['tortas_revenda'] : CATALOGOS_CANONICOS['tortas_cliente'];
  }

  const canalCatalogo = catDb?.canal || catCanonico?.canal;
  if (normalizarCanal(canalCatalogo) === 'Revenda' && canal !== 'Revenda') {
    const bloqueio = await autorizarCanalCatalogo(c.env.DB, params, 'Revenda');
    if (bloqueio) return c.json(bloqueio);
  }

  const tituloFinal = catDb?.titulo || catCanonico?.titulo || 'Catálogo Casa do Doce';
  const nomeArquivo = catDb?.nome_arquivo || catCanonico?.nome_arquivo || 'Catalogo_CasaDoDoce.pdf';
  const linkDownload = catDb?.link_download || catDb?.url_publica || catCanonico?.drive_url;
  const linkVisualizacao = catDb?.link_visualizacao || catCanonico?.drive_view_url;
  const tamanhoBytes = catDb?.tamanho_bytes || catCanonico?.size_bytes;
  const tamanhoFormatado = catDb?.tamanho_formatado || catCanonico?.tamanho;

  const msgPadrao = `Aqui está o ${tituloFinal} da Casa do Doce em PDF! 🍰📄\n\nCaso prefira abrir diretamente no navegador:\n🔗 ${linkVisualizacao}`;
  const msgFinal = params.mensagem || msgPadrao;

  const resultado = await dispararEnvioChatvolt(conversationId, {
    url: linkDownload,
    name: nomeArquivo,
    mimeType: 'application/pdf',
    size: tamanhoBytes
  }, msgFinal, apiKey);

  // Workers Logs: o que a IA pediu e o que foi enviado (para investigar catálogo errado ou falha)
  console.log(JSON.stringify({
    evento: 'ENVIAR_CATALOGO', conversationId, pedido: catalogoChave, canal,
    enviado: catDb?.chave || catCanonico?.chave, sucesso: resultado.success, erro: resultado.error
  }));

  return c.json({
    sucesso: resultado.success,
    mensagem: resultado.success
      ? 'Catálogo em PDF enviado com sucesso no WhatsApp!'
      : (resultado.error || 'Falha ao disparar envio do catálogo'),
    catalogo: {
      chave: catDb?.chave || catCanonico?.chave,
      titulo: tituloFinal,
      canal: catDb?.canal || catCanonico?.canal,
      nome_arquivo: nomeArquivo,
      google_drive_id: catDb?.google_drive_id || catCanonico?.google_drive_id,
      link_download: linkDownload,
      link_visualizacao: linkVisualizacao,
      tamanho_bytes: tamanhoBytes,
      tamanho: tamanhoFormatado
    },
    chatvolt_detalhes: resultado,
    atendimento: calcularStatusAtendimento()
  });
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
    const catalogoChave = (payload.nome || payload.catalogo || payload.termo || 'tortas_cliente').trim();
    const bloqueioCanal = await autorizarCanalCatalogo(c.env.DB, payload, payload.canal || 'Cliente');
    if (bloqueioCanal) return c.json(bloqueioCanal);
    const canal: string = normalizarCanal(payload.canal) || 'Cliente';

    let catDb = await buscarCatalogoFlexivelDB(c.env.DB, catalogoChave, canal);
    let catDef = CATALOGOS_CANONICOS[catalogoChave.toLowerCase()] || 
                 CATALOGOS_CANONICOS[`${catalogoChave.toLowerCase()}_${canal.toLowerCase()}`] || 
                 (catDb ? null : (canal.toLowerCase() === 'revenda' ? CATALOGOS_CANONICOS['tortas_revenda'] : CATALOGOS_CANONICOS['tortas_cliente']));
    if (normalizarCanal(catDb?.canal || catDef?.canal) === 'Revenda' && canal !== 'Revenda') {
      const bloqueio = await autorizarCanalCatalogo(c.env.DB, payload, 'Revenda');
      if (bloqueio) return c.json(bloqueio);
    }

    const tituloFinal = catDb?.titulo || catDef?.titulo || 'Catálogo Casa do Doce';
    const nomeArquivo = catDb?.nome_arquivo || catDef?.nome_arquivo || 'Catalogo_CasaDoDoce.pdf';
    const linkDownload = catDb?.link_download || catDb?.url_publica || catDef?.drive_url;
    const linkVisualizacao = catDb?.link_visualizacao || catDef?.drive_view_url;
    const tamanhoBytes = catDb?.tamanho_bytes || catDef?.size_bytes;

    const msg = payload.mensagem || `Aqui está o ${tituloFinal} da Casa do Doce em PDF! 🍰📄\n\nLink no navegador: ${linkVisualizacao}`;
    const resultado = await dispararEnvioChatvolt(chave, {
      url: linkDownload,
      name: nomeArquivo,
      mimeType: 'application/pdf',
      size: tamanhoBytes
    }, msg, payload.token || c.env.CHATVOLT_API_KEY);

    return c.json({
      sucesso: resultado.success,
      mensagem: resultado.success ? 'Catálogo enviado com sucesso!' : (resultado.error || 'Falha ao enviar catálogo'),
      catalogo: {
        titulo: tituloFinal,
        nome_arquivo: nomeArquivo,
        link_download: linkDownload,
        link_visualizacao: linkVisualizacao
      },
      chatvolt: resultado
    });
  }

  // 3. Buscar Produtos
  if (acao === 'produtos' || acao === 'buscar_produtos') {
    const autorizacao = await verificarAutorizacaoRevenda(c.env.DB, {
      ...identificacaoDaRequisicao(payload),
      canal: payload.canal || 'Cliente'
    });
    if (!autorizacao.ok) return c.json({ ...autorizacao.resposta, total: 0, produtos: [] });
    const { total, produtos } = await buscarProdutos(c.env.DB, {
      termo: payload.termo || payload.q || payload.busca || '',
      canal: autorizacao.canal || 'Cliente',
      catalogo: payload.catalogo || '',
      classe: payload.classe || '',
      ativo: 1,
      limite: 20
    });
    return c.json({ sucesso: true, total, produtos: produtos.map(apresentarProduto) });
  }

  // 4. Status de Atendimento
  if (acao === 'status_atendimento' || acao === 'atendimento') {
    return c.json({ sucesso: true, atendimento: calcularStatusAtendimento() });
  }

  // 5. Consultar Carrinho
  if (acao === 'consultar_carrinho' || acao === 'carrinho') {
    if (!chave) {
      return c.json({ sucesso: false, erro: 'conversationId ou telefone é obrigatório.' }, 400);
    }
    const carrinho = await obterCarrinho(c.env.DB, chave);
    if (ehFechadoPeloConsultor(carrinho)) {
      return c.json(respostaFechadoPeloConsultor());
    }
    return c.json({
      sucesso: true,
      chave,
      carrinho: carrinho ? {
        ...carrinho,
        itens: JSON.parse(carrinho.itens_json || '[]'),
        itens_count: JSON.parse(carrinho.itens_json || '[]').length
      } : {
        chave,
        itens: [],
        total_parcial: 0.0,
        itens_count: 0,
        status: 'aberto'
      },
      atendimento: calcularStatusAtendimento()
    });
  }

  // 6. Limpar Carrinho
  if (acao === 'limpar_carrinho' || acao === 'esvaziar_carrinho') {
    if (!chave) {
      return c.json({ sucesso: false, erro: 'conversationId ou telefone é obrigatório.' }, 400);
    }
    await limparCarrinho(c.env.DB, chave);
    return c.json({
      sucesso: true,
      mensagem: 'Carrinho limpo e esvaziado com sucesso!',
      carrinho: {
        chave,
        itens: [],
        total_parcial: 0,
        itens_count: 0,
        status: 'aberto'
      },
      atendimento: calcularStatusAtendimento()
    });
  }

  // 7. Remover Item do Carrinho
  if (acao === 'remover_item' || acao === 'remover_carrinho_item') {
    if (!chave) {
      return c.json({ sucesso: false, erro: 'conversationId ou telefone é obrigatório.' }, 400);
    }
    const nome = payload.nome || payload.produto || '';
    const tamanho = payload.tamanho || '';
    const quantidadeRemover = parseQuantidade(payload.quantidade, 0);

    if (!nome) {
      return c.json({ sucesso: false, erro: 'Nome do produto a remover é obrigatório.' }, 400);
    }

    const carrinhoAtual = await obterCarrinho(c.env.DB, chave);
    if (!carrinhoAtual || !carrinhoAtual.itens_json) {
      return c.json({ sucesso: false, erro: 'Carrinho não encontrado ou já está vazio.' }, 404);
    }

    let itens: any[] = [];
    try { itens = JSON.parse(carrinhoAtual.itens_json); } catch {}

    const itemIndex = itens.findIndex(i =>
      normalizeText(i.nome) === normalizeText(nome) &&
      (!tamanho || (i.tamanho || '').toUpperCase() === tamanho.toUpperCase())
    );

    if (itemIndex === -1) {
      return c.json({
        sucesso: false,
        erro: `Item "${nome}" não encontrado no carrinho.`,
        carrinho: { chave, itens, total_parcial: carrinhoAtual.total_parcial, itens_count: itens.length }
      }, 404);
    }

    const itemAlvo = itens[itemIndex];
    if (quantidadeRemover > 0 && quantidadeRemover < itemAlvo.quantidade) {
      itemAlvo.quantidade -= quantidadeRemover;
      itemAlvo.subtotal = itemAlvo.quantidade * (itemAlvo.preco_numerico || 0);
    } else {
      itens.splice(itemIndex, 1);
    }

    const totalParcial = itens.reduce((sum, item) => sum + (item.subtotal || 0), 0);

    await salvarCarrinho(c.env.DB, {
      chave,
      conversation_id: carrinhoAtual.conversation_id || chave,
      telefone: carrinhoAtual.telefone,
      cliente: carrinhoAtual.cliente,
      endereco: carrinhoAtual.endereco,
      itens_json: JSON.stringify(itens),
      total_parcial: totalParcial,
      status: 'aberto'
    });

    return c.json({
      sucesso: true,
      mensagem: `Item "${nome}" removido/atualizado com sucesso!`,
      carrinho: {
        chave,
        itens,
        total_parcial: totalParcial,
        itens_count: itens.length
      },
      atendimento: calcularStatusAtendimento()
    });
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

export default {
  fetch: async (req: Request, env: Env, ctx: ExecutionContext) =>
    app.fetch(await comTelefoneDaConversa(req, env), env, ctx)
};
