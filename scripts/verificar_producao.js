// Verificação pós-deploy das correções de 20/10/2026, SÓ com validar-lote:
// não grava carrinho, pedido nem idempotência, então pode rodar contra produção.
//
// Uso:
//   BASE_URL=https://casadodoce-sistema.anderson-9d7.workers.dev node scripts/verificar_producao.js
//   (sem BASE_URL usa a API local http://127.0.0.1:8788)
//
// Alteração de peso num carrinho real: depois de pôr "torta quatro leites 1 kg"
// numa conversa de teste pelo Chatvolt, rode com CONVERSA_TESTE=<conversationId>
// e o passo 5 confere que o envio com "substituir" seria uma substituição.
import assert from 'node:assert';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8788';
const CONVERSA_TESTE = process.env.CONVERSA_TESTE || '';
const conversa = () => `verificacao-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

// data futura comum (daqui a 10 dias), para os dados da encomenda
const futura = new Date(Date.now() + 10 * 86400000);
const DATA = `${futura.getFullYear()}-${String(futura.getMonth() + 1).padStart(2, '0')}-${String(futura.getDate()).padStart(2, '0')}`;

async function validar(itens, extra = {}, conversationId = conversa()) {
  const res = await fetch(`${BASE_URL}/api/chatbot/carrinho/validar-lote`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversationId, canal: 'Cliente', itens, ...extra })
  });
  return res.json();
}
const pendencia = (r) => r.pendencias?.[0] || {};

const passos = [];
const passo = (nome, fn) => passos.push({ nome, fn });

passo('1. "20 salgados variados" pergunta o tipo (não vira PALITOS SALGADOS)', async () => {
  const p = pendencia(await validar([{ nome: 'salgados variados', quantidade: 20 }]));
  assert.equal(p.codigo, 'CATEGORIA_INCOMPLETA', JSON.stringify(p));
  assert.equal(p.categoria, 'Salgados');
  assert.equal(p.quantidade, 20);
  assert.ok(!p.opcoes.some(o => /PALITOS/.test(o)), JSON.stringify(p.opcoes));
  return p.mensagem;
});

passo('2. "20 doces" pergunta o tipo (não vira DOCES ESPECIAIS)', async () => {
  const p = pendencia(await validar([{ nome: 'doce', quantidade: 20 }]));
  assert.equal(p.codigo, 'CATEGORIA_INCOMPLETA', JSON.stringify(p));
  assert.equal(p.categoria, 'Doces');
  return p.mensagem;
});

passo('3. "20 salgadinhos" pergunta o tipo com as opções mini do catálogo', async () => {
  const p = pendencia(await validar([{ nome: 'salgadinhos', quantidade: 20 }]));
  assert.equal(p.codigo, 'CATEGORIA_INCOMPLETA', JSON.stringify(p));
  assert.ok(p.opcoes.includes('Mini Quiches') && p.opcoes.every(o => o.startsWith('Mini ')), JSON.stringify(p.opcoes));
  // a mensagem vai direto ao cliente pelo Worker: sem instrução para o agente
  assert.ok(!/agente|pergunte|produto_id/i.test(p.mensagem), p.mensagem);
  const tipo = await validar([{ nome: 'salgadinho', variacao: 'quiche de queijo', quantidade: 20 }]);
  assert.equal(tipo.sucesso, true, JSON.stringify(tipo));
  assert.equal(tipo.itens[0].nome, 'MINI QUICHES (Queijo)');
  return `${p.opcoes.join(', ')} | com o tipo: ${tipo.itens[0].nome}`;
});

passo('4. Torta Quatro Leites + variação "bombom" é recusada', async () => {
  const p = pendencia(await validar([{ nome: 'torta quatro leites', variacao: 'bombom', quantidade: 1.5, unidade: 'kg' }]));
  assert.equal(p.codigo, 'VARIACAO_INVALIDA', JSON.stringify(p));
  return p.mensagem;
});

passo('5. Alteração de 1 kg para 1,5 kg com produto_id + substituir', async () => {
  const base = await validar([{ nome: 'torta quatro leites', quantidade: 1, unidade: 'kg' }]);
  assert.equal(base.sucesso, true, JSON.stringify(base));
  const produtoId = base.itens[0].produto_id;
  const item = { produto_id: produtoId, quantidade: 1.5, unidade: 'kg', modo_atualizacao: 'substituir' };
  const r = await validar([item], {}, CONVERSA_TESTE || conversa());
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.itens[0].quantidade, 1.5);
  if (CONVERSA_TESTE) {
    assert.equal(r.itens[0].operacao, 'substituido', `o carrinho ${CONVERSA_TESTE} não tem a torta ${produtoId}: ${JSON.stringify(r)}`);
    return `carrinho ${CONVERSA_TESTE}: substituiria por 1,5 kg (produto_id ${produtoId})`;
  }
  // sem peso a API não aceita
  assert.equal(pendencia(await validar([{ produto_id: produtoId, modo_atualizacao: 'substituir' }])).codigo, 'PESO_OBRIGATORIO');
  return `payload aceito (produto_id ${produtoId}); para conferir a substituição num carrinho real use CONVERSA_TESTE`;
});

passo('6. Entrega só com "14:00", sem período, é aceita', async () => {
  const r = await validar([{ nome: 'beijinho', tamanho: 'P', quantidade: 10 }], {
    data_encomenda: DATA, retirada_ou_entrega: 'entrega', horario_entrega: '14:00'
  });
  assert.equal(r.sucesso, true, `${DATA}: ${JSON.stringify(r)}`);
  return `${DATA} às 14:00 (período deduzido: tarde)`;
});

passo('7. Personalização em descricao_personalizacao vai para a observação', async () => {
  const r = await validar([{ nome: 'torta decorada', tamanho: 'P', quantidade: 1, descricao_personalizacao: 'tema futebol, escrever Parabéns' }]);
  assert.equal(r.sucesso, true, JSON.stringify(r));
  assert.equal(r.itens[0].observacao, 'tema futebol, escrever Parabéns');
  return r.itens[0].observacao;
});

console.log(`Verificando ${BASE_URL} (somente validar-lote, nada é gravado)\n`);
let falhas = 0;
for (const p of passos) {
  try {
    const detalhe = await p.fn();
    console.log(`✅ ${p.nome}\n   ${detalhe}`);
  } catch (e) {
    falhas++;
    console.log(`❌ ${p.nome}\n   ${e.message}`);
  }
}
console.log(`\n${passos.length - falhas}/${passos.length} verificações passaram.`);
process.exit(falhas ? 1 : 0);
