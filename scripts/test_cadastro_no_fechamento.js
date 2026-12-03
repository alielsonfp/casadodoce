// Testes de integração do cadastro no fechamento: o Vendas monta o carrinho sem
// cadastro, o fechamento devolve CADASTRO_NECESSARIO (sem criar pedido) e o
// cadastro feito pela Recepção fecha o pedido sozinho. Também cobre o canal
// escolhido pela API pelo telefone quando o agente não informa.
// NUNCA apontar para produção: cria clientes, carrinhos e pedidos de teste.
//
// Uso (banco local isolado):
//   cd backend && npx wrangler dev --local --persist-to .wrangler/teste --port 8788
//   node scripts/test_cadastro_no_fechamento.js   (BASE_URL padrão: http://127.0.0.1:8788)
import assert from 'node:assert';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8788';
if (/workers\.dev|casadodoce\.com/.test(BASE_URL)) {
  console.error('Recusado: este teste grava dados e não pode rodar contra produção.');
  process.exit(1);
}
const ADMIN = { email: process.env.ADMIN_EMAIL || 'admin@casadodoce.com.br', senha: process.env.ADMIN_SENHA || 'SenhaForteSegura123!' };

const rodada = Date.now().toString(36);
let seq = 0;
const novaConversa = () => `teste-cadastro-${rodada}-${++seq}`;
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
const get = (rota) => chamar('GET', rota);

const login = await post('/api/auth/login', ADMIN);
assert.ok(login.token, `login falhou: ${JSON.stringify(login)}`);
const tokenAdmin = login.token;

const adicionarItem = (conversationId, telefone, extra) =>
  post('/api/chatbot/carrinho/item', { conversationId, telefone, ...ENCOMENDA, ...extra });
const fechar = (conversationId, telefone, extra) => post('/api/chatbot/pedido', { conversationId, telefone, ...extra });
// CPF válido e único por cadastro (o documento não pode repetir entre clientes)
function novoCpf() {
  const n = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  const dv = (base) => { const r = base.reduce((s, d, i) => s + d * (base.length + 1 - i), 0) % 11; return r < 2 ? 0 : 11 - r; };
  n.push(dv(n)); n.push(dv(n));
  return n.join('');
}
// cadastro completo, como a Recepção faz (endereço do jeito que o cliente escreveu)
const cadastrar = (conversationId, telefone, extra) =>
  post('/api/chatbot/cliente', {
    action: 'cadastrar', conversationId, telefone, nome: `Cliente Novo ${rodada}`,
    tipo_pessoa: 'PF', cpf: novoCpf(), data_nascimento: '1990-01-01', email: `teste${++seq}@exemplo.com`,
    cep: '88801000', logradouro: 'Rua Teste', numero: '10', bairro: 'Centro', cidade: 'Criciúma', ...extra
  });
const carrinho = async (conversationId) => (await get(`/api/chatbot/carrinho?conversationId=${conversationId}`)).carrinho;
const pedidosDaConversa = async (conversationId) => {
  const r = await chamar('GET', '/api/admin/pedidos', null, tokenAdmin);
  const lista = r.pedidos || r.dados || r.resultados || (Array.isArray(r) ? r : []);
  return lista.filter(p => p.conversation_id === conversationId);
};

async function criarClienteAprovado() {
  const telefone = novoTelefone();
  const r = await post('/api/admin/clientes', { nome: `Revenda ${rodada}`, telefone, tipo_pessoa: 'PJ' }, tokenAdmin);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  const a = await chamar('PATCH', `/api/admin/clientes/${r.cliente.id}/revenda`, { revenda_aprovada: true, observacao: 'teste' }, tokenAdmin);
  assert.equal(a.sucesso, true, JSON.stringify(a));
  return telefone;
}

const testes = [];
const teste = (nome, fn) => testes.push({ nome, fn });

teste('1. contato sem cadastro monta carrinho sem informar canal: vira Cliente', async () => {
  const conv = novaConversa();
  const r = await adicionarItem(conv, novoTelefone(), ITEM_CLIENTE);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.carrinho.canal, 'Cliente');
});

teste('2. variável do Chatvolt sem valor ("{{canal}}") conta como não informada', async () => {
  const conv = novaConversa();
  const r = await adicionarItem(conv, novoTelefone(), { ...ITEM_CLIENTE, canal: '{{canal}}' });
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.carrinho.canal, 'Cliente');
});

