import assert from 'node:assert';
import {
  parseQuantidadeItem,
  validarDataHorarioPedido,
  HORARIO_LOJA,
  FERIADOS_LOJA,
  obterDataSaoPaulo
} from '../backend/src/business.ts';
import {
  validarCPF,
  validarCNPJ,
  validarEmail,
  montarEnderecoCompleto,
  buscarEnderecoPorCep
} from '../backend/src/db.ts';

console.log('='.repeat(80));
console.log('🧪 TESTE COMPLETO DAS NOVAS REGRAS E FUNÇÕES DO WORKER');
console.log('='.repeat(80));

// ---------------------------------------------------------------------------
// 1. Testes de parseQuantidadeItem
// ---------------------------------------------------------------------------
console.log('\n▶️ 1. Testando parseQuantidadeItem...');

// Não informado -> default 1, valida=true, informada=false
const vazio = parseQuantidadeItem('');
assert.strictEqual(vazio.valor, 1);
assert.strictEqual(vazio.valida, true);
assert.strictEqual(vazio.informada, false);
console.log('  ✅ [PASS] Entrada vazia: valor=1, valida=true, informada=false');

const nulo = parseQuantidadeItem(null);
assert.strictEqual(nulo.valor, 1);
assert.strictEqual(nulo.valida, true);
assert.strictEqual(nulo.informada, false);
console.log('  ✅ [PASS] Entrada null: valor=1, valida=true, informada=false');

// Decimais com ponto e vírgula
const decPonto = parseQuantidadeItem('0.5');
assert.strictEqual(decPonto.valor, 0.5);
assert.strictEqual(decPonto.valida, true);
assert.strictEqual(decPonto.informada, true);
console.log('  ✅ [PASS] Decimal "0.5": valor=0.5, valida=true, informada=true');

const decVirgula = parseQuantidadeItem('2,5');
assert.strictEqual(decVirgula.valor, 2.5);
assert.strictEqual(decVirgula.valida, true);
assert.strictEqual(decVirgula.informada, true);
console.log('  ✅ [PASS] Decimal com vírgula "2,5": valor=2.5, valida=true, informada=true');

// Inválidos: 0, negativos, texto
const zero = parseQuantidadeItem('0');
assert.strictEqual(zero.valida, false);
assert.strictEqual(zero.informada, true);
console.log('  ✅ [PASS] Zero "0": valida=false (bloqueia)');

const negativo = parseQuantidadeItem('-1.5');
assert.strictEqual(negativo.valida, false);
assert.strictEqual(negativo.informada, true);
console.log('  ✅ [PASS] Negativo "-1.5": valida=false (bloqueia)');

const textoInvalido = parseQuantidadeItem('abc');
assert.strictEqual(textoInvalido.valida, false);
assert.strictEqual(textoInvalido.informada, true);
console.log('  ✅ [PASS] Texto inválido "abc": valida=false (bloqueia)');


// ---------------------------------------------------------------------------
// 2. Testes de validarDataHorarioPedido
// ---------------------------------------------------------------------------
console.log('\n▶️ 2. Testando validarDataHorarioPedido...');

// Data não informada
const semData = validarDataHorarioPedido({ retirada_ou_entrega: 'retirada' });
assert.strictEqual(semData.valido, false);
assert.strictEqual(semData.codigo, 'ATENDIMENTO_HUMANO_NECESSARIO');
console.log('  ✅ [PASS] Sem data_encomenda: bloqueia com ATENDIMENTO_HUMANO_NECESSARIO');

// Domingo: 2027-03-07 é domingo - retirada/entrega permitidas das 08:00 às 20:30
const pedidoDomingo = validarDataHorarioPedido({
  data_encomenda: '2027-03-07',
  retirada_ou_entrega: 'retirada'
});
assert.notStrictEqual(pedidoDomingo.codigo, 'DATA_LOJA_FECHADA');
console.log('  ✅ [PASS] Data em domingo (2027-03-07): não bloqueia com DATA_LOJA_FECHADA');

// Feriado: 2026-12-25
const pedidoFeriado = validarDataHorarioPedido({
  data_encomenda: '2026-12-25',
  retirada_ou_entrega: 'retirada'
});
assert.strictEqual(pedidoFeriado.valido, false);
assert.strictEqual(pedidoFeriado.codigo, 'DATA_LOJA_FECHADA');
console.log('  ✅ [PASS] Data em feriado (2026-12-25 Natal): bloqueia com DATA_LOJA_FECHADA');

