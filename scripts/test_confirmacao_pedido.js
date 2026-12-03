// Mensagem de confirmação que a API envia ao cliente quando o pedido fecha
// Uso: npx tsx scripts/test_confirmacao_pedido.js
import assert from 'node:assert';
import { MENSAGEM_PEDIR_CADASTRO, mensagemPedidoFechado } from '../backend/src/business.ts';

const base = {
  id_pedido: 'PED-20261027-1234',
  conversation_id: 'c',
  telefone: '48987790004',
  cliente: 'Cliente Teste',
  endereco: '',
  itens_lista: '',
  total_final: 19,
  data_hora: '',
  status: 'Aguardando Pagamento',
  data_encomenda: '2026-10-27',
  retirada_ou_entrega: 'Retirada',
  periodo_entrega: 'tarde',
  horario_entrega: '15:00',
  loja: 'Cocal do Sul'
};
const brigadeiro = { nome: 'BRIGADEIRO', tamanho: 'M', quantidade: 10, preco_numerico: 1.9, subtotal: 19 };
const sem = { estimado: false, revisao: false, foraDoHorario: false };
let falhas = 0;
const teste = (nome, fn) => {
  try { fn(); console.log(`ok   ${nome}`); } catch (e) { falhas++; console.log(`FALHA ${nome}\n      ${e.message}`); }
};

teste('retirada: número do pedido, itens, total, data, horário e loja', () => {
  const m = mensagemPedidoFechado(base, [brigadeiro], sem);
  assert.match(m, /Pedido PED-20261027-1234 registrado/);
  assert.match(m, /• 10x BRIGADEIRO \(M\) - R\$\s?19,00/);
  assert.match(m, /\*Total:\* R\$\s?19,00/);
  assert.match(m, /Retirada:\* 27\/10\/2026 às 15:00 em Cocal do Sul/);
  assert.match(m, /continua o atendimento com você para o pagamento/);
  assert.doesNotMatch(m, /aproximado|estimado/);
});

teste('entrega: só o período (nunca horário) e endereço', () => {
  const m = mensagemPedidoFechado({ ...base, retirada_ou_entrega: 'Entrega', loja: '', horario_entrega: '14:00', endereco: 'Rua Teste, 10 - Centro' }, [brigadeiro], sem);
  assert.match(m, /Entrega:\* 27\/10\/2026, no período da tarde/);
  assert.doesNotMatch(m, /14:00/);
  assert.match(m, /📍 Rua Teste, 10 - Centro/);
  // taxa de entrega: o total é dos produtos e a equipe informa a taxa
  assert.match(m, /\*Total dos produtos:\*/);
  assert.match(m, /taxa de entrega depende da região e não está incluída no total/);
});

teste('retirada não fala de taxa de entrega', () => {
  const m = mensagemPedidoFechado(base, [brigadeiro], sem);
  assert.doesNotMatch(m, /taxa de entrega|dos produtos/);
});

teste('kg com vírgula e total estimado; preço a definir; revisão e fora do horário', () => {
  const torta = { nome: 'TORTA QUATRO LEITES', quantidade: 1.5, unidade: 'kg', preco_tipo: 'por_kg', preco_numerico: 59, subtotal: 88.5 };
  const bento = { nome: 'BENTÔ CAKE', quantidade: 1, preco_tipo: 'sob_consulta', preco_numerico: 0, subtotal: 0 };
  const m = mensagemPedidoFechado({ ...base, total_final: 88.5 }, [torta, bento], { estimado: true, revisao: true, foraDoHorario: true });
  assert.match(m, /• 1,5 kg de TORTA QUATRO LEITES - R\$\s?88,50/);
  assert.match(m, /• 1x BENTÔ CAKE - preço a definir/);
  assert.match(m, /\*Total estimado:\*/);
  assert.match(m, /ajustado na pesagem/);
  assert.match(m, /equipe vai revisar/);
  assert.match(m, /próximo dia útil/);
});

teste('só período, sem horário', () => {
  const m = mensagemPedidoFechado({ ...base, horario_entrega: '' }, [brigadeiro], sem);
  assert.match(m, /Retirada:\* 27\/10\/2026 \(tarde\) em Cocal do Sul/);
});

teste('pedido de cadastro: todos os dados de uma vez, sem pedir telefone', () => {
  for (const campo of [/Nome completo/, /CPF \(ou CNPJ/, /Data de nascimento/, /E-mail/, /Rua e número/, /Bairro/, /Cidade/, /• CEP/, /edifício, bloco e apartamento/]) {
    assert.match(MENSAGEM_PEDIR_CADASTRO, campo);
  }
  assert.doesNotMatch(MENSAGEM_PEDIR_CADASTRO, /telefone/i);
  assert.match(MENSAGEM_PEDIR_CADASTRO, /carrinho fica guardado/);
});

process.exit(falhas ? 1 : 0);