teste('3. telefone com revenda aprovada, sem canal: vira Revenda (item, lote e busca)', async () => {
  const tel = await criarClienteAprovado();
  const r = await adicionarItem(novaConversa(), tel, ITEM_REVENDA);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.carrinho.canal, 'Revenda');

  const l = await post('/api/chatbot/carrinho/validar-lote', { conversationId: novaConversa(), telefone: tel, itens: [ITEM_REVENDA], ...ENCOMENDA });
  assert.equal(l.sucesso, true, JSON.stringify(l));
  assert.equal(l.canal, 'Revenda');

  const b = await post('/api/chatbot/buscar-produtos', { termo: 'amarula', telefone: tel });
  assert.equal(b.sucesso, true, JSON.stringify(b));
  assert.ok(b.produtos.length > 0);
  assert.ok(b.produtos.every(p => !p.canal || p.canal === 'Revenda'), JSON.stringify(b.produtos.map(p => p.canal)));
});

teste('4. canal informado pelo agente continua valendo (aprovado comprando como Cliente)', async () => {
  const tel = await criarClienteAprovado();
  const r = await adicionarItem(novaConversa(), tel, { ...ITEM_CLIENTE, canal: 'Cliente' });
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.carrinho.canal, 'Cliente');
});

teste('5. fechar sem cadastro: CADASTRO_NECESSARIO, nenhum pedido, carrinho guardado', async () => {
  const conv = novaConversa();
  const tel = novoTelefone();
  assert.equal((await adicionarItem(conv, tel, ITEM_CLIENTE)).sucesso, true);
  const f = await fechar(conv, tel);
  assert.equal(f.sucesso, false, JSON.stringify(f));
  assert.equal(f.codigo, 'CADASTRO_NECESSARIO');
  assert.equal(f.campo, 'cadastro');
  assert.equal(f.carrinho_preservado, true);
  // conversa local (não é do Chatvolt): a API não manda mensagem nem transfere
  assert.equal(f.cadastro_solicitado, false);
  assert.equal((await pedidosDaConversa(conv)).length, 0);
  const c = await carrinho(conv);
  assert.equal(c.status, 'aguardando_cadastro');
  assert.equal(c.itens.length, 1);
});

teste('6. cadastro da Recepção fecha o pedido sozinho, com o nome do cadastro', async () => {
  const conv = novaConversa();
  const tel = novoTelefone();
  await adicionarItem(conv, tel, ITEM_CLIENTE);
  assert.equal((await fechar(conv, tel)).codigo, 'CADASTRO_NECESSARIO');
  const r = await cadastrar(conv, tel);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.fechamento?.pedido_fechado, true, JSON.stringify(r));
  assert.equal(r.fechamento.pedido.cliente, `Cliente Novo ${rodada}`);
  assert.notEqual(r.fechamento.pedido.cliente, 'Cliente WhatsApp');
  assert.equal(r.fechamento.pedido.data_encomenda, ENCOMENDA.data_encomenda);
  assert.equal((await carrinho(conv)).status, 'convertido');
  assert.equal((await pedidosDaConversa(conv)).length, 1);

  // tela Clientes do painel conta o pedido pelo telefone
  const lista = await chamar('GET', `/api/admin/clientes?termo=${tel}`, null, tokenAdmin);
  const doCliente = (lista.clientes || []).find(c => c.telefone_sufixo8 === tel.slice(-8));
  assert.equal(doCliente?.total_pedidos, 1, JSON.stringify(lista).slice(0, 300));

  // cadastro de novo: nada a fechar, não duplica
  const r2 = await cadastrar(conv, tel);
  assert.equal(r2.sucesso, true);
  assert.equal(r2.fechamento, undefined);
  assert.equal((await pedidosDaConversa(conv)).length, 1);
});

teste('7. cadastro sem carrinho esperando não fecha nada nem informa etapa_crm', async () => {
  const conv = novaConversa();
  const tel = novoTelefone();
  await adicionarItem(conv, tel, ITEM_CLIENTE);
  const r = await cadastrar(conv, tel);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.fechamento, undefined);
  assert.equal((await pedidosDaConversa(conv)).length, 0);
  // sem movimentação no CRM, a resposta não sugere etapa nenhuma
  assert.equal(r.etapa_crm, undefined);
  const consulta = await get(`/api/chatbot/cliente?telefone=${tel}&conversationId=${conv}`);
  assert.equal(consulta.existe, true, JSON.stringify(consulta));
  assert.equal(consulta.etapa_crm, undefined);
});