// Entrega sem período (entrega não tem horário exato, só manhã ou tarde)
const entregaSemHorario = validarDataHorarioPedido({
  data_encomenda: '2027-03-01', // segunda-feira
  retirada_ou_entrega: 'entrega'
});
assert.strictEqual(entregaSemHorario.valido, false);
assert.strictEqual(entregaSemHorario.codigo, 'PERIODO_ENTREGA_NECESSARIO');
console.log('  ✅ [PASS] Entrega sem período: bloqueia com PERIODO_ENTREGA_NECESSARIO');

// Entrega com período e horário válidos para data futura
const entregaValidaFutura = validarDataHorarioPedido({
  data_encomenda: '2027-03-01', // segunda-feira
  retirada_ou_entrega: 'entrega',
  periodo_entrega: 'tarde',
  horario_entrega: '14:30'
});
assert.strictEqual(entregaValidaFutura.valido, true);
console.log('  ✅ [PASS] Entrega válida para data futura (segunda 14:30): aprovada');

// Retirada válida para data futura
const retiradaValida = validarDataHorarioPedido({
  data_encomenda: '2027-03-02',
  retirada_ou_entrega: 'retirada',
  periodo_entrega: 'tarde',
  horario_entrega: '15:00'
});
assert.strictEqual(retiradaValida.valido, true);
console.log('  ✅ [PASS] Retirada válida para dia útil (com período e horário): aprovada');

// Retirada sem horário_entrega numa data futura: agora bloqueia
const retiradaSemHorario = validarDataHorarioPedido({
  data_encomenda: '2027-03-02',
  retirada_ou_entrega: 'retirada'
});
assert.strictEqual(retiradaSemHorario.codigo, 'HORARIO_ENTREGA_NECESSARIO');
console.log('  ✅ [PASS] Retirada sem período/horário: bloqueia com HORARIO_ENTREGA_NECESSARIO');


// ---------------------------------------------------------------------------
// 3. Testes de Validação de Documentos (CPF / CNPJ / Email)
// ---------------------------------------------------------------------------
console.log('\n▶️ 3. Testando validação de CPF, CNPJ e E-mail...');

// CPF
assert.strictEqual(validarCPF('111.111.111-11'), false, 'Dígitos repetidos devem ser inválidos');
assert.strictEqual(validarCPF('123.456.789-00'), false, 'Dígitos verificadores errados');
assert.strictEqual(validarCPF('52998224725'), true, 'CPF válido sem formatação');
assert.strictEqual(validarCPF('529.982.247-25'), true, 'CPF válido com formatação');
console.log('  ✅ [PASS] Validador de CPF: detecta inválidos, repetidos e aceita válidos');

// CNPJ
assert.strictEqual(validarCNPJ('00.000.000/0000-00'), false, 'CNPJ com zeros repetidos deve falhar');
assert.strictEqual(validarCNPJ('11.222.333/0001-99'), false, 'CNPJ com dígitos errados');
assert.strictEqual(validarCNPJ('07.526.557/0001-00'), true, 'CNPJ válido');
assert.strictEqual(validarCNPJ('07526557000100'), true, 'CNPJ válido sem formatação');
console.log('  ✅ [PASS] Validador de CNPJ: detecta inválidos e aceita válidos');

// E-mail
assert.strictEqual(validarEmail('teste@casadodoce.com.br'), true);
assert.strictEqual(validarEmail('cliente.vip@gmail.com'), true);
assert.strictEqual(validarEmail('invalido'), false);
assert.strictEqual(validarEmail('sem_arroba.com'), false);
assert.strictEqual(validarEmail('@semusuario.com'), false);
console.log('  ✅ [PASS] Validador de E-mail: filtra endereços malformados');


// ---------------------------------------------------------------------------
// 4. Testes de Montagem de Endereço Completo
// ---------------------------------------------------------------------------
console.log('\n▶️ 4. Testando montarEnderecoCompleto...');

const enderecoMontado = montarEnderecoCompleto({
  logradouro: 'Rua das Flores',
  numero: '123',
  complemento: 'Sala 4',
  edificio: 'Executivo Prime',
  apartamento: '401',
  bloco: 'A',
  bairro: 'Centro',
  cidade: 'Criciúma',
  uf: 'SC',
  cep: '88801-000'
});

assert(enderecoMontado.includes('Rua das Flores, 123'));
assert(enderecoMontado.includes('Sala 4'));
assert(enderecoMontado.includes('Edifício Executivo Prime'));
assert(enderecoMontado.includes('Apto 401'));
assert(enderecoMontado.includes('Bloco A'));
assert(enderecoMontado.includes('Centro'));
assert(enderecoMontado.includes('Criciúma/SC'));
assert(enderecoMontado.includes('CEP 88801-000'));
console.log(`  ✅ [PASS] Endereço montado com sucesso: "${enderecoMontado}"`);


