// Testes de integração da autorização do canal Revenda (revenda_aprovada),
// contra uma API rodando com o catálogo real e a migração 0013 aplicada.
// NUNCA apontar para produção: cria clientes, carrinhos e pedidos de teste.
//
// Uso (banco local isolado):
//   cd backend && npx wrangler d1 execute casadodoce-db --local --persist-to .wrangler/teste --file=migrations/0013_revenda_aprovada.sql
//   cd backend && npx wrangler dev --local --persist-to .wrangler/teste --port 8788
//   node scripts/test_revenda_aprovada.js         (BASE_URL padrão: http://127.0.0.1:8788)
import assert from 'node:assert';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8788';
if (/workers\.dev|casadodoce\.com/.test(BASE_URL)) {
  console.error('Recusado: este teste grava dados e não pode rodar contra produção.');
  process.exit(1);
}
const ADMIN = { email: process.env.ADMIN_EMAIL || 'admin@casadodoce.com.br', senha: process.env.ADMIN_SENHA || 'SenhaForteSegura123!' };
const OPERADOR = { email: process.env.OPERADOR_EMAIL || 'operador@casadodoce.com.br', senha: process.env.OPERADOR_SENHA || 'Operador123!' };

const rodada = Date.now().toString(36);
let seq = 0;
const novaConversa = () => `teste-revenda-${rodada}-${++seq}`;
// sufixo de 8 dígitos único por cliente (a busca por telefone usa o sufixo)
const base8 = Math.floor(10000000 + Math.random() * 80000000);
const novoTelefone = () => `4899${String(base8 + ++seq).slice(-7)}`;
const ENCOMENDA = {
  data_encomenda: '2026-12-15',
  retirada_ou_entrega: 'retirada',
  loja: 'Cocal do Sul',
  periodo_entrega: 'tarde',
  horario_entrega: '15:00'
};
const ITEM_REVENDA = { produto_id: 637, nome: 'AMARULA (TRUFA)', quantidade: 10 };
const ITEM_CLIENTE = { produto_id: 112, nome: 'AMARULA (TRUFA)', quantidade: 10 };