teste('8. cliente já cadastrado fecha direto, sem passar pelo cadastro', async () => {
  const conv = novaConversa();
  const tel = novoTelefone();
  assert.equal((await cadastrar(novaConversa(), tel)).sucesso, true);
  await adicionarItem(conv, tel, ITEM_CLIENTE);
  const f = await fechar(conv, tel);
  assert.equal(f.sucesso, true, JSON.stringify(f));
  assert.equal(f.pedido.cliente, `Cliente Novo ${rodada}`);

  // fechar de novo o carrinho já convertido devolve o mesmo pedido, nunca outro
  const repetido = await fechar(conv, tel);
  assert.equal(repetido.sucesso, true, JSON.stringify(repetido));
  assert.equal(repetido.ja_convertido, true);
  assert.equal(repetido.pedido.id_pedido, f.pedido.id_pedido);
  assert.equal((await pedidosDaConversa(conv)).length, 1);

  // 2º pedido do mesmo cliente em outra conversa, logo em seguida: pedido novo, não o anterior
  const conv2 = novaConversa();
  await adicionarItem(conv2, tel, ITEM_CLIENTE);
  const segundo = await fechar(conv2, tel);
  assert.equal(segundo.sucesso, true, JSON.stringify(segundo));
  assert.equal(segundo.duplicado, undefined, JSON.stringify(segundo));
  assert.notEqual(segundo.pedido.id_pedido, f.pedido.id_pedido);
  assert.equal(segundo.pedido.conversation_id, conv2);
});

teste('9. entrega de cliente cadastrado sem endereço: ENDERECO_NECESSARIO, sem cadastro; fecha com o endereço dado', async () => {
  const conv = novaConversa();
  const tel = novoTelefone();
  // cliente antigo, só nome e telefone (cadastrado pelo painel)
  const antigo = await post('/api/admin/clientes', { nome: `Cliente Antigo ${rodada}`, telefone: tel, tipo_pessoa: 'PJ' }, tokenAdmin);
  assert.equal(antigo.sucesso, true, JSON.stringify(antigo));
  await adicionarItem(conv, tel, { ...ITEM_CLIENTE, retirada_ou_entrega: 'entrega', loja: '' });
  const f = await fechar(conv, tel);
  assert.equal(f.codigo, 'ENDERECO_NECESSARIO', JSON.stringify(f));
  assert.equal(f.campo, 'endereco');
  // não vai para cadastro: o carrinho segue aberto e o cadastro não muda
  assert.equal((await carrinho(conv)).status, 'aberto');
  const ok = await fechar(conv, tel, { endereco: 'Rua das Flores, 50 - Centro - Cocal do Sul/SC' });
  assert.equal(ok.sucesso, true, JSON.stringify(ok));
  assert.equal(ok.pedido.retirada_ou_entrega, 'Entrega');
  assert.equal(ok.pedido.endereco, 'Rua das Flores, 50 - Centro - Cocal do Sul/SC');
  assert.equal(ok.pedido.cliente, `Cliente Antigo ${rodada}`);
});

teste('10. carrinho alterado depois do CADASTRO_NECESSARIO volta a aberto: cadastro não fecha', async () => {
  const conv = novaConversa();
  const tel = novoTelefone();
  await adicionarItem(conv, tel, ITEM_CLIENTE);
  assert.equal((await fechar(conv, tel)).codigo, 'CADASTRO_NECESSARIO');
  await adicionarItem(conv, tel, ITEM_CLIENTE);
  assert.equal((await carrinho(conv)).status, 'aberto');
  const r = await cadastrar(conv, tel);
  assert.equal(r.fechamento, undefined);
});

teste('14. endereço sem consulta de CEP: falta rua/bairro/cidade pede o dado; a rua é a do cliente', async () => {
  const conv = novaConversa();
  const tel = novoTelefone();
  await adicionarItem(conv, tel, ITEM_CLIENTE);
  assert.equal((await fechar(conv, tel)).codigo, 'CADASTRO_NECESSARIO');
  const sem = await cadastrar(conv, tel, { logradouro: '', bairro: '', cidade: '', cep: '8880' });
  assert.equal(sem.codigo, 'DADOS_INVALIDOS', JSON.stringify(sem));
  assert.deepEqual([...sem.campos].sort(), ['bairro', 'cep', 'cidade', 'logradouro']);
  assert.equal((await carrinho(conv)).status, 'aguardando_cadastro');
  // CEP 88804-350 é da Rua Pedro Manoel Apolinário: fica a rua que o cliente escreveu
  const com = await cadastrar(conv, tel, { cep: '88804-350', numero: '719', logradouro: 'Rua Rosalino Dal Bó', bairro: 'Santa Augusta', cidade: 'Criciúma', edificio: 'Solar', bloco: 'B', apartamento: '302' });
  assert.equal(com.fechamento?.pedido_fechado, true, JSON.stringify(com));
  assert.equal(com.cliente?.logradouro, 'Rua Rosalino Dal Bó', JSON.stringify(com.cliente));
  assert.equal(com.cliente?.uf, 'SC');
  assert.equal(com.cliente?.endereco_pendente ? 1 : 0, 0);
  assert.match(com.cliente?.endereco || '', /Edifício Solar - Apto 302 - Bloco B - Santa Augusta - Criciúma\/SC - CEP 88804350/);
});