// ---------------------------------------------------------------------------
// 5. Testes da API ViaCEP (buscarEnderecoPorCep)
// ---------------------------------------------------------------------------
console.log('\n▶️ 5. Testando buscarEnderecoPorCep (ViaCEP)...');

const cepInvalido = await buscarEnderecoPorCep('123');
assert.strictEqual(cepInvalido.ok, false);
assert.strictEqual(cepInvalido.motivo, 'CEP_NAO_ENCONTRADO');
console.log('  ✅ [PASS] CEP com tamanho incorreto rejeitado imediatamente');

try {
  const cepValido = await buscarEnderecoPorCep('01001-000'); // Praça da Sé, SP
  if (cepValido.ok) {
    assert.strictEqual(cepValido.endereco.uf, 'SP');
    assert.strictEqual(cepValido.endereco.cidade, 'São Paulo');
    assert.strictEqual(cepValido.endereco.estado, 'São Paulo');
    console.log(`  ✅ [PASS] Consulta ViaCEP online (01001-000): ${cepValido.endereco.logradouro}, ${cepValido.endereco.bairro} - ${cepValido.endereco.cidade}/${cepValido.endereco.uf}`);
  } else {
    console.log(`  ⚠️ [AVISO] ViaCEP retornou indisponível/não encontrado (esperado se offline): ${cepValido.motivo}`);
  }
} catch (err) {
  console.log(`  ⚠️ [AVISO] Conexão com ViaCEP falhou (ambiente sem internet): ${err.message}`);
}

// ---------------------------------------------------------------------------
// 6. Testes de Integração de Rotas HTTP via app.request()
// ---------------------------------------------------------------------------
console.log('\n▶️ 6. Testando endpoints HTTP via app.request()...');

import app from '../backend/src/index.ts';

// Teste /health
const resHealth = await app.request('/health');
assert.strictEqual(resHealth.status, 200);
const dataHealth = await resHealth.json();
assert.strictEqual(dataHealth.sucesso, true);
assert.strictEqual(dataHealth.status, 'online');
console.log('  ✅ [PASS] GET /health -> 200 OK (online)');

// Teste /api/chatbot/cep com CEP válido
const resCep = await app.request('/api/chatbot/cep?cep=01001000');
assert.strictEqual(resCep.status, 200);
const dataCep = await resCep.json();
if (dataCep.sucesso) {
  assert.strictEqual(dataCep.cidade, 'São Paulo');
  assert.strictEqual(dataCep.uf, 'SP');
  console.log('  ✅ [PASS] GET /api/chatbot/cep?cep=01001000 -> 200 OK (São Paulo/SP)');
} else {
  console.log(`  ⚠️ [AVISO] GET /api/chatbot/cep retornou: ${dataCep.codigo}`);
}

// Teste /api/chatbot/cep com CEP inválido
const resCepInvalido = await app.request('/api/chatbot/cep?cep=invalido');
assert.strictEqual(resCepInvalido.status, 200);
const dataCepInvalido = await resCepInvalido.json();
assert.strictEqual(dataCepInvalido.sucesso, false);
assert.strictEqual(dataCepInvalido.codigo, 'CEP_NAO_ENCONTRADO');
console.log('  ✅ [PASS] GET /api/chatbot/cep?cep=invalido -> CEP_NAO_ENCONTRADO');

// Teste /api/chatbot/carrinho/item com quantidade inválida (deve retornar 400 QUANTIDADE_INVALIDA)
const resQtdInvalida = await app.request('/api/chatbot/carrinho/item', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    chave: 'test-user',
    nome: 'Bolo de Chocolate',
    quantidade: '0'
  })
});
assert.strictEqual(resQtdInvalida.status, 400);
const dataQtdInvalida = await resQtdInvalida.json();
assert.strictEqual(dataQtdInvalida.sucesso, false);
assert.strictEqual(dataQtdInvalida.codigo, 'QUANTIDADE_INVALIDA');
console.log('  ✅ [PASS] POST /api/chatbot/carrinho/item (quantidade=0) -> 400 QUANTIDADE_INVALIDA');

console.log('\n' + '='.repeat(80));
console.log('🎉 TODOS OS TESTES (UNITÁRIOS + ENDPOINTS HTTP) PASSARAM COM SUCESSO!');
console.log('='.repeat(80));

