// Testes de integração do carrinho em lote (validar-lote / adicionar-lote) e do
// endpoint antigo de item, contra uma API rodando com o catálogo real.
// NUNCA apontar para produção: grava carrinhos e pedidos de teste.
//
// Uso (banco local isolado):
//   cd backend && npx wrangler dev --local --persist-to .wrangler/teste --port 8788
//   node scripts/test_carrinho_lote.js            (BASE_URL padrão: http://127.0.0.1:8788)
import assert from 'node:assert';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8788';
if (/workers\.dev|casadodoce\.com/.test(BASE_URL)) {
  console.error('Recusado: este teste grava dados e não pode rodar contra produção.');
  process.exit(1);
}

const rodada = Date.now().toString(36);
let seq = 0;
const novaConversa = () => `teste-lote-${rodada}-${++seq}`;
const ENCOMENDA = {
  data_encomenda: '2026-12-15',
  retirada_ou_entrega: 'retirada',
  loja: 'Cocal do Sul',
  periodo_entrega: 'tarde',
  horario_entrega: '15:00'
};

async function post(rota, body) {
  const res = await fetch(`${BASE_URL}${rota}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const json = await res.json();
  return { status: res.status, ...json };
}
const validar = (conversationId, itens, extra = {}) =>
  post('/api/chatbot/carrinho/validar-lote', { conversationId, canal: 'Cliente', itens, ...ENCOMENDA, ...extra });
const adicionar = (conversationId, itens, extra = {}) =>
  post('/api/chatbot/carrinho/adicionar-lote', {
    conversationId, canal: 'Cliente', sourceMessageId: `msg-${++seq}`, requestId: `req-${seq}`, itens, ...ENCOMENDA, ...extra
  });
const carrinho = async (conversationId) => (await post('/api/chatbot/carrinho', { conversationId })).carrinho;

// Clientes criados pelo painel: o fechamento exige cadastro (achado pelo telefone)
let authAdmin = null;
async function criarCliente(nome) {
  if (!authAdmin) {
    const login = await post('/api/auth/login', {
      email: process.env.ADMIN_EMAIL || 'admin@casadodoce.com.br',
      senha: process.env.ADMIN_SENHA || 'SenhaForteSegura123!'
    });
    authAdmin = { 'Content-Type': 'application/json', Authorization: `Bearer ${login.token}` };
  }
  const telefone = `4898${String(Date.now() + ++seq).slice(-7)}`;
  const criado = await (await fetch(`${BASE_URL}/api/admin/clientes`, {
    method: 'POST', headers: authAdmin, body: JSON.stringify({ nome: `${nome} ${rodada}`, telefone, tipo_pessoa: 'PJ' })
  })).json();
  assert.equal(criado.sucesso, true, JSON.stringify(criado));
  return { ...criado.cliente, telefone };
}

// Revenda exige cliente com revenda_aprovada (migração 0013): cria um pelo painel
let telefoneRevenda = null;
async function revendaAprovada() {
  if (telefoneRevenda) return { canal: 'Revenda', telefone: telefoneRevenda };
  const { id, telefone } = await criarCliente('Revenda teste lote');
  const aprovado = await (await fetch(`${BASE_URL}/api/admin/clientes/${id}/revenda`, {
    method: 'PATCH', headers: authAdmin, body: JSON.stringify({ revenda_aprovada: true, observacao: 'teste lote' })
  })).json();
  assert.equal(aprovado.sucesso, true, JSON.stringify(aprovado));
  telefoneRevenda = telefone;
  return { canal: 'Revenda', telefone };
}
const pendencia = (r, i = 0) => r.pendencias?.[i];

const testes = [];
const teste = (nome, fn) => testes.push({ nome, fn });

// --- exemplos da especificação ---

teste('1. Doce sem tamanho entra no M (padrão da casa); tamanho dito continua valendo', async () => {
  const r = await validar(novaConversa(), [{ nome: 'beijinho', quantidade: 20 }, { nome: 'brigadeiro', tamanho: 'G', quantidade: 10 }]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.deepEqual(r.itens.map(i => [i.nome, i.tamanho]), [['BEIJINHO', 'M'], ['BRIGADEIRO', 'G']]);
  // Revenda sem tamanho: G; camuflado (sem G) fica no M
  const rev = await validar(novaConversa(), [{ nome: 'beijinho', quantidade: 20 }, { nome: 'ameixa', quantidade: 10 }], await revendaAprovada());
  assert.equal(rev.sucesso, true, JSON.stringify(rev));
  assert.deepEqual(rev.itens.map(i => i.tamanho), ['G', 'M']);
  // fora dos doces o tamanho continua sendo perguntado (torta decorada, cesta)
  const t = pendencia(await validar(novaConversa(), [{ nome: 'torta decorada', quantidade: 1 }]));
  assert.notEqual(t, undefined);
});

teste('2. Ameixa G -> TAMANHO_INVALIDO com opções P, M (do banco, não fixas)', async () => {
  const r = await validar(novaConversa(), [{ nome: 'Ameixa', tamanho: 'G', quantidade: 10 }]);
  const p = pendencia(r);
  assert.equal(p.codigo, 'TAMANHO_INVALIDO');
  assert.deepEqual(p.opcoes, ['P', 'M']);
  // e Ameixa sem tamanho entra no M
  const r2 = await validar(novaConversa(), [{ nome: 'Ameixa', quantidade: 10 }]);
  assert.equal(r2.itens[0].tamanho, 'M', JSON.stringify(r2));
});

teste('3. Caixa de Doces sem opção -> VARIACAO_OBRIGATORIA 2/4/6/9/12; "6" resolve', async () => {
  const r = await validar(novaConversa(), [{ nome: 'caixa de doces', quantidade: 1 }]);
  const p = pendencia(r);
  assert.equal(p.codigo, 'VARIACAO_OBRIGATORIA');
  assert.deepEqual(p.opcoes, ['Caixa com 2 doces', 'Caixa com 4 doces', 'Caixa com 6 doces', 'Caixa com 9 doces', 'Caixa com 12 doces']);
  assert.equal(p.opcoes_detalhe.length, 5);
  const ok = await validar(novaConversa(), [{ nome: 'caixa de doces', variacao: '6', quantidade: 1 }]);
  assert.equal(ok.sucesso, true, JSON.stringify(ok));
  assert.equal(ok.itens[0].preco_numerico, 29.9);
});

teste('4. Bolo de Laranja sem peso -> PESO_OBRIGATORIO (nunca assume 1 kg)', async () => {
  for (const item of [{ nome: 'bolo de laranja', quantidade: 1 }, { nome: 'bolo de laranja' }, { nome: 'bolo de laranja', quantidade: 1, unidade: 'unidade' }]) {
    const r = await validar(novaConversa(), [item]);
    const p = pendencia(r);
    assert.equal(p.codigo, 'PESO_OBRIGATORIO', JSON.stringify(item));
    assert.equal(p.mensagem, 'Você deseja quantos kg de Bolo de Laranja?');
  }
});

teste('5. "1 bolo de laranja de 2 kg" -> quantidade 2, unidade kg, R$ 78,00; peso em tamanho é recusado', async () => {
  const r = await validar(novaConversa(), [{ nome: 'BOLO DE LARANJA', quantidade: 2, unidade: 'kg', tamanho: '' }]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  const i = r.itens[0];
  assert.equal(i.nome, 'BOLO DE LARANJA');
  assert.equal(i.quantidade, 2);
  assert.equal(i.unidade, 'kg');
  assert.equal(i.tamanho, '');
  assert.equal(i.subtotal, 78);
  assert.equal(i.observacao, undefined);
  // 500 g vira 0,5 kg
  const g = await validar(novaConversa(), [{ nome: 'bolo de laranja', quantidade: 500, unidade: 'g' }]);
  assert.equal(g.itens[0].quantidade, 0.5);
  const errado = await validar(novaConversa(), [{ nome: 'bolo de laranja', quantidade: 1, tamanho: '2kg' }]);
  assert.equal(pendencia(errado).codigo, 'TAMANHO_INVALIDO');
  assert.equal(pendencia(errado).campo, 'tamanho');
});

teste('6. Rosado sem tamanho = doce M (nunca cai no copinho); Rosado M resolve o doce', async () => {
  const r = await validar(novaConversa(), [{ nome: 'rosado', quantidade: 30 }]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.itens[0].tamanho, 'M');
  assert.equal(r.itens[0].preco_numerico, 1.9);
  // uva sem tamanho: pergunta só qual uva, sem preço nem tamanho repetido nas opções
  const u = pendencia(await validar(novaConversa(), [{ nome: 'uva', quantidade: 5 }]));
  assert.equal(u.codigo, 'VARIACAO_OBRIGATORIA', JSON.stringify(u));
  assert.deepEqual(u.opcoes, ['UVA AO LEITE', 'UVA BRANCO']);
  const m = await validar(novaConversa(), [{ nome: 'rosado', tamanho: 'M', quantidade: 30 }]);
  assert.equal(m.sucesso, true, JSON.stringify(m));
  assert.equal(m.itens[0].preco_numerico, 1.9);
  assert.equal(m.itens[0].subtotal, 57);
});

teste('7. Lista com erro no terceiro item -> nenhum item entra no carrinho', async () => {
  const conv = novaConversa();
  const r = await adicionar(conv, [
    { nome: 'brigadeiro', tamanho: 'P', quantidade: 10 },
    { nome: 'bolo de laranja', quantidade: 2, unidade: 'kg' },
    { nome: 'produto que nao existe xyz', quantidade: 1 }
  ]);
  assert.equal(r.codigo, 'ITENS_PENDENTES');
  assert.equal(r.pendencias.length, 1);
  assert.equal(r.pendencias[0].indice, 2);
  assert.equal(r.pendencias[0].codigo, 'PRODUTO_NAO_ENCONTRADO');
  assert.equal(r.itens_validos, 2);
  assert.equal((await carrinho(conv)).itens.length, 0);
});

teste('8. Mesma mensagem processada de novo -> resultado anterior, sem duplicar itens', async () => {
  const conv = novaConversa();
  const corpo = {
    conversationId: conv, canal: 'Cliente', sourceMessageIds: ['m-b', 'm-a'], requestId: 'req-1',
    itens: [{ nome: 'brigadeiro', tamanho: 'P', quantidade: 10 }], ...ENCOMENDA
  };
  const r1 = await post('/api/chatbot/carrinho/adicionar-lote', corpo);
  assert.equal(r1.sucesso, true, JSON.stringify(r1));
  // mesmos IDs em outra ordem e outro requestId: é a mesma operação
  const r2 = await post('/api/chatbot/carrinho/adicionar-lote', { ...corpo, sourceMessageIds: ['m-a', 'm-b'], requestId: 'req-2' });
  assert.equal(r2.sucesso, true);
  assert.equal(r2.duplicado, true);
  assert.equal(r2.mensagem, 'Esta operação já foi processada.');
  assert.equal(r2.carrinho.itens[0].quantidade, 10);
  const c = await carrinho(conv);
  assert.equal(c.itens.length, 1);
  assert.equal(c.itens[0].quantidade, 10);
  // mensagem diferente do cliente continua sendo outra solicitação
  const r3 = await post('/api/chatbot/carrinho/adicionar-lote', { ...corpo, sourceMessageIds: ['m-c'], requestId: 'req-3' });
  assert.equal(r3.duplicado, undefined);
  assert.equal((await carrinho(conv)).itens[0].quantidade, 20);
});

// --- demais regras ---

teste('9. Produto inexistente no endpoint antigo -> PRODUTO_NAO_ENCONTRADO e nada gravado', async () => {
  const conv = novaConversa();
  const r = await post('/api/chatbot/carrinho/item', { conversationId: conv, canal: 'Cliente', nome: 'Torta de Unicórnio Lunar', quantidade: 1 });
  assert.equal(r.sucesso, false);
  assert.equal(r.codigo, 'PRODUTO_NAO_ENCONTRADO');
  assert.equal(r.item, 'Torta de Unicórnio Lunar');
  assert.equal(r.mensagem, 'O produto não foi encontrado no catálogo.');
  assert.equal((await carrinho(conv)).itens.length, 0);
});

teste('10. Preço enviado pelo bot é ignorado; produto_id precisa bater com nome/canal/tamanho', async () => {
  const conv = novaConversa();
  const r = await post('/api/chatbot/carrinho/item', {
    conversationId: conv, canal: 'Cliente', nome: 'brigadeiro', tamanho: 'P', quantidade: 10, preco: 'R$ 0,01', preco_numerico: 0.01, subtotal: 0.1
  });
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.carrinho.itens[0].preco_numerico, 1.7);
  assert.equal(r.carrinho.total_parcial, 17);
  const idBrigadeiroP = r.carrinho.itens[0].produto_id;
  const nomeErrado = await validar(novaConversa(), [{ nome: 'beijinho', produto_id: idBrigadeiroP, quantidade: 1 }]);
  assert.equal(pendencia(nomeErrado).codigo, 'PRODUTO_DIVERGENTE');
  const tamanhoErrado = await validar(novaConversa(), [{ nome: 'brigadeiro', produto_id: idBrigadeiroP, tamanho: 'G', quantidade: 1 }]);
  assert.equal(pendencia(tamanhoErrado).codigo, 'PRODUTO_DIVERGENTE');
  const canalErrado = await validar(novaConversa(), [{ produto_id: idBrigadeiroP, quantidade: 1 }], await revendaAprovada());
  assert.equal(pendencia(canalErrado).codigo, 'PRODUTO_DIVERGENTE');
  assert.equal(pendencia(canalErrado).campo, 'canal');
});

teste('11. Canal: ausente -> Cliente (contato sem cadastro); Revenda usa preço de Revenda; carrinho não mistura canais', async () => {
  const semCanal = await post('/api/chatbot/carrinho/validar-lote', { conversationId: novaConversa(), itens: [{ nome: 'beijinho', tamanho: 'P', quantidade: 1 }] });
  assert.equal(semCanal.canal, 'Cliente', JSON.stringify(semCanal));
  const antigoSemCanal = await post('/api/chatbot/carrinho/item', { conversationId: novaConversa(), nome: 'beijinho', tamanho: 'P', quantidade: 1 });
  assert.equal(antigoSemCanal.carrinho.canal, 'Cliente', JSON.stringify(antigoSemCanal));
  const conv = novaConversa();
  const rev = await adicionar(conv, [{ nome: 'beijinho', tamanho: 'P', quantidade: 100 }], { ...(await revendaAprovada()), canal: 'revenda' });
  assert.equal(rev.sucesso, true, JSON.stringify(rev));
  assert.equal(rev.carrinho.itens[0].preco_numerico, 1.45);
  assert.equal(rev.carrinho.canal, 'Revenda');
  const misturado = await adicionar(conv, [{ nome: 'beijinho', tamanho: 'P', quantidade: 1 }], { canal: 'Cliente' });
  assert.equal(misturado.codigo, 'CANAL_DIVERGENTE');
});

teste('12. Lote soma ao carrinho existente e persiste data, período, horário, loja e canal', async () => {
  const conv = novaConversa();
  await adicionar(conv, [{ nome: 'brigadeiro', tamanho: 'P', quantidade: 10 }]);
  const r = await adicionar(conv, [{ nome: 'brigadeiros', tamanho: 'p', quantidade: 5 }, { nome: 'beijinho m', quantidade: 20 }]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  const c = await carrinho(conv);
  assert.equal(c.itens.length, 2);
  assert.equal(c.itens.find(i => i.nome === 'BRIGADEIRO').quantidade, 15);
  assert.equal(c.itens.find(i => i.nome === 'BEIJINHO').tamanho, 'M');
  assert.equal(c.total_parcial, 15 * 1.7 + 20 * 1.9);
  assert.equal(c.data_encomenda, '2026-12-15');
  assert.equal(c.retirada_ou_entrega, 'Retirada'); // gravado padronizado (o painel compara com Retirada/Entrega)
  assert.equal(c.loja, 'Cocal do Sul');
  assert.equal(c.periodo_entrega, 'tarde');
  assert.equal(c.horario_entrega, '15:00');
  assert.equal(c.canal, 'Cliente');
});

teste('13. validar-lote não grava nada', async () => {
  const conv = novaConversa();
  const r = await validar(conv, [{ nome: 'brigadeiro', tamanho: 'G', quantidade: 10 }]);
  assert.equal(r.sucesso, true);
  assert.equal(r.codigo, 'LOTE_VALIDO');
  assert.equal(r.total_lote, 25);
  const c = await carrinho(conv);
  assert.equal(c.itens.length, 0);
  assert.equal(c.data_encomenda, undefined);
});

teste('14. Sob consulta/personalizado não bloqueia; "torta decorada" sem tamanho pede a opção', async () => {
  const amb = await validar(novaConversa(), [{ nome: 'torta decorada', quantidade: 1 }]);
  assert.equal(pendencia(amb).codigo, 'VARIACAO_OBRIGATORIA');
  // a de Natal (catálogo de Natal 2026) também é torta decorada
  assert.deepEqual([...pendencia(amb).opcoes].sort(), ['TORTA DECORADA DE NATAL', 'TORTA DECORADA G', 'TORTA DECORADA M', 'TORTA DECORADA P']);
  const conv = novaConversa();
  const r = await adicionar(conv, [{ nome: 'torta decorada', tamanho: 'P', quantidade: 1, observacao: 'tema futebol' }, { nome: 'brigadeiro', tamanho: 'P', quantidade: 10 }]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.itens_adicionados[0].nome, 'TORTA DECORADA P');
  assert.equal(r.itens_adicionados[0].preco_sob_consulta, true);
  assert.ok(r.avisos.some(a => a.indice === 0));
});

teste('15. Data/horário inválidos viram pendência junto com as dos itens', async () => {
  const r = await validar(novaConversa(), [{ nome: 'ameixa', tamanho: 'G', quantidade: 5 }], { data_encomenda: '2026-12-25' });
  assert.equal(r.codigo, 'ITENS_PENDENTES');
  const codigos = r.pendencias.map(p => p.codigo).sort();
  assert.deepEqual(codigos, ['DATA_LOJA_FECHADA', 'TAMANHO_INVALIDO']);
  assert.equal(r.pendencias.find(p => p.codigo === 'DATA_LOJA_FECHADA').campo, 'data_encomenda');
});

teste('16. adicionar-lote exige sourceMessageId e requestId', async () => {
  const base = { conversationId: novaConversa(), canal: 'Cliente', itens: [{ nome: 'brigadeiro', tamanho: 'P', quantidade: 1 }] };
  const semOrigem = await post('/api/chatbot/carrinho/adicionar-lote', { ...base, requestId: 'r' });
  assert.equal(semOrigem.status, 400);
  assert.equal(semOrigem.codigo, 'SOURCE_MESSAGE_ID_OBRIGATORIO');
  const semRequest = await post('/api/chatbot/carrinho/adicionar-lote', { ...base, sourceMessageId: 's' });
  assert.equal(semRequest.codigo, 'REQUEST_ID_OBRIGATORIO');
});

teste('17. Fechamento usa período e horário salvos no carrinho; limpar apaga os dados da encomenda', async () => {
  const conv = novaConversa();
  await adicionar(conv, [{ nome: 'brigadeiro', tamanho: 'P', quantidade: 10 }]);
  const { telefone } = await criarCliente('Teste Lote');
  const pedido = await post('/api/chatbot/pedido', { conversationId: conv, telefone });
  assert.equal(pedido.sucesso, true, JSON.stringify(pedido));
  assert.equal(pedido.pedido.periodo_entrega, 'tarde');
  assert.equal(pedido.pedido.horario_entrega, '15:00');
  // carrinho de pedido fechado não volta para o próximo pedido
  const novo = await adicionar(conv, [{ nome: 'beijinho', tamanho: 'G', quantidade: 2 }]);
  assert.equal(novo.carrinho.itens.length, 1);
  await post('/api/chatbot/carrinho/limpar', { conversationId: conv });
  const c = await carrinho(conv);
  assert.equal(c.itens.length, 0);
  assert.equal(c.data_encomenda, null);
  assert.equal(c.periodo_entrega, null);
  assert.equal(c.canal, null);
});

teste('18. Nome genérico com vários produtos ("nozes") não escolhe o primeiro', async () => {
  const r = await validar(novaConversa(), [{ nome: 'nozes', tamanho: 'P', quantidade: 10 }]);
  const p = pendencia(r);
  assert.equal(p.codigo, 'VARIACAO_OBRIGATORIA');
  assert.equal(p.campo, 'produto');
  assert.ok(p.opcoes.includes('NOZES AO LEITE'));
  const escolhido = await validar(novaConversa(), [{ nome: 'nozes', variacao: 'ao leite', tamanho: 'P', quantidade: 10 }]);
  assert.equal(escolhido.sucesso, true, JSON.stringify(escolhido));
  assert.equal(escolhido.itens[0].nome, 'NOZES AO LEITE');
});

teste('19. Mini quiche: sem "sem lactose" é a tradicional; plural e nome exato do catálogo resolvem', async () => {
  const nomeDe = async (item) => {
    const r = await validar(novaConversa(), [{ quantidade: 10, ...item }]);
    assert.equal(r.sucesso, true, JSON.stringify(r));
    return r.itens[0].nome;
  };
  assert.equal(await nomeDe({ nome: 'MINI QUICHE', variacao: 'Frango' }), 'MINI QUICHES (Frango)');
  assert.equal(await nomeDe({ nome: 'mini quiche frango' }), 'MINI QUICHES (Frango)');
  assert.equal(await nomeDe({ nome: 'MINI QUICHE SEM LACTOSE', variacao: 'Frango' }), 'MINI QUICHE SEM LACTOSE E SEM TRIGO (Frango)');
  assert.equal(await nomeDe({ nome: 'QUICHES (Frango)' }), 'QUICHES (Frango)');
  assert.equal(await nomeDe({ nome: 'FUDGES', variacao: 'a unidade' }), 'FUDGES (a unidade)');
  // sem sabor: só as 5 tradicionais
  const p = pendencia(await validar(novaConversa(), [{ nome: 'MINI QUICHE', quantidade: 10 }]));
  assert.equal(p.codigo, 'VARIACAO_OBRIGATORIA');
  assert.equal(p.opcoes.length, 5);
  assert.ok(p.opcoes.every(o => !/lactose/i.test(o)), JSON.stringify(p.opcoes));
  // unidade x kg com o mesmo sabor: pergunta, com preço no rótulo
  const q = pendencia(await validar(novaConversa(), [{ nome: 'quiche de frango', quantidade: 1 }]));
  assert.equal(q.codigo, 'VARIACAO_OBRIGATORIA');
  assert.deepEqual(q.opcoes, ['QUICHES (Frango) - R$ 10,00 a unidade', 'QUICHE (Frango) - R$ 75,00/kg']);
});

// --- conversa cmuzxjlb70datveqo90jpbq05 (20/10/2026): descritores, "mini", macarrons e bolo para corte ---

teste('Núcleo: "Doce mini prestigio branco/ao leite" -> PRESTÍGIO P; tamanho "Mini" = P', async () => {
  const r = await validar(novaConversa(), [
    { nome: 'Doce mini prestigio branco', quantidade: 100 },
    { nome: 'Doce (Tamanho Mini): Prestigio ao Leite', quantidade: 100 },
    { nome: 'Prestigio Branco', tamanho: 'Mini', quantidade: 150 }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.deepEqual(r.itens.map(i => [i.produto_id, i.tamanho, i.quantidade]), [[48, 'P', 100], [50, 'P', 100], [48, 'P', 150]]);
});

teste('Macaron/Macarons/"Macarrons sabores variados" -> MACARRONS (411), também na busca', async () => {
  for (const nome of ['Macaron', 'macarons', 'Macarrons sabores variados']) {
    const r = await validar(novaConversa(), [{ nome, quantidade: 40 }]);
    assert.equal(r.sucesso, true, `${nome}: ${JSON.stringify(r)}`);
    assert.equal(r.itens[0].produto_id, 411);
  }
  const busca = await post('/api/chatbot/buscar-produtos', { q: 'macaron', canal: 'Cliente' });
  assert.ok(busca.produtos.some(p => p.id === 411), JSON.stringify(busca));
});

teste('Bolo para corte = torta por kg: com o sabor resolve a TORTA DE QUATRO LEITES COM MORANGO', async () => {
  const r = await validar(novaConversa(), [
    { nome: 'Bolo para corte', variacao: 'Quatro Leites e Morango', quantidade: 12, unidade: 'kg' },
    { nome: 'bolo pra corte quatro leites e morango', quantidade: 2, unidade: 'kg' },
    { nome: 'Bolo de Corte 4 leites com morango', quantidade: 3, unidade: 'kg' }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.deepEqual(r.itens.map(i => [i.produto_id, i.quantidade, i.unidade]), [[220, 12, 'kg'], [220, 2, 'kg'], [220, 3, 'kg']]);
  // sem sabor: pergunta qual torta, não escolhe
  const semSabor = await validar(novaConversa(), [{ nome: 'bolo para corte', quantidade: 12, unidade: 'kg' }]);
  assert.equal(semSabor.sucesso, false, JSON.stringify(semSabor));
  assert.ok(pendencia(semSabor).opcoes?.length > 1, JSON.stringify(pendencia(semSabor)));
  // e na busca
  const busca = await post('/api/chatbot/buscar-produtos', { q: 'bolo para corte quatro leites', canal: 'Cliente' });
  assert.ok(busca.produtos.some(p => p.id === 220), JSON.stringify(busca));
});

teste('Nome desconhecido com sabor: não adiciona, sugere parecidos com produto_id; lote inteiro fica de fora', async () => {
  const conv = novaConversa();
  const r = await adicionar(conv, [
    { nome: 'Prestigio Branco', tamanho: 'Mini', quantidade: 100 },
    { nome: 'Bolo confeitado', variacao: 'Quatro Leites e Morango', quantidade: 12, unidade: 'kg' }
  ]);
  assert.equal(r.codigo, 'ITENS_PENDENTES', JSON.stringify(r));
  const p = pendencia(r);
  assert.equal(p.indice, 1);
  assert.equal(p.codigo, 'PRODUTO_NAO_ENCONTRADO');
  assert.deepEqual(p.opcoes_detalhe.map(o => o.produto_id), [220]);
  assert.equal(p.mensagem, 'Em bolo não temos "bolo confeitado com quatro leites e morango", mas em torta temos TORTA DE QUATRO LEITES COM MORANGO - R$ 69,00/kg. Alguma dessas serve?');
  assert.match(p.mensagem_agente, /produto_id/);
  assert.equal((await carrinho(conv)).itens.length, 0);
});

teste('Entrega: grava "Entrega" padronizado e avisa que o horário é aproximado; retirada não', async () => {
  const conv = novaConversa();
  const r = await adicionar(conv, [{ nome: 'beijinho', tamanho: 'P', quantidade: 10 }], { retirada_ou_entrega: 'entrega' });
  assert.equal(r.sucesso, true, JSON.stringify(r));
  const { telefone } = await criarCliente('Teste Entrega');
  const p = await post('/api/chatbot/pedido', { conversationId: conv, telefone, endereco: 'Rua Teste, 1 - Centro' });
  assert.equal(p.sucesso, true, JSON.stringify(p));
  assert.equal(p.pedido.retirada_ou_entrega, 'Entrega');
  assert.equal(p.horario_aproximado, true);
  assert.match(p.mensagem_agente, /aproximado/);
  assert.match(p.mensagem_agente, /15:00/);

  const conv2 = novaConversa();
  await adicionar(conv2, [{ nome: 'beijinho', tamanho: 'P', quantidade: 10 }]);
  const ret = await post('/api/chatbot/pedido', { conversationId: conv2, telefone: (await criarCliente('Teste Retirada')).telefone });
  assert.equal(ret.sucesso, true, JSON.stringify(ret));
  assert.equal(ret.pedido.retirada_ou_entrega, 'Retirada');
  assert.equal(ret.horario_aproximado, undefined);
});

teste('Inexistente continua PRODUTO_NAO_ENCONTRADO sem sugestão inventada', async () => {
  const p = pendencia(await validar(novaConversa(), [{ nome: 'produto que nao existe xyz', quantidade: 1 }]));
  assert.equal(p.codigo, 'PRODUTO_NAO_ENCONTRADO');
  assert.equal(p.opcoes, undefined);
  assert.ok(Array.isArray(p.termos_buscados));
});

// --- avaliação de 20/10/2026: categoria genérica, variação ignorada, alteração de item, horário ---

teste('Categoria genérica nunca vira produto: CATEGORIA_INCOMPLETA com opções do banco e quantidade mantida', async () => {
  const casos = [
    ['SALGADINHO', 'Salgados'], ['salgadinhos', 'Salgados'], ['mini salgadinhos', 'Salgados'],
    ['salgados variados', 'Salgados'], ['salgados para festa', 'Salgados'],
    ['doce', 'Doces'], ['doces sortidos', 'Doces'], ['docinhos', 'Doces'],
    ['bolo', 'Bolos'], ['torta', 'Tortas'], ['bolo para corte', 'Tortas']
  ];
  for (const [nome, categoria] of casos) {
    const r = await validar(novaConversa(), [{ nome, quantidade: 20 }]);
    assert.equal(r.sucesso, false, `${nome}: ${JSON.stringify(r)}`);
    const p = pendencia(r);
    assert.equal(p.codigo, 'CATEGORIA_INCOMPLETA', `${nome}: ${JSON.stringify(p)}`);
    assert.equal(p.categoria, categoria, nome);
    assert.equal(p.quantidade, 20, nome);
    assert.ok(p.opcoes.length > 1 && p.opcoes.length <= 10, nome);
    // a mensagem vai direto ao cliente: pergunta, com as opções escritas como em opcoes; orientação fica em mensagem_agente
    assert.ok(p.mensagem.includes('?') && !/agente|pergunte|produto_id/i.test(p.mensagem), p.mensagem);
    assert.ok(p.opcoes.every(o => p.mensagem.includes(o)), p.mensagem);
    assert.match(p.mensagem_agente, /mantenha a quantidade/);
  }
  const todas = (p) => (p.opcoes_todas || p.opcoes).map(o => o.toUpperCase());
  // "salgadinho" = mini; as opções são do catálogo (MINI PASTÉIS DE FORNO existe), nunca os palitos
  const s = pendencia(await validar(novaConversa(), [{ nome: 'salgadinhos', quantidade: 20 }]));
  for (const o of ['MINI QUICHES', 'MINI EMPADAS', 'MINI PASTÉIS DE FORNO']) assert.ok(todas(s).includes(o), o);
  assert.ok(todas(s).every(o => o.startsWith('MINI ')), JSON.stringify(s.opcoes));
  assert.equal(s.mensagem, `Qual tipo você deseja para salgadinhos? Temos ${s.opcoes.slice(0, -1).join(', ')} ou ${s.opcoes.at(-1)}.`);
  const sv = pendencia(await validar(novaConversa(), [{ nome: 'salgados variados', quantidade: 20 }]));
  assert.ok(!todas(sv).some(o => /PALITOS/.test(o)), JSON.stringify(sv.opcoes_todas));
  // bolo pela palavra no nome, em qualquer catálogo; torta decorada aparece uma vez (grupo)
  const b = pendencia(await validar(novaConversa(), [{ nome: 'bolo', quantidade: 1.5, unidade: 'kg' }]));
  assert.ok(todas(b).includes('BOLO DE POTE BRIGADEIRO') && todas(b).includes('BOLO DE LARANJA'), JSON.stringify(b.opcoes_todas));
  assert.match(b.mensagem, /entre outras opções/);
  const t = pendencia(await validar(novaConversa(), [{ nome: 'torta', quantidade: 1.5, unidade: 'kg' }]));
  assert.equal(todas(t).filter(o => /DECORADA/.test(o)).length, 1, JSON.stringify(t.opcoes_todas));
  // cabeçalho sob consulta ("DOCES ESPECIAIS") sai das opções; produto real com o nome da classe fica
  const rev = pendencia(await validar(novaConversa(), [{ nome: 'doces', quantidade: 20 }], await revendaAprovada()));
  assert.equal(rev.codigo, 'CATEGORIA_INCOMPLETA', JSON.stringify(rev));
  assert.ok(todas(rev).includes('MINI MAÇÃ CARAMELIZADA'), JSON.stringify(rev.opcoes_todas));
  // endpoint de item: mesma regra, nada gravado
  const conv = novaConversa();
  const item = await post('/api/chatbot/carrinho/item', { conversationId: conv, canal: 'Cliente', nome: 'salgadinho', quantidade: 20 });
  assert.equal(item.sucesso, false);
  assert.equal(item.codigo, 'CATEGORIA_INCOMPLETA');
  assert.equal((await carrinho(conv)).itens.length, 0);
});

teste('Categoria + tipo: a variação diz o produto, dentro da categoria', async () => {
  const r = await validar(novaConversa(), [
    { nome: 'salgadinho', variacao: 'quiche de queijo', quantidade: 10 },
    { nome: 'mini quiches de alho-poró', quantidade: 10 },
    { nome: 'doce', variacao: 'prestigio branco', tamanho: 'P', quantidade: 50 }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.deepEqual(r.itens.map(i => i.nome), ['MINI QUICHES (Queijo)', 'MINI QUICHES (Alho poró)', 'PRESTÍGIO BRANCO']);
  // fora da categoria (coxinha só existe doce) ou inexistente: pergunta de novo, não adiciona doce como salgado
  for (const variacao of ['brigadeiro', 'coxinha', 'xyz inexistente']) {
    const p = pendencia(await validar(novaConversa(), [{ nome: 'salgadinho', variacao, quantidade: 20 }]));
    assert.equal(p.codigo, 'CATEGORIA_INCOMPLETA', `${variacao}: ${JSON.stringify(p)}`);
    assert.match(p.mensagem, new RegExp(`^Não encontramos "${variacao}" entre os salgados\\. Qual tipo`));
  }
  // torta + sabor segue a busca normal
  const tb = pendencia(await validar(novaConversa(), [{ nome: 'torta', variacao: 'bombom', quantidade: 1.5, unidade: 'kg' }]));
  assert.deepEqual(tb.opcoes, ['TORTA BOMBOM', 'TORTA BOMBOM COM MORANGO']);
  // nomes de produto com palavra de categoria continuam normais
  const n = await validar(novaConversa(), [{ nome: 'bolo de laranja', quantidade: 1, unidade: 'kg' }, { nome: 'caixa de doces', variacao: '6', quantidade: 1 }]);
  assert.equal(n.sucesso, true, JSON.stringify(n));
});

// --- conversa de 23/10/2026 (Mercearia da Ju): 500 doces ---

teste('Linha oferecida em "doces" ("Doces Simples") pergunta quais itens dela, não PRODUTO_NAO_ENCONTRADO', async () => {
  for (const entrada of [{ nome: 'Doces simples' }, { nome: 'doce simples' }, { nome: 'doce', variacao: 'simples' }]) {
    const p = pendencia(await validar(novaConversa(), [{ ...entrada, quantidade: 500 }]));
    assert.equal(p.codigo, 'CATEGORIA_INCOMPLETA', `${JSON.stringify(entrada)}: ${JSON.stringify(p)}`);
    assert.equal(p.classe, 'DOCES SIMPLES', JSON.stringify(p));
    assert.equal(p.quantidade, 500);
    const todas = (p.opcoes_todas || p.opcoes).map(o => o.toUpperCase());
    assert.ok(todas.includes('BRIGADEIRO') && todas.includes('BEIJINHO'), JSON.stringify(todas));
    assert.match(p.mensagem, /^Quais doces simples você deseja e quantos de cada\? Temos /);
    assert.ok(p.opcoes.every(o => p.mensagem.includes(o)), p.mensagem);
  }
  // inexistente continua inexistente
  assert.equal(pendencia(await validar(novaConversa(), [{ nome: 'doces xyzabc', quantidade: 5 }])).codigo, 'PRODUTO_NAO_ENCONTRADO');
});

teste('"Todos G" com produto sem tamanho: entra sem tamanho, sem pedir nada ao cliente', async () => {
  const r = await validar(novaConversa(), [
    { nome: 'brigadeiro', tamanho: 'G', quantidade: 100 },
    // só "ninho" agora pergunta antes ("Seria NINHO COM MORANGO?"): uma palavra que acha um nome maior
    { nome: 'ninho com morango', tamanho: 'G', quantidade: 100 }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.deepEqual(r.itens.map(i => [i.nome, i.tamanho || '']), [['BRIGADEIRO', 'G'], ['NINHO COM MORANGO', '']]);
  // produto com tamanho continua recusando tamanho que não existe
  const a = pendencia(await validar(novaConversa(), [{ nome: 'ameixa', tamanho: 'G', quantidade: 10 }]));
  assert.equal(a.codigo, 'TAMANHO_INVALIDO');
});

teste('Lista de doces por linha: camuflados, mini trufas e gourmet perguntam os itens da linha', async () => {
  for (const [nome, classe, opcao] of [
    ['camuflados', 'DOCES CAMUFLADOS', 'PAÇOCA (CAMUFLADA)'],
    ['mini trufas', 'MINI TRUFAS', 'AMARULA (MINI TRUFA)'],
    ['doce gourmet', 'DOCES GOURMET', 'PISTACHE']
  ]) {
    const p = pendencia(await validar(novaConversa(), [{ nome, tamanho: 'M', quantidade: 2 }]));
    assert.equal(p.codigo, 'CATEGORIA_INCOMPLETA', `${nome}: ${JSON.stringify(p)}`);
    assert.equal(p.classe, classe, nome);
    assert.ok((p.opcoes_todas || p.opcoes).map(o => o.toUpperCase()).includes(opcao), `${nome}: ${JSON.stringify(p.opcoes_todas || p.opcoes)}`);
    assert.match(p.mensagem_agente, /de cada/);
  }
  // a opção reenviada com o nome inteiro cai na linha certa (não na paçoca dos doces simples)
  const r = await validar(novaConversa(), [{ nome: 'Paçoca (Camuflada)', tamanho: 'M', quantidade: 2 }]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.deepEqual([r.itens[0].nome, r.itens[0].tamanho], ['PAÇOCA (CAMUFLADA)', 'M']);
});

teste('Lista do Intérprete com linhas: "DOCES ESPECIAIS" + item na variação e "todos os sabores" entram sem pergunta', async () => {
  const r = await validar(novaConversa(), [
    { nome: 'BRIGADEIRO', tamanho: 'G', quantidade: 6 },
    { nome: 'DOCES ESPECIAIS', variacao: 'Morango ao leite', quantidade: 4 },
    { nome: 'DOCES ESPECIAIS', variacao: 'Morango branco', quantidade: 4 },
    { nome: 'CAMUFLADOS', tamanho: 'M', quantidade: 2, variacao: 'todos os sabores' },
    { nome: 'MINI TRUFAS', quantidade: 1, variacao: 'todos os sabores' }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r.pendencias || r));
  const nomes = r.itens.map(i => i.nome);
  assert.ok(nomes.includes('MORANGO AO LEITE') && nomes.includes('MORANGO BRANCO (DOCE ESPECIAL)'), JSON.stringify(nomes));
  assert.ok(nomes.includes('PAÇOCA (CAMUFLADA)') && nomes.includes('AMARULA (MINI TRUFA)'), JSON.stringify(nomes));
  const camuflados = r.itens.filter(i => i.tamanho === 'M' && i.quantidade === 2);
  assert.ok(camuflados.length >= 10, `camuflados: ${camuflados.length}`);
  assert.equal(r.itens.filter(i => /MINI TRUFA|AVELÃ/.test(i.nome)).length, 8, JSON.stringify(nomes));
});

teste('Consultar carrinho avisa horário gravado que o fechamento vai recusar (entrega 19:00)', async () => {
  const conv = novaConversa();
  const a = await adicionar(conv, [{ nome: 'brigadeiro', tamanho: 'M', quantidade: 10 }]);
  assert.equal(a.sucesso, true, JSON.stringify(a));
  await post('/api/chatbot/encomenda', { conversationId: conv, data_encomenda: '2026-12-15', retirada_ou_entrega: 'entrega', horario_entrega: '19:00' });
  const c = await carrinho(conv);
  assert.equal(c.horario_invalido?.codigo, 'HORARIO_FORA_DO_EXPEDIENTE', JSON.stringify(c));
  await post('/api/chatbot/encomenda', { conversationId: conv, horario_entrega: '15:00' });
  assert.equal((await carrinho(conv)).horario_invalido, undefined);
});

teste('"Mini empada sem lactose" (não existe) não vira a empada sem lactose de tamanho normal sem confirmar', async () => {
  const p = pendencia(await validar(novaConversa(), [{ nome: 'MINI EMPADA SEM LACTOSE E SEM TRIGO', variacao: 'Palmito', quantidade: 10 }]));
  assert.equal(p?.codigo, 'PRODUTO_NAO_ENCONTRADO', JSON.stringify(p));
  assert.match(p.mensagem, /tamanho mini/);
  assert.match(p.opcoes[0], /^EMPADA SEM LACTOSE E SEM TRIGO \(Palmito\) - R\$/);
  assert.equal(p.opcoes_detalhe[0].nome, 'EMPADA SEM LACTOSE E SEM TRIGO (Palmito)');
  // a mini quiche sem lactose existe e continua entrando direto
  const q = await validar(novaConversa(), [{ nome: 'MINI QUICHE SEM LACTOSE E SEM TRIGO', variacao: 'Alho poró', quantidade: 10 }]);
  assert.equal(q.sucesso, true, JSON.stringify(q));
});

teste('Rafaello/Ferreiro acham RAFAELO/FERRERO; linha errada na variação não trava o item', async () => {
  const r = await validar(novaConversa(), [
    { nome: 'RAFAELLO', tamanho: 'M', quantidade: 3 },
    { nome: 'FERREIRO', tamanho: 'M', quantidade: 4 },
    { nome: 'FERRERO', tamanho: 'M', quantidade: 4, variacao: 'Doces especiais' },
    { nome: 'MORANGO BRANCO', tamanho: 'M', quantidade: 4, variacao: 'Doces especiais' }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r.pendencias || r));
  assert.deepEqual(r.itens.map(i => i.nome), ['RAFAELO', 'FERRERO', 'FERRERO', 'MORANGO BRANCO (DOCE ESPECIAL)']);
});

teste('Siglas do espelho da loja (DSG = doce simples grande, DC = doce) e quiche/empadão "tamanho lanche" = unitário', async () => {
  const r = await validar(novaConversa(), [
    { nome: 'DSG CAJU', quantidade: 10 },
    { nome: 'DSG PACOCA', quantidade: 4 },
    { nome: 'DC MORANGO AO LEITE', quantidade: 3 },
    { nome: 'CAJU', tamanho: 'M', quantidade: 10 },
    { nome: 'DS BEIJINHO', quantidade: 5 },
    { nome: 'DSP BEIJINHO', quantidade: 5 },
    { nome: 'DC CEREJA', quantidade: 2 },
    { nome: 'DCP CEREJA', quantidade: 2 },
    { nome: 'QUICHE LANCHE', variacao: 'Frango', quantidade: 2, unidade: 'unidade' },
    { nome: 'QUICHE', tamanho: 'lanche', variacao: 'Alho poró', quantidade: 2, unidade: 'unidade' },
    { nome: 'EMPADÃO TAMANHO LANCHE', variacao: 'Frango, palmito e requeijão', quantidade: 3, unidade: 'unidade' },
    { nome: 'QUICHE SEM LACTOSE LANCHE', variacao: 'Frango', quantidade: 2, unidade: 'unidade' }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r.pendencias || r));
  assert.deepEqual(r.itens.map(i => `${i.nome}${i.tamanho ? ` ${i.tamanho}` : ''}`), [
    'CAJUZINHO G', 'PAÇOCA G', 'MORANGO AO LEITE M', 'CAJUZINHO M', 'BEIJINHO M', 'BEIJINHO P', 'CEREJA M', 'CEREJA P',
    'QUICHES (Frango)', 'QUICHES (Alho poró)',
    'EMPADAS (Frango, palmito e requeijão)', 'QUICHE SEM LACTOSE E SEM TRIGO (Frango) - porção'
  ]);
  const p = pendencia(await validar(novaConversa(), [{ nome: 'QUICHE LANCHE', quantidade: 2, unidade: 'unidade' }]));
  assert.ok(p.opcoes.length && p.opcoes.every(o => o.startsWith('QUICHES (')), JSON.stringify(p.opcoes));
  // sem "lanche" continua a quiche por kg
  const kg = await validar(novaConversa(), [{ nome: 'QUICHE', variacao: 'Frango', quantidade: 1, unidade: 'kg' }]);
  assert.equal(kg.itens[0].nome, 'QUICHE (Frango)');
});

teste('"X camuflado" procura só na linha dos camuflados; "morango camuflado" é o doce especial de morango', async () => {
  const r = await validar(novaConversa(), [
    { nome: 'cereja camuflado', quantidade: 2 },
    { nome: 'brigadeiro camuflado', quantidade: 2 },
    { nome: 'caju camuflado', quantidade: 2 },
    { nome: 'DCP cereja camuflado', quantidade: 2 },
    { nome: 'morango camuflado', variacao: 'branco', quantidade: 4 },
    { nome: 'morangos camuflados preto', quantidade: 4 }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r.pendencias || r));
  assert.deepEqual(r.itens.map(i => `${i.nome} ${i.tamanho}`), [
    'CEREJA M', 'BRIGADEIRO CROCANTE M', 'CAJU (CAMUFLADO) M', 'CEREJA P', 'MORANGO BRANCO (DOCE ESPECIAL) M', 'MORANGO AO LEITE M'
  ]);
  const uva = pendencia(await validar(novaConversa(), [{ nome: 'uva camuflada', quantidade: 2 }]));
  assert.deepEqual(uva.opcoes, ['UVA AO LEITE', 'UVA BRANCO']);
  const morango = pendencia(await validar(novaConversa(), [{ nome: 'morango camuflado', quantidade: 4 }]));
  assert.deepEqual(morango.opcoes, ['MORANGO AO LEITE', 'MORANGO BRANCO (DOCE ESPECIAL)']);
  assert.equal(morango.quantidade, 4);
});

teste('Copinho trufado: sabor com "copinho trufado" no nome fica na linha; "2 de cada" não pega castanha/rosado/uva de outra linha', async () => {
  const r = await validar(novaConversa(), [
    { nome: 'COPINHO TRUFADO CEREJA PRETO', quantidade: 10 },
    { nome: 'copinho trufado castanha', quantidade: 5 },
    { nome: 'copinhos trufados de uva branco', quantidade: 5 },
    { nome: 'CASTANHA', variacao: 'Copinho trufado', quantidade: 4 },
    { nome: 'CAJU', variacao: 'Camuflados', quantidade: 4 }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r.pendencias || r));
  assert.deepEqual(r.itens.map(i => `${i.nome} ${i.preco}`), [
    'CEREJA PRETO R$ 2,50', 'CASTANHA R$ 2,50', 'UVA BRANCO R$ 2,50', 'CASTANHA R$ 2,50', 'CAJU (CAMUFLADO) R$ 2,60'
  ]);
  const uva = pendencia(await validar(novaConversa(), [{ nome: 'copinho trufado de uva', quantidade: 4 }]));
  assert.deepEqual(uva.opcoes, ['UVA BRANCO', 'UVA PRETO']);
  const todos = await validar(novaConversa(), [{ nome: 'copinho trufado', variacao: 'todos os sabores', quantidade: 2 }]);
  assert.equal(todos.itens.length, 12);
  assert.ok(todos.itens.every(i => i.preco === 'R$ 2,50'), JSON.stringify(todos.itens.map(i => `${i.nome} ${i.preco}`)));
});

teste('Bolo que não existe sugere a torta do mesmo sabor; "mini pastel" acha MINI PASTÉIS; "Frango" não é "Frango com palmito"', async () => {
  const r = await validar(novaConversa(), [
    { nome: 'MINI PASTEL DE FORNO', variacao: 'Carne', quantidade: 15 },
    { nome: 'MINI ASSADO SEM LACTOSE', variacao: 'Frango', quantidade: 25 }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r.pendencias || r));
  assert.deepEqual(r.itens.map(i => i.nome), ['MINI PASTÉIS DE FORNO (Carne)', 'MINI ASSADO SEM LACTOSE E SEM TRIGO (Frango)']);

  const p = pendencia(await validar(novaConversa(), [{ nome: 'BOLO DE CHOCOLATE SEM LACTOSE', variacao: 'Morango e amendoim', quantidade: 1, unidade: 'kg' }]));
  assert.equal(p.codigo, 'PRODUTO_NAO_ENCONTRADO', JSON.stringify(p));
  assert.ok(p.opcoes.some(o => o.startsWith('TORTA MORANGO SEM LACTOSE')), JSON.stringify(p.opcoes));
  assert.ok(p.opcoes.some(o => o.startsWith('BOLO DE CHOCOLATE SEM LACTOSE')), JSON.stringify(p.opcoes));
  const morango = pendencia(await validar(novaConversa(), [{ nome: 'BOLO DE MORANGO', quantidade: 2, unidade: 'kg' }]));
  assert.match(morango.opcoes[0], /^TORTA MORANGO - /);
  assert.ok(morango.opcoes.every(o => !/LACTOSE/.test(o)), JSON.stringify(morango.opcoes));
});

teste('"Mini assado" sem "sem lactose" pergunta qual mini salgado assado, com as opções do sabor; a escolha entra', async () => {
  const frango = pendencia(await validar(novaConversa(), [{ nome: 'MINI ASSADO', variacao: 'Frango', quantidade: 25 }]));
  assert.equal(frango.codigo, 'CATEGORIA_INCOMPLETA', JSON.stringify(frango));
  assert.match(frango.opcoes[0], /^Mini Pastéis de Forno \(Frango/);
  assert.ok(frango.opcoes.some(o => o.startsWith('Mini Empadas (Frango')), JSON.stringify(frango.opcoes));
  assert.ok(frango.opcoes.every(o => /Frango/.test(o) && !/Lactose/.test(o)), JSON.stringify(frango.opcoes));
  const semSabor = pendencia(await validar(novaConversa(), [{ nome: 'MINI ASSADOS', quantidade: 20 }]));
  assert.deepEqual(semSabor.opcoes.slice(0, 2), ['Mini Pastéis de Forno', 'Mini Empadas']);
  // resposta à pergunta: a opção vem na variação, com a quantidade do pedido
  const r = await validar(novaConversa(), [
    { nome: 'MINI ASSADO', variacao: 'Mini Pastéis de Forno (Frango e Requeijão)', quantidade: 25 },
    { nome: 'MINI ASSADO', variacao: 'sem lactose frango', quantidade: 10 }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r.pendencias || r));
  assert.deepEqual(r.itens.map(i => [i.nome, i.quantidade]), [['MINI PASTÉIS DE FORNO (Frango e requeijão)', 25], ['MINI ASSADO SEM LACTOSE E SEM TRIGO (Frango)', 10]]);
});

teste('"leitinho/ brigadeiro" = LEITINHO C/ BRIGADEIRO; tamanho em produtos sem tamanho só pergunta a opção', async () => {
  const r = await validar(novaConversa(), [{ nome: 'leitinho/ brigadeiro', tamanho: 'G', quantidade: 6 }]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.deepEqual([r.itens[0].nome, r.itens[0].tamanho], ['LEITINHO C/ BRIGADEIRO', 'G']);
  const p = pendencia(await validar(novaConversa(), [{ nome: 'morango branco', tamanho: 'M', quantidade: 4 }]));
  assert.equal(p.codigo, 'VARIACAO_OBRIGATORIA', JSON.stringify(p));
  assert.doesNotMatch(p.mensagem, /P\/M\/G|tamanho/i);
  assert.equal(p.opcoes.length, 2, JSON.stringify(p.opcoes));
});

teste('Variação que não existe no cadastro não some: "torta quatro leites" + "bombom" = VARIACAO_INVALIDA', async () => {
  const conv = novaConversa();
  const r = await adicionar(conv, [{ nome: 'torta quatro leites', variacao: 'bombom', quantidade: 1.5, unidade: 'kg' }]);
  assert.equal(r.codigo, 'ITENS_PENDENTES', JSON.stringify(r));
  const p = pendencia(r);
  assert.equal(p.codigo, 'VARIACAO_INVALIDA');
  assert.equal(p.campo, 'variacao');
  assert.deepEqual(p.opcoes, ['TORTA QUATRO LEITES']);
  assert.equal(p.opcoes_detalhe.length, 1);
  assert.equal(p.mensagem, 'Não temos TORTA QUATRO LEITES com "bombom". Deseja TORTA QUATRO LEITES sem "bombom" ou prefere outro produto?');
  assert.match(p.mensagem_agente, /não adicione/);
  assert.equal((await carrinho(conv)).itens.length, 0);
  // também com tamanho escolhido e em cadastro único com tamanho
  assert.equal(pendencia(await validar(novaConversa(), [{ nome: 'beijinho', tamanho: 'P', variacao: 'bombom', quantidade: 10 }])).codigo, 'VARIACAO_INVALIDA');
  // personalização vai em observacao (ou descricao_personalizacao, que entra na observação)
  const deco = pendencia(await validar(novaConversa(), [{ nome: 'torta decorada', tamanho: 'P', variacao: 'tema futebol', quantidade: 1 }]));
  assert.equal(deco.codigo, 'VARIACAO_INVALIDA');
  assert.match(deco.mensagem_agente, /observacao/);
  const pers = await validar(novaConversa(), [
    { nome: 'torta decorada', tamanho: 'P', quantidade: 1, descricao_personalizacao: 'tema futebol' },
    { nome: 'torta decorada', tamanho: 'M', quantidade: 1, observacao: 'vela 5 anos', descricao_personalizacao: 'tema futebol' }
  ]);
  assert.equal(pers.sucesso, true, JSON.stringify(pers));
  assert.deepEqual(pers.itens.map(i => i.observacao), ['tema futebol', 'vela 5 anos; tema futebol']);
  // variação que existe no cadastro, ou neutra, continua valendo
  const ok = await validar(novaConversa(), [
    { nome: 'beijinho', tamanho: 'P', variacao: 'tradicional', quantidade: 10 },
    { nome: 'beijinho', tamanho: 'P', variacao: 'P', quantidade: 10 },
    { nome: 'torta', variacao: 'quatro leites trufada', quantidade: 2, unidade: 'kg' }
  ]);
  assert.equal(ok.sucesso, true, JSON.stringify(ok));
  // nome inexistente continua sem item e com parecidos
  const inexistente = pendencia(await validar(novaConversa(), [{ nome: 'TORTA DE QUATRO LEITES COM BOMBOM', quantidade: 1.5, unidade: 'kg' }]));
  assert.equal(inexistente.codigo, 'PRODUTO_NAO_ENCONTRADO');
  assert.ok(inexistente.opcoes_detalhe.length > 0);
});

teste('Lote com modo_atualizacao: "a torta queria de 1,5 kg" substitui; padrão continua somando', async () => {
  const conv = novaConversa();
  const a = await adicionar(conv, [{ nome: 'torta quatro leites', quantidade: 1, unidade: 'kg' }]);
  assert.equal(a.itens_adicionados[0].operacao, 'adicionado');
  const id = a.itens_adicionados[0].produto_id;

  // validar-lote mostra o que aconteceria, sem gravar
  const previa = await validar(conv, [{ produto_id: id, quantidade: 1.5, unidade: 'kg', modo_atualizacao: 'substituir' }]);
  assert.equal(previa.itens[0].operacao, 'substituido', JSON.stringify(previa));
  assert.equal((await validar(conv, [{ produto_id: id, quantidade: 1.5, unidade: 'kg' }])).itens[0].operacao, 'somado');
  assert.equal((await carrinho(conv)).itens[0].quantidade, 1);

  const somado = await adicionar(conv, [{ produto_id: id, quantidade: 1.5, unidade: 'kg' }]);
  assert.equal(somado.itens_adicionados[0].operacao, 'somado');
  assert.equal(somado.carrinho.itens[0].quantidade, 2.5);

  const subst = await adicionar(conv, [{ produto_id: id, quantidade: 1.5, unidade: 'kg', modo_atualizacao: 'substituir', observacao: 'escrever Parabéns' }]);
  assert.equal(subst.sucesso, true, JSON.stringify(subst));
  assert.equal(subst.itens_adicionados[0].operacao, 'substituido');
  assert.match(subst.mensagem, /substituída/);
  const c = await carrinho(conv);
  assert.equal(c.itens.length, 1);
  assert.equal(c.itens[0].quantidade, 1.5);
  assert.equal(c.itens[0].observacao, 'escrever Parabéns');
  assert.equal(c.total_parcial, c.itens[0].subtotal);

  // modo do lote inteiro, item que não estava no carrinho entra como adicionado
  const lote = await adicionar(conv, [
    { produto_id: id, quantidade: 2, unidade: 'kg' },
    { nome: 'beijinho', tamanho: 'P', quantidade: 10 }
  ], { modo_atualizacao: 'substituir' });
  assert.deepEqual(lote.itens_adicionados.map(i => i.operacao), ['substituido', 'adicionado']);
  assert.equal(lote.carrinho.itens.find(i => i.produto_id === id).quantidade, 2);

  // modo inválido: nada gravado
  const inv = await adicionar(conv, [{ produto_id: id, quantidade: 3, unidade: 'kg', modo_atualizacao: 'trocar tudo' }]);
  assert.equal(pendencia(inv).codigo, 'MODO_ATUALIZACAO_INVALIDO');
  const invLote = await adicionar(conv, [{ produto_id: id, quantidade: 3, unidade: 'kg' }], { modo_atualizacao: 'x' });
  assert.equal(invLote.codigo, 'MODO_ATUALIZACAO_INVALIDO');
  assert.equal((await carrinho(conv)).itens.find(i => i.produto_id === id).quantidade, 2);

  // remover pelo produto_id
  const rem = await post('/api/chatbot/carrinho/remover-item', { conversationId: conv, produto_id: id });
  assert.equal(rem.sucesso, true, JSON.stringify(rem));
  assert.equal(rem.item_removido, 'TORTA QUATRO LEITES');
  assert.deepEqual((await carrinho(conv)).itens.map(i => i.nome), ['BEIJINHO']);
});

teste('Horário: período sai do horário e a entrega aparece como aproximada no resumo do carrinho', async () => {
  const conv = novaConversa();
  const semPeriodo = { ...ENCOMENDA, periodo_entrega: undefined, horario_entrega: '14:00', retirada_ou_entrega: 'entrega' };
  const r = await post('/api/chatbot/carrinho/adicionar-lote', {
    conversationId: conv, canal: 'Cliente', sourceMessageId: `msg-${++seq}`, requestId: `req-${seq}`,
    itens: [{ nome: 'beijinho', tamanho: 'P', quantidade: 10 }], ...semPeriodo
  });
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.carrinho.periodo_entrega, 'tarde');
  assert.equal(r.carrinho.horario_aproximado, true);
  assert.match(r.carrinho.aviso_horario, /aproximado \(14:00\)/);
  const c = await carrinho(conv);
  assert.equal(c.periodo_entrega, 'tarde');
  assert.equal(c.horario_aproximado, true);
  const { telefone } = await criarCliente('Teste Horário');
  const p = await post('/api/chatbot/pedido', { conversationId: conv, telefone, endereco: 'Rua Teste, 1 - Centro' });
  assert.equal(p.sucesso, true, JSON.stringify(p));
  assert.equal(p.pedido.periodo_entrega, 'tarde');
  assert.equal(p.horario_aproximado, true);

  // manhã pelo horário, e retirada sem aviso de aproximado
  const ret = await validar(novaConversa(), [{ nome: 'beijinho', tamanho: 'P', quantidade: 10 }], { periodo_entrega: undefined, horario_entrega: '10:00' });
  assert.equal(ret.sucesso, true, JSON.stringify(ret));
  const conv2 = novaConversa();
  const r2 = await adicionar(conv2, [{ nome: 'beijinho', tamanho: 'P', quantidade: 10 }], { periodo_entrega: undefined, horario_entrega: '10:00' });
  assert.equal(r2.carrinho.periodo_entrega, 'manhã');
  assert.equal(r2.carrinho.horario_aproximado, undefined);
});

// --- conversa cmw96l14y00koxkpa4lmeh33z (10/11/2026): "empadinha" 3 vezes sem achar ---

teste('Diminutivo de salgado é o mini do catálogo: empadinha, pastelzinho, quichinha, pizzinha; folheado = folhado', async () => {
  const r = await validar(novaConversa(), [
    { nome: 'EMPADINHAS PALMITO', quantidade: 5 },
    { nome: 'empadinha de frango', quantidade: 10 },
    { nome: 'empadinha', variacao: 'palmito', quantidade: 5 },
    { nome: 'mini empadinha de carne', quantidade: 5 },
    { nome: 'FOLHEADOS DE FRANGO', quantidade: 5 },
    { nome: 'pastelzinho de carne', quantidade: 5 },
    { nome: 'quichinha de queijo', quantidade: 5 },
    { nome: 'pizzinhas', quantidade: 5 },
    { nome: 'sanduichinho', quantidade: 5 },
    { nome: 'salgadinho', variacao: 'empadinha de palmito', quantidade: 5 }
  ]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.deepEqual(r.itens.map(i => i.nome), [
    'MINI EMPADAS (Palmito)', 'MINI EMPADAS (Frango)', 'MINI EMPADAS (Palmito)', 'MINI EMPADAS (Carne)', 'MINI FOLHADOS (Frango)',
    'MINI PASTÉIS DE FORNO (Carne)', 'MINI QUICHES (Queijo)', 'MINI PIZZA (calabresa)', 'MINI SANDUICHE (Frango)', 'MINI EMPADAS (Palmito)'
  ]);
});

teste('Uma palavra que só acha um produto de nome maior pergunta antes ("coxinha" -> coxinha doce); sabor e "mini" seguem direto', async () => {
  // BISNAGA DE BRIGADEIRO é o único "bisnaga" (como COXINHA DE MORANGO em produção)
  const p = pendencia(await validar(novaConversa(), [{ nome: 'bisnaga', quantidade: 2 }]));
  assert.equal(p.codigo, 'PRODUTO_NAO_ENCONTRADO', JSON.stringify(p));
  assert.ok(p.opcoes.length >= 1 && p.opcoes.every(o => o.startsWith('BISNAGA DE BRIGADEIRO')), JSON.stringify(p.opcoes));
  assert.equal(new Set(p.opcoes).size, p.opcoes_detalhe.length, 'cada cadastro com rótulo próprio');
  assert.match(p.mensagem, /^Não encontramos "bisnaga" no catálogo\. Seria BISNAGA DE BRIGADEIRO/);
  // o nome completo, o sabor entre parênteses e o "mini" não perguntam
  const ok = await validar(novaConversa(), [
    { nome: 'barquetes', quantidade: 6 },
    { nome: 'sanduiche', quantidade: 5 },
    { nome: 'coxinha de brigadeiro', quantidade: 5 },
    { nome: 'beijinho', tamanho: 'P', quantidade: 5 },
    { nome: 'macaron', quantidade: 5 }
  ]);
  assert.equal(ok.sucesso, true, JSON.stringify(ok));
  assert.deepEqual(ok.itens.map(i => i.nome), ['BARQUETES (Frango e picles)', 'MINI SANDUICHE (Frango)', 'COXINHA DE BRIGADEIRO', 'BEIJINHO', 'MACARRONS']);
});

let ok = 0;
const falhas = [];
for (const t of testes) {
  try {
    await t.fn();
    ok++;
    console.log(`✅ ${t.nome}`);
  } catch (e) {
    falhas.push(t.nome);
    console.log(`❌ ${t.nome}\n   ${e.message.split('\n').slice(0, 6).join('\n   ')}`);
  }
}
console.log(`\n${ok}/${testes.length} testes passaram.`);
process.exit(falhas.length ? 1 : 0);