teste('11. CPF inválido: 200 com DADOS_INVALIDOS e o campo; corrigido, o cadastro fecha o pedido', async () => {
  const conv = novaConversa();
  const tel = novoTelefone();
  await adicionarItem(conv, tel, ITEM_CLIENTE);
  assert.equal((await fechar(conv, tel)).codigo, 'CADASTRO_NECESSARIO');
  const ruim = await cadastrar(conv, tel, { cpf: '86420975384' });
  assert.equal(ruim.status, 200, JSON.stringify(ruim));
  assert.equal(ruim.sucesso, false);
  assert.equal(ruim.codigo, 'DADOS_INVALIDOS');
  assert.deepEqual(ruim.campos, ['cpf']);
  assert.match(ruim.mensagem, /CPF inválido/);
  assert.equal((await carrinho(conv)).status, 'aguardando_cadastro');
  const bom = await cadastrar(conv, tel);
  assert.equal(bom.fechamento?.pedido_fechado, true, JSON.stringify(bom));
});

teste('12. CPF de outro cliente no telefone já cadastrado: CONFLITO_CLIENTE sem o nome do outro; e-mail e número faltando apontam os campos', async () => {
  const tel1 = novoTelefone();
  const cpf = novoCpf();
  assert.equal((await cadastrar(novaConversa(), tel1, { cpf })).sucesso, true);
  const tel2 = novoTelefone();
  assert.equal((await cadastrar(novaConversa(), tel2, { nome: 'Outra Pessoa' })).sucesso, true);
  const conflito = await cadastrar(novaConversa(), tel2, { cpf, nome: 'Outra Pessoa' });
  assert.equal(conflito.status, 200, JSON.stringify(conflito));
  assert.equal(conflito.codigo, 'CONFLITO_CLIENTE', JSON.stringify(conflito));
  assert.equal(conflito.atendimento_humano, true);
  assert.doesNotMatch(JSON.stringify(conflito), new RegExp(`Cliente Novo ${rodada}`));
  const faltando = await cadastrar(novaConversa(), novoTelefone(), { email: 'sem-arroba', numero: '' });
  assert.equal(faltando.codigo, 'DADOS_INVALIDOS', JSON.stringify(faltando));
  assert.deepEqual(faltando.campos.sort(), ['email', 'numero']);
});

teste('13. CPF de cliente cadastrado vindo de outro número: o número é vinculado ao cadastro e o pedido fecha nele', async () => {
  const tel1 = novoTelefone();
  const cpf = novoCpf();
  const original = await cadastrar(novaConversa(), tel1, { cpf });
  assert.equal(original.sucesso, true, JSON.stringify(original));
  const conv = novaConversa();
  const tel2 = novoTelefone();
  await adicionarItem(conv, tel2, ITEM_CLIENTE);
  assert.equal((await fechar(conv, tel2)).codigo, 'CADASTRO_NECESSARIO');
  const r = await cadastrar(conv, tel2, { cpf, nome: 'Outra Pessoa' });
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.telefone_vinculado, true);
  assert.equal(r.cliente.id, original.cliente.id);
  assert.equal(r.cliente.nome, original.cliente.nome);
  assert.equal(r.cliente.telefone_sufixo8, original.cliente.telefone_sufixo8);
  assert.equal(r.fechamento?.pedido_fechado, true, JSON.stringify(r.fechamento));
  const consulta = await get(`/api/chatbot/cliente?telefone=${tel2}&conversationId=${novaConversa()}`);
  assert.equal(consulta.existe, true, JSON.stringify(consulta));
});

let falhas = 0;
for (const { nome, fn } of testes) {
  try {
    await fn();
    console.log(`ok   ${nome}`);
  } catch (err) {
    falhas++;
    console.log(`FALHA ${nome}\n      ${err.message}`);
  }
}
console.log(`\n${testes.length - falhas}/${testes.length} passaram`);
process.exit(falhas ? 1 : 0);
