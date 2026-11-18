import assert from 'node:assert';
import { DatabaseSync } from 'node:sqlite';

console.log('🧪 Iniciando teste do Webhook Consultar Cliente...');

// Simular SQLite em memória
const db = new DatabaseSync(':memory:');

db.exec(`
  CREATE TABLE clientes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nome TEXT NOT NULL,
    telefone TEXT NOT NULL,
    telefone_clean TEXT,
    telefone_sufixo8 TEXT,
    tipo_pessoa TEXT,
    documento TEXT,
    cpf TEXT,
    cnpj TEXT,
    email TEXT,
    data_nascimento TEXT,
    cep TEXT,
    logradouro TEXT,
    numero TEXT,
    complemento TEXT,
    bairro TEXT,
    cidade TEXT,
    uf TEXT,
    endereco TEXT,
    endereco_pendente INTEGER DEFAULT 0,
    revenda_aprovada INTEGER DEFAULT 0,
    ultima_conversa_id TEXT,
    criado_em TEXT DEFAULT CURRENT_TIMESTAMP,
    atualizado_em TEXT DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE clientes_telefones (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    cliente_id INTEGER NOT NULL,
    telefone TEXT NOT NULL,
    telefone_sufixo8 TEXT
  );

  CREATE TABLE carrinhos (
    chave TEXT PRIMARY KEY,
    conversation_id TEXT,
    cliente TEXT,
    telefone TEXT,
    itens TEXT,
    status TEXT DEFAULT 'aberto',
    fechado_pelo_consultor INTEGER DEFAULT 0,
    ultima_atualizacao TEXT DEFAULT CURRENT_TIMESTAMP
  );
`);

// Inserir dados de teste
db.exec(`
  INSERT INTO clientes (nome, telefone, telefone_clean, telefone_sufixo8, tipo_pessoa, cpf, email, data_nascimento, cep, numero, bairro, cidade, uf, revenda_aprovada)
  VALUES ('Anderson Teste', '12992532456', '12992532456', '992532456', 'PF', '12345678909', 'anderson@teste.com', '1990-01-01', '12345000', '100', 'Centro', 'Taubaté', 'SP', 1);

  INSERT INTO clientes (nome, telefone, telefone_clean, telefone_sufixo8, tipo_pessoa, cpf, email, data_nascimento, cep, numero, bairro, cidade, uf, revenda_aprovada, ultima_conversa_id)
  VALUES ('Carlos Conectado', '11988887777', '11988887777', '988887777', 'PF', '98765432100', 'carlos@teste.com', '1985-05-05', '01001000', '200', 'Sé', 'São Paulo', 'SP', 0, 'conv_carlos_123');

  INSERT INTO clientes (nome, telefone, telefone_clean, telefone_sufixo8, tipo_pessoa, endereco, endereco_pendente)
  VALUES ('Maria Incompleta', '11977776666', '11977776666', '977776666', 'PF', 'Rua B', 1);

  INSERT INTO carrinhos (chave, conversation_id, cliente, telefone, itens, status, fechado_pelo_consultor)
  VALUES ('conv_carrinho_xyz', 'conv_carrinho_xyz', 'Cliente do Carrinho', '12992532456', '[{"nome":"Bolo de Cenoura","quantidade":1,"preco":45}]', 'aberto', 0);
`);

// Funções lógicas a testar
const ETAPA_CONSULTAR_CLIENTE_PADRAO = 'cmt1oty8s01yd10iarjl17w9d';