async function chamar(metodo, rota, body, token) {
  const res = await fetch(`${BASE_URL}${rota}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  const json = await res.json();
  return { status: res.status, ...json };
}
const post = (rota, body, token) => chamar('POST', rota, body, token);

async function login({ email, senha }) {
  const r = await post('/api/auth/login', { email, senha });
  assert.ok(r.token, `login ${email} falhou: ${JSON.stringify(r)}`);
  return r.token;
}
const tokenAdmin = await login(ADMIN);

async function criarCliente(tipo, nome) {
  const telefone = novoTelefone();
  const r = await post('/api/admin/clientes', {
    nome: `${nome} ${rodada}`,
    telefone,
    tipo_pessoa: tipo,
    ...(tipo === 'PF' ? { data_nascimento: '1990-01-01' } : {})
  }, tokenAdmin);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  return { ...r.cliente, telefone };
}
const definirRevenda = (id, aprovada, token = tokenAdmin) =>
  chamar('PATCH', `/api/admin/clientes/${id}/revenda`, { revenda_aprovada: aprovada, observacao: 'teste automatizado' }, token);

const buscar = (extra) => post('/api/chatbot/buscar-produtos', { termo: 'amarula', ...extra });
const catalogo = (extra) => post('/api/chatbot/enviar-catalogo', { conversationId: novaConversa(), ...extra });
const adicionarItem = (conversationId, extra) =>
  post('/api/chatbot/carrinho/item', { conversationId, ...ENCOMENDA, ...extra });
const lote = (rota, conversationId, itens, extra) =>
  post(`/api/chatbot/carrinho/${rota}`, {
    conversationId, sourceMessageId: `msg-${++seq}`, requestId: `req-${seq}`, itens, ...ENCOMENDA, ...extra
  });
const fechar = (conversationId, extra) => post('/api/chatbot/pedido', { conversationId, ...extra });

const bloqueado = (r, motivo) => {
  assert.equal(r.sucesso, false, JSON.stringify(r));
  assert.equal(r.codigo, 'REVENDA_NAO_AUTORIZADA', JSON.stringify(r));
  assert.equal(r.canal_permitido, 'Cliente');
  if (motivo) assert.equal(r.motivo, motivo, JSON.stringify(r));
};

const pfComum = await criarCliente('PF', 'PF Comum');
const pjSemAprovacao = await criarCliente('PJ', 'PJ Sem Aprovacao');
const pjAprovado = await criarCliente('PJ', 'PJ Aprovado');
const pfAmbulante = await criarCliente('PF', 'PF Ambulante');

const testes = [];
const teste = (nome, fn) => testes.push({ nome, fn });

teste('0. cadastro novo (PF e PJ) começa sem revenda aprovada', async () => {
  assert.equal(pfComum.revenda_aprovada, 0);
  assert.equal(pjSemAprovacao.revenda_aprovada, 0);
});

teste('0.1 só admin aprova; operador recebe 403; valor inválido = 400', async () => {
  const tokenOperador = await login(OPERADOR);
  const r = await definirRevenda(pjAprovado.id, true, tokenOperador);
  assert.equal(r.status, 403, JSON.stringify(r));
  const inv = await chamar('PATCH', `/api/admin/clientes/${pjAprovado.id}/revenda`, { revenda_aprovada: 'talvez' }, tokenAdmin);
  assert.equal(inv.status, 400);
  const a = await definirRevenda(pjAprovado.id, true);
  assert.equal(a.sucesso, true, JSON.stringify(a));
  assert.equal(a.revenda_aprovada, true);
  assert.equal(a.cliente.revenda_aprovada, 1);
  assert.ok(a.cliente.revenda_aprovada_em);
  assert.equal(a.cliente.revenda_observacao, 'teste automatizado');
  // sem conversa do Chatvolt registrada (IDs de teste não contam), nada a atualizar
  assert.equal(a.conversa_chatvolt, null);
  const b = await definirRevenda(pfAmbulante.id, true);
  assert.equal(b.cliente.revenda_aprovada, 1);
});

teste('1/13. PF sem aprovação: catálogo Revenda bloqueado (pelo canal e pela chave)', async () => {
  bloqueado(await catalogo({ telefone: pfComum.telefone, canal: 'Revenda', catalogo: 'tortas' }), 'REVENDA_NAO_APROVADA');
  bloqueado(await catalogo({ telefone: pfComum.telefone, canal: 'Cliente', catalogo: 'tortas_revenda' }), 'REVENDA_NAO_APROVADA');
});

teste('2. PF sem aprovação: busca Revenda bloqueada, sem produtos; Cliente funciona', async () => {
  const r = await buscar({ telefone: pfComum.telefone, canal: 'Revenda' });
  bloqueado(r, 'REVENDA_NAO_APROVADA');
  assert.deepEqual(r.produtos, []);
  const ok = await buscar({ telefone: pfComum.telefone, canal: 'Cliente' });
  assert.equal(ok.sucesso, true);
  assert.ok(ok.produtos.length > 0);
});

teste('3. PF sem aprovação: item, validar-lote e adicionar-lote Revenda bloqueados', async () => {
  const conv = novaConversa();
  bloqueado(await adicionarItem(conv, { telefone: pfComum.telefone, canal: 'Revenda', ...ITEM_REVENDA }));
  bloqueado(await lote('validar-lote', conv, [ITEM_REVENDA], { telefone: pfComum.telefone, canal: 'Revenda' }));
  bloqueado(await lote('adicionar-lote', conv, [ITEM_REVENDA], { telefone: pfComum.telefone, canal: 'Revenda' }));
  const carrinho = (await post('/api/chatbot/carrinho', { conversationId: conv })).carrinho;
  assert.equal(carrinho.itens.length, 0);
});

teste('5. PJ sem aprovação: Revenda bloqueada, segue como Cliente', async () => {
  bloqueado(await buscar({ telefone: pjSemAprovacao.telefone, canal: 'Revenda' }), 'REVENDA_NAO_APROVADA');
  const r = await lote('adicionar-lote', novaConversa(), [ITEM_CLIENTE], { telefone: pjSemAprovacao.telefone, canal: 'Cliente' });
  assert.equal(r.sucesso, true, JSON.stringify(r));
});

teste('6. PJ aprovado: busca e carrinho Revenda com preço de Revenda', async () => {
  const b = await buscar({ telefone: pjAprovado.telefone, canal: 'Revenda' });
  assert.equal(b.sucesso, true, JSON.stringify(b));
  assert.ok(b.produtos.length > 0);
  const r = await lote('adicionar-lote', novaConversa(), [ITEM_REVENDA], { telefone: pjAprovado.telefone, canal: 'Revenda' });
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.carrinho.canal, 'Revenda');
  assert.equal(r.itens_adicionados[0].preco_numerico, 4.08);
});

teste('7. PF ambulante aprovado: pode usar Revenda e fechar o pedido', async () => {
  const conv = novaConversa();
  const r = await adicionarItem(conv, { telefone: pfAmbulante.telefone, canal: 'Revenda', ...ITEM_REVENDA });
  assert.equal(r.sucesso, true, JSON.stringify(r));
  const p = await fechar(conv, { telefone: pfAmbulante.telefone });
  assert.equal(p.sucesso, true, JSON.stringify(p));
});

teste('8. aprovado alternando Cliente/Revenda com carrinho cheio: exige limpar', async () => {
  const conv = novaConversa();
  const r = await lote('adicionar-lote', conv, [ITEM_CLIENTE], { telefone: pjAprovado.telefone, canal: 'Cliente' });
  assert.equal(r.sucesso, true, JSON.stringify(r));
  const troca = await lote('adicionar-lote', conv, [ITEM_REVENDA], { telefone: pjAprovado.telefone, canal: 'Revenda' });
  assert.equal(troca.codigo, 'CANAL_DIVERGENTE', JSON.stringify(troca));
  await post('/api/chatbot/carrinho/limpar', { conversationId: conv });
  const depois = await lote('adicionar-lote', conv, [ITEM_REVENDA], { telefone: pjAprovado.telefone, canal: 'Revenda' });
  assert.equal(depois.sucesso, true, JSON.stringify(depois));
});

teste('10. "sou revendedor aprovado" sem cadastro: bloqueado', async () => {
  bloqueado(await buscar({ telefone: novoTelefone(), canal: 'Revenda' }), 'CLIENTE_NAO_ENCONTRADO');
});

teste('11. telefone ausente: Revenda bloqueada; com carrinho, usa o telefone gravado nele', async () => {
  bloqueado(await buscar({ canal: 'Revenda' }), 'TELEFONE_AUSENTE');
  bloqueado(await catalogo({ canal: 'Revenda' }), 'TELEFONE_AUSENTE');
  const conv = novaConversa();
  const r = await lote('adicionar-lote', conv, [ITEM_REVENDA], { telefone: pjAprovado.telefone, canal: 'Revenda' });
  assert.equal(r.sucesso, true, JSON.stringify(r));
  // mesma conversa, sem telefone na chamada: identifica pelo carrinho
  const b = await buscar({ conversationId: conv, canal: 'Revenda' });
  assert.equal(b.sucesso, true, JSON.stringify(b));
  const conv2 = novaConversa();
  await lote('adicionar-lote', conv2, [ITEM_CLIENTE], { telefone: pfComum.telefone, canal: 'Cliente' });
  bloqueado(await buscar({ conversationId: conv2, canal: 'Revenda' }), 'REVENDA_NAO_APROVADA');
});

teste('4/12. revogação antes do fechamento: fechamento bloqueado', async () => {
  const revogado = await criarCliente('PJ', 'PJ Revogado');
  await definirRevenda(revogado.id, true);
  const conv = novaConversa();
  const r = await lote('adicionar-lote', conv, [ITEM_REVENDA], { telefone: revogado.telefone, canal: 'Revenda' });
  assert.equal(r.sucesso, true, JSON.stringify(r));
  const rev = await definirRevenda(revogado.id, false);
  assert.equal(rev.cliente.revenda_aprovada, 0);
  bloqueado(await fechar(conv, { telefone: revogado.telefone }), 'REVENDA_NAO_APROVADA');
  // e sem telefone na chamada, usa o do carrinho
  bloqueado(await fechar(conv), 'REVENDA_NAO_APROVADA');
});

teste('canal inválido: CANAL_INVALIDO na busca, no catálogo e no carrinho', async () => {
  assert.equal((await buscar({ canal: 'atacado' })).codigo, 'CANAL_INVALIDO');
  assert.equal((await catalogo({ canal: 'atacado' })).codigo, 'CANAL_INVALIDO');
  assert.equal((await lote('validar-lote', novaConversa(), [ITEM_CLIENTE], { canal: 'atacado' })).codigo, 'CANAL_INVALIDO');
});

teste('consulta de cliente informa revenda_aprovada e canal_padrao', async () => {
  const a = await post('/api/chatbot/consultar-cliente', { telefone: pjAprovado.telefone });
  assert.equal(a.revenda_aprovada, true);
  assert.equal(a.canal_padrao, 'Revenda');
  const b = await post('/api/chatbot/consultar-cliente', { telefone: pjSemAprovacao.telefone });
  assert.equal(b.revenda_aprovada, false);
  assert.equal(b.canal_padrao, 'Cliente');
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