const verificarCadastroCompleto = (cli) => {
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

function limparTelefone(tel) {
  let limpo = (tel || '').replace(/\D/g, '');
  if (limpo.startsWith('55') && limpo.length >= 12) {
    limpo = limpo.slice(2);
  }
  return limpo;
}

function extrairSufixo8(tel) {
  const limpo = limparTelefone(tel);
  return limpo.slice(-8);
}

function buscarClientePorTelefone(tel) {
  const sufixo8 = extrairSufixo8(tel);
  const limpo = limparTelefone(tel);
  if (!sufixo8) return null;
  const stmt = db.prepare('SELECT * FROM clientes WHERE telefone_sufixo8 = ? OR telefone_clean = ? LIMIT 1');
  return stmt.get(sufixo8, limpo);
}

function processarWebhook(payload) {
  const eventType = String(payload.eventType || payload.event_type || '').trim();
  const stepId = String(payload.stepId || payload.step_id || '').trim();
  const conversationId = String(payload.conversationId || payload.conversation_id || '').trim();
  const userPhoneNumber = String(payload.userPhoneNumber || payload.user_phone_number || payload.telefone || '').trim();
  const userName = String(payload.userName || payload.user_name || payload.nome || '').trim();
  const etapaEsperada = ETAPA_CONSULTAR_CLIENTE_PADRAO;

  if (eventType && eventType !== 'STEP_ENTERED') {
    return { sucesso: true, ignorado: true, motivo: `Evento "${eventType}" ignorado.` };
  }

  if (stepId && stepId !== etapaEsperada) {
    return { sucesso: true, ignorado: true, motivo: 'Etapa diferente da esperada.', stepId, stepId_esperado: etapaEsperada };
  }

  if (!conversationId && !userPhoneNumber && !userName) {
    return { sucesso: false, erro: 'Identificador obrigatório ausente.' };
  }

  let cliente = null;
  let telefoneConsultado = userPhoneNumber;
  let metodoBusca = '';

  if (userPhoneNumber && /\d/.test(userPhoneNumber)) {
    cliente = buscarClientePorTelefone(userPhoneNumber);
    if (cliente) metodoBusca = 'telefone_payload';
  }

  let carrinho = null;
  if (conversationId) {
    carrinho = db.prepare('SELECT * FROM carrinhos WHERE chave = ? OR conversation_id = ?').get(conversationId, conversationId);
    if (!cliente && carrinho?.telefone && /\d/.test(carrinho.telefone)) {
      telefoneConsultado = carrinho.telefone;
      cliente = buscarClientePorTelefone(carrinho.telefone);
      if (cliente) metodoBusca = 'telefone_carrinho';
    }
  }

  if (!cliente && conversationId) {
    cliente = db.prepare('SELECT * FROM clientes WHERE ultima_conversa_id = ? ORDER BY id DESC LIMIT 1').get(conversationId);
    if (cliente) metodoBusca = 'ultima_conversa_id';
  }

  const existe = Boolean(cliente);
  const aprovado = existe ? Boolean(cliente.revenda_aprovada) : false;
  const canalPadrao = aprovado ? 'Revenda' : 'Cliente';
  const cadastroCompleto = verificarCadastroCompleto(cliente);

  return {
    sucesso: true,
    existe,
    encontrado: existe,
    mensagem: existe ? `Cliente ${cliente.nome} encontrado com sucesso.` : 'Cliente não encontrado.',
    conversationId: conversationId || null,
    stepId: stepId || null,
    telefone_consultado: telefoneConsultado || null,
    metodo_busca: metodoBusca || null,
    cliente: cliente || null,
    cliente_id: cliente?.id || null,
    cliente_nome: cliente?.nome || null,
    cliente_telefone: cliente?.telefone || null,
    cliente_documento: cliente?.documento || cliente?.cpf || cliente?.cnpj || null,
    revenda_aprovada: aprovado,
    canal_padrao: canalPadrao,
    cadastro_completo: cadastroCompleto,
    carrinho: carrinho ? { tem_carrinho: true, status: carrinho.status } : { tem_carrinho: false }
  };
}

// TESTE 1: Consulta cliente existente pelo telefone do webhook
console.log('▶️ Teste 1: Consulta por telefone');
const res1 = processarWebhook({
  eventType: 'STEP_ENTERED',
  stepId: 'cmt1oty8s01yd10iarjl17w9d',
  conversationId: 'conv_123',
  userPhoneNumber: '5512992532456',
  userName: 'Anderson'
});
assert.strictEqual(res1.sucesso, true);
assert.strictEqual(res1.encontrado, true);
assert.strictEqual(res1.cliente_nome, 'Anderson Teste');
assert.strictEqual(res1.revenda_aprovada, true);
assert.strictEqual(res1.canal_padrao, 'Revenda');
assert.strictEqual(res1.cadastro_completo, true);
assert.strictEqual(res1.metodo_busca, 'telefone_payload');
console.log('✅ Teste 1 OK: Cliente encontrado por telefone e revenda aprovada reconhecida.');

// TESTE 2: Consulta por carrinho quando telefone ausente no payload
console.log('▶️ Teste 2: Consulta por telefone do carrinho');
const res2 = processarWebhook({
  eventType: 'STEP_ENTERED',
  stepId: 'cmt1oty8s01yd10iarjl17w9d',
  conversationId: 'conv_carrinho_xyz'
});
assert.strictEqual(res2.sucesso, true);
assert.strictEqual(res2.encontrado, true);
assert.strictEqual(res2.metodo_busca, 'telefone_carrinho');
assert.strictEqual(res2.carrinho.tem_carrinho, true);
console.log('✅ Teste 2 OK: Cliente encontrado via telefone do carrinho.');

// TESTE 3: Consulta por ultima_conversa_id
console.log('▶️ Teste 3: Consulta por ultima_conversa_id');
const res3 = processarWebhook({
  eventType: 'STEP_ENTERED',
  stepId: 'cmt1oty8s01yd10iarjl17w9d',
  conversationId: 'conv_carlos_123'
});
assert.strictEqual(res3.sucesso, true);
assert.strictEqual(res3.encontrado, true);
assert.strictEqual(res3.cliente_nome, 'Carlos Conectado');
assert.strictEqual(res3.metodo_busca, 'ultima_conversa_id');
assert.strictEqual(res3.revenda_aprovada, false);
assert.strictEqual(res3.canal_padrao, 'Cliente');
console.log('✅ Teste 3 OK: Cliente encontrado via ultima_conversa_id.');

// TESTE 4: Cliente com cadastro incompleto (endereco_pendente = 1)
console.log('▶️ Teste 4: Cliente com cadastro incompleto');
const res4 = processarWebhook({
  eventType: 'STEP_ENTERED',
  stepId: 'cmt1oty8s01yd10iarjl17w9d',
  userPhoneNumber: '11977776666'
});
assert.strictEqual(res4.sucesso, true);
assert.strictEqual(res4.encontrado, true);
assert.strictEqual(res4.cadastro_completo, false);
console.log('✅ Teste 4 OK: cadastro_completo = false para endereco_pendente.');

// TESTE 5: Etapa diferente da etapa esperada
console.log('▶️ Teste 5: Etapa diferente');
const res5 = processarWebhook({
  eventType: 'STEP_ENTERED',
  stepId: 'outra_etapa_qualquer',
  userPhoneNumber: '5512992532456'
});
assert.strictEqual(res5.sucesso, true);
assert.strictEqual(res5.ignorado, true);
console.log('✅ Teste 5 OK: Etapa diferente é ignorada com sucesso.');

// TESTE 6: Evento diferente de STEP_ENTERED
console.log('▶️ Teste 6: Evento diferente');
const res6 = processarWebhook({
  eventType: 'MESSAGE_CREATED',
  stepId: 'cmt1oty8s01yd10iarjl17w9d',
  userPhoneNumber: '5512992532456'
});
assert.strictEqual(res6.sucesso, true);
assert.strictEqual(res6.ignorado, true);
console.log('✅ Teste 6 OK: Evento diferente de STEP_ENTERED é ignorado.');

// TESTE 7: Cliente não cadastrado
console.log('▶️ Teste 7: Cliente não existente');
const res7 = processarWebhook({
  eventType: 'STEP_ENTERED',
  stepId: 'cmt1oty8s01yd10iarjl17w9d',
  conversationId: 'conv_desconhecida',
  userPhoneNumber: '11999990000'
});
assert.strictEqual(res7.sucesso, true);
assert.strictEqual(res7.encontrado, false);
assert.strictEqual(res7.cliente, null);
console.log('✅ Teste 7 OK: Retorna encontrado = false quando cliente não existe.');

console.log('🎉 TODOS OS TESTES PASSARAM COM SUCESSO!');
