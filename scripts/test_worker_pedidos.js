// Testes do Worker de pedidos (arquivo único casa-do-doce-cloudflare, o que é colado
// no dashboard): funções internas + integração com a API local do Sistema.
// NUNCA apontar para produção: grava carrinhos de teste.
//
// Uso:
//   cd backend && npx wrangler dev --local --persist-to .wrangler/teste --port 8788
//   node scripts/test_worker_pedidos.js
import assert from 'node:assert';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const BASE_URL = process.env.BASE_URL || 'http://127.0.0.1:8788';
if (/workers\.dev|casadodoce\.com/.test(BASE_URL)) {
  console.error('Recusado: este teste grava dados e não pode rodar contra produção.');
  process.exit(1);
}

// o arquivo do dashboard só exporta o default: expõe as funções internas numa cópia temporária
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const codigo = readFileSync(join(raiz, 'casa-do-doce-cloudflare'), 'utf8');
const nomes = [
  'normalizarItem', 'itemParaApi', 'interpretarRespostaAgente', 'montarPlano', 'aplicarTrava', 'ajustarAlteracoes',
  'buildAgentQueryPrompt', 'linhaCarrinho', 'textoPergunta', 'MENSAGENS', 'validarLote', 'adicionarLote', 'buscarCarrinho',
  'telefoneDoCorpo', 'dataIso', 'salvarEncomenda', 'corpoLote', 'clienteRecusouOpcoes', 'mesmaPergunta',
  'ajustarRemocoes', 'removerDoCarrinho', 'naoEncontradoDeNovo'
];
const copia = join(mkdtempSync(join(tmpdir(), 'worker-')), 'worker.mjs');
writeFileSync(copia, `${codigo}\nexport { ${nomes.join(', ')} };\n`);
const W = await import(pathToFileURL(copia).href);

const cli = { baseUrl: BASE_URL, timeoutMs: 20000 };
const rodada = Date.now().toString(36);
let seq = 0;
const novaConversa = () => `teste-worker-${rodada}-${++seq}`;
const requisicao = (conversationId, itens, canal = 'Cliente') => ({
  conversationId, requestId: `req-${rodada}-${++seq}`, sourceMessageId: `msg-${rodada}-${seq}`,
  sourceMessageIds: [`msg-${rodada}-${seq}`], canal, itens
});
const planoBase = (lote, extra = {}) => ({
  acao: 'PROCESSAR', lote, finalizar: false, pendenciasAgente: [], tinhaPendencia: false,
  descartarPendencia: false, mensagensOriginais: [], ...extra
});
const resposta = (itens, extra = {}) => W.interpretarRespostaAgente(JSON.stringify({ status: 'ADICIONAR_ITENS', itens, ...extra }));

const testes = [];
const teste = (nome, fn) => testes.push({ nome, fn });

// --- funções internas ---

teste('produto_id e modo_atualizacao da IA chegam na API', () => {
  const r = resposta([{ nome: 'torta quatro leites', produto_id: '201', quantidade: 1.5, unidade: 'kg', modo_atualizacao: 'substituir' }]);
  assert.equal(r.status, 'ADICIONAR_ITENS');
  const item = r.itens[0];
  assert.equal(item.produto_id, 201);
  assert.equal(item.modo_atualizacao, 'substituir');
  assert.deepEqual(W.itemParaApi(item), { produto_id: 201, nome: 'TORTA QUATRO LEITES', quantidade: 1.5, unidade: 'kg', modo_atualizacao: 'substituir' });
  // "alterar": true também vale; sem nada continua somando (campos não vão)
  assert.equal(W.normalizarItem({ nome: 'x', quantidade: 1, alterar: true }).modo_atualizacao, 'substituir');
  const normal = W.itemParaApi(W.normalizarItem({ nome: 'beijinho', tamanho: 'p', quantidade: 10 }));
  assert.equal(normal.modo_atualizacao, undefined);
  assert.equal(normal.produto_id, undefined);
});

teste('Personalização continua indo na observação', () => {
  const item = W.normalizarItem({ nome: 'torta decorada', tamanho: 'p', quantidade: 1, descricao_personalizacao: 'tema futebol' });
  assert.equal(W.itemParaApi(item).observacao, 'Personalização: tema futebol');
  assert.equal(W.itemParaApi(item).variacao, undefined);
});

teste('Carrinho no prompt traz produto_id e a regra de alteração', () => {
  const linha = W.linhaCarrinho({ produto_id: 201, nome: 'TORTA QUATRO LEITES', quantidade: 1, unidade: 'kg' });
  assert.equal(linha, '1 kg de TORTA QUATRO LEITES [produto_id 201]');
  const prompt = W.buildAgentQueryPrompt({ estado: {}, pendencia: null, contexto: [], novas: [{ text: 'a torta queria de 1,5 kg' }], carrinho: [linha] });
  assert.match(prompt, /\[produto_id 201\]/);
  assert.match(prompt, /"modo_atualizacao": "substituir"/);
  assert.match(prompt, /torta não vira bolo/);
});

teste('Trava não tira alteração; repetição sem pedido continua saindo', () => {
  const carrinho = [{ produto_id: 201, nome: 'TORTA QUATRO LEITES', quantidade: 1, unidade: 'kg' }];
  const alterar = { ...W.normalizarItem({ nome: 'torta quatro leites', quantidade: 1.5, unidade: 'kg', produto_id: 201, modo_atualizacao: 'substituir' }) };
  const repetido = W.normalizarItem({ nome: 'torta quatro leites', quantidade: 1, unidade: 'kg' });
  const p = W.aplicarTrava(planoBase([alterar, repetido], { mensagensOriginais: ['a torta queria de 1,5 kg'] }), carrinho);
  assert.deepEqual(p.lote.map(i => i.modo_atualizacao), ['substituir']);
});

teste('Alteração sem produto_id: um item no carrinho = usa o dele; dois = pergunta; nenhum = item novo', () => {
  const alterar = W.normalizarItem({ nome: 'torta', quantidade: 1.5, unidade: 'kg', modo_atualizacao: 'substituir' });
  const um = W.ajustarAlteracoes(planoBase([alterar]), [{ produto_id: 201, nome: 'TORTA QUATRO LEITES' }, { produto_id: 1, nome: 'BEIJINHO' }]);
  assert.equal(um.lote[0].produto_id, 201);
  const dois = W.ajustarAlteracoes(planoBase([alterar]), [{ produto_id: 201, nome: 'TORTA QUATRO LEITES' }, { produto_id: 206, nome: 'TORTA BOMBOM' }]);
  assert.equal(dois.lote.length, 0);
  assert.equal(dois.pendenciasAgente[0].codigo, 'ITEM_AMBIGUO');
  assert.deepEqual(dois.pendenciasAgente[0].opcoes, ['TORTA QUATRO LEITES', 'TORTA BOMBOM']);
  assert.match(W.textoPergunta(dois.pendenciasAgente[0]), /Qual item do carrinho você quer alterar para 1,5 kg\? TORTA QUATRO LEITES ou TORTA BOMBOM\?/);
  const nenhum = W.ajustarAlteracoes(planoBase([alterar]), [{ produto_id: 1, nome: 'BEIJINHO' }]);
  assert.equal(nenhum.lote[0].modo_atualizacao, null);
  // produto_id que não está no carrinho é corrigido pelo nome
  const errado = W.ajustarAlteracoes(planoBase([{ ...alterar, produto_id: 999 }]), [{ produto_id: 201, nome: 'TORTA QUATRO LEITES' }]);
  assert.equal(errado.lote[0].produto_id, 201);
});

teste('Pendência de categoria respondida: o item genérico sai do lote (sem repetir a pergunta)', () => {
  const pendencia = {
    lote_original: [W.normalizarItem({ nome: 'salgadinhos', quantidade: 20 }), W.normalizarItem({ nome: 'beijinho', quantidade: 10 })],
    perguntas: [
      { codigo: 'CATEGORIA_INCOMPLETA', produto: 'SALGADINHOS', campo: 'produto', opcoes: [], pergunta: '', item_index: 0 },
      { codigo: 'TAMANHO_OBRIGATORIO', produto: 'BEIJINHO', campo: 'tamanho', opcoes: ['P', 'M', 'G'], pergunta: '', item_index: 1 }
    ],
    mensagens_originais: ['20 salgadinhos e 10 beijinhos']
  };
  const r = resposta([{ nome: 'mini quiches', variacao: 'alho poró', quantidade: 10 }, { nome: 'mini quiches', variacao: 'queijo', quantidade: 10 }]);
  const plano = W.montarPlano(r, pendencia, ['10 de alho poró e 10 de queijo, mini quiche']);
  // SALGADINHOS trocado; BEIJINHO (pergunta de tamanho, não respondida) continua no lote
  assert.deepEqual(plano.lote.map(i => i.nome), ['MINI QUICHES', 'MINI QUICHES', 'BEIJINHO']);
  // sem item novo na resposta (só o tamanho), nada é trocado
  const soTamanho = W.montarPlano(resposta([{ nome: 'beijinho', tamanho: 'P', quantidade: 10 }]), pendencia, ['P']);
  assert.deepEqual(soTamanho.lote.map(i => i.nome), ['BEIJINHO', 'SALGADINHOS']);
});

teste('Correção "está errado empada frango, o certo é assado frango": a empada sai do carrinho; com pergunta, espera', () => {
  const carrinho = [
    { produto_id: 256, nome: 'MINI EMPADAS (Frango)', quantidade: 24, unidade: 'unidade' },
    { produto_id: 259, nome: 'MINI QUICHES (Queijo)', quantidade: 24, unidade: 'unidade' }
  ];
  const r = resposta([{ nome: 'mini assado', variacao: 'frango', quantidade: 24 }], { itens_removidos: ['MINI EMPADAS (Frango)'] });
  const plano = W.ajustarRemocoes(W.montarPlano(r, null, ['está errado empada frango, o certo é assado frango']), carrinho);
  assert.equal(plano.acao, 'PROCESSAR');
  assert.deepEqual(plano.lote.map(i => i.nome), ['MINI ASSADO']);
  assert.deepEqual(plano.remover.map(i => i.produto_id), [256]);
  // só tirar, sem item novo, também processa
  const soTirar = W.ajustarRemocoes(W.montarPlano(resposta([], { itens_removidos: ['mini quiches queijo'] }), null, ['tira a quiche']), carrinho);
  assert.equal(soTirar.acao, 'PROCESSAR');
  assert.deepEqual(soTirar.remover.map(i => i.produto_id), [259]);
  // nome que não está no carrinho: nada a fazer
  const nada = W.ajustarRemocoes(W.montarPlano(resposta([], { itens_removidos: ['BEIJINHO'] }), null, ['tira o beijinho']), carrinho);
  assert.equal(nada.acao, 'SEM_ACAO');
  // dois itens com o mesmo nome: pergunta qual
  const dois = W.ajustarRemocoes(W.montarPlano(resposta([], { itens_removidos: ['MINI EMPADAS'] }), null, ['tira a empada']),
    [...carrinho, { produto_id: 255, nome: 'MINI EMPADAS (Carne)', quantidade: 10 }]);
  assert.equal(dois.pendenciasAgente[0].codigo, 'ITEM_AMBIGUO');
  assert.match(dois.pendenciasAgente[0].pergunta, /Qual item do carrinho você quer tirar\?/);
  // pergunta em aberto guardou a remoção no lote: a resposta tira a empada mesmo sem repetir itens_removidos
  const pendencia = {
    lote_original: [W.normalizarItem({ nome: 'mini assado', variacao: 'frango', quantidade: 24 }), { nome: 'MINI EMPADAS (Frango)', remover: true }],
    perguntas: [{ codigo: 'VARIACAO_OBRIGATORIA', produto: 'MINI ASSADO', campo: 'variacao', opcoes: [], pergunta: '', item_index: 0 }],
    mensagens_originais: ['está errado empada frango, o certo é assado frango']
  };
  const resp = W.ajustarRemocoes(W.montarPlano(resposta([{ nome: 'mini assado', variacao: 'Frango', quantidade: 24 }]), pendencia, ['frango']), carrinho);
  assert.deepEqual(resp.lote.map(i => i.nome), ['MINI ASSADO']);
  assert.deepEqual(resp.remover.map(i => i.produto_id), [256]);
  assert.doesNotMatch(W.buildAgentQueryPrompt({ estado: { canal: null }, pendencia, contexto: [], novas: [{ text: 'frango' }], hoje: '2026-10-27', carrinho: [] }), /remover/);
  // mensagem mostra o que entrou e o que saiu
  const m = W.MENSAGENS.itensAdicionados([], { itens_adicionados: [{ nome: 'MINI ASSADO SEM LACTOSE E SEM TRIGO (Frango)', quantidade: 24, operacao: 'adicionado' }] }, [carrinho[0]], 100);
  assert.match(m, /Carrinho atualizado!/);
  assert.match(m, /24x MINI EMPADAS \(Frango\) \(retirado\)/);
  assert.match(m, /R\$ 100,00/);
});

teste('Confirmação usa o nome do catálogo e mostra alteração', () => {
  const api = {
    itens_adicionados: [
      { nome: 'MINI QUICHES (Queijo)', quantidade: 10, unidade: 'unidade', operacao: 'adicionado' },
      { nome: 'TORTA QUATRO LEITES', quantidade: 1.5, unidade: 'kg', operacao: 'substituido' }
    ],
    carrinho: { total_parcial: 120.5 }
  };
  const m = W.MENSAGENS.itensAdicionados([W.normalizarItem({ nome: 'salgadinho', quantidade: 10 })], api);
  assert.match(m, /\*Carrinho atualizado!\*/);
  assert.match(m, /• 10x MINI QUICHES \(Queijo\)/);
  assert.match(m, /• 1,5 kg de TORTA QUATRO LEITES \(quantidade atualizada\)/);
  assert.match(m, /R\$ 120,50/);
  assert.doesNotMatch(m, /SALGADINHO/);
  const so = W.MENSAGENS.itensAdicionados([], { itens_adicionados: [api.itens_adicionados[0]], carrinho: { total_parcial: 15 } });
  assert.match(so, /\*Itens adicionados ao seu carrinho!\*/);
});

// --- integração com a API local ---

teste('API: "20 salgados variados" vira pergunta ao cliente, sem instrução de agente', async () => {
  const conv = novaConversa();
  const itens = resposta([{ nome: 'salgados variados', quantidade: 20 }]).itens;
  const v = await W.validarLote(cli, requisicao(conv, itens));
  assert.equal(v.valido, false);
  assert.equal(v.pendencias[0].codigo, 'CATEGORIA_INCOMPLETA');
  const msg = W.MENSAGENS.pendencias(v.pendencias);
  assert.match(msg, /^Antes de adicionar seu pedido ao carrinho, preciso confirmar um detalhe:\n\nQual tipo você deseja para salgados variados\? Temos Assados/);
  assert.doesNotMatch(msg, /agente|pergunte|produto_id|\(Assados/);
});

teste('API: torta Quatro Leites + bombom pergunta ao cliente', async () => {
  const itens = resposta([{ nome: 'torta quatro leites', variacao: 'bombom', quantidade: 1.5, unidade: 'kg' }]).itens;
  const v = await W.validarLote(cli, requisicao(novaConversa(), itens));
  assert.equal(v.pendencias[0].codigo, 'VARIACAO_INVALIDA');
  const msg = W.MENSAGENS.pendencias(v.pendencias);
  assert.match(msg, /Não temos TORTA QUATRO LEITES com "bombom"\. Deseja TORTA QUATRO LEITES sem "bombom" ou prefere outro produto\?\n/);
  assert.doesNotMatch(msg, /\(TORTA QUATRO LEITES\)/);
});

teste('API: correção tira a empada e põe o assado (de ponta a ponta); tirar de novo não é erro', async () => {
  const conv = novaConversa();
  const a = await W.adicionarLote(cli, requisicao(conv, resposta([
    { nome: 'mini empada', variacao: 'frango', quantidade: 24 },
    { nome: 'mini quiche', variacao: 'queijo', quantidade: 24 }
  ]).itens));
  assert.equal(a.ok, true, JSON.stringify(a));
  const noCarrinho = await W.buscarCarrinho(cli, conv);
  const r = resposta([{ nome: 'mini assado sem lactose', variacao: 'frango', quantidade: 24 }], { itens_removidos: [noCarrinho[0].nome] });
  const plano = W.aplicarTrava(W.ajustarRemocoes(W.montarPlano(r, null, ['está errado empada frango, o certo é assado frango']), noCarrinho), noCarrinho);
  const b = await W.adicionarLote(cli, requisicao(conv, plano.lote));
  assert.equal(b.ok, true, JSON.stringify(b));
  const tirou = await W.removerDoCarrinho(cli, conv, plano.remover[0]);
  assert.equal(tirou.removido, true);
  const depois = await W.buscarCarrinho(cli, conv);
  assert.deepEqual(depois.map(i => i.nome), ['MINI QUICHES (Queijo)', 'MINI ASSADO SEM LACTOSE E SEM TRIGO (Frango)']);
  assert.equal((await W.removerDoCarrinho(cli, conv, plano.remover[0])).removido, false);
});

teste('API: "a torta queria de 1,5 kg" substitui no carrinho (de ponta a ponta)', async () => {
  const conv = novaConversa();
  const a = await W.adicionarLote(cli, requisicao(conv, resposta([{ nome: 'torta quatro leites', quantidade: 1, unidade: 'kg' }]).itens));
  assert.equal(a.ok, true, JSON.stringify(a));
  const noCarrinho = await W.buscarCarrinho(cli, conv);
  assert.equal(noCarrinho[0].produto_id > 0, true, JSON.stringify(noCarrinho));
  // a IA devolveu sem produto_id: o Worker acha pelo carrinho
  const r = resposta([{ nome: 'torta', quantidade: 1.5, unidade: 'kg', modo_atualizacao: 'substituir' }]);
  const plano = W.aplicarTrava(W.ajustarAlteracoes(W.montarPlano(r, null, ['a torta queria de 1,5 kg']), noCarrinho), noCarrinho);
  assert.equal(plano.lote[0].produto_id, noCarrinho[0].produto_id);
  const b = await W.adicionarLote(cli, requisicao(conv, plano.lote));
  assert.equal(b.ok, true, JSON.stringify(b));
  assert.equal(b.dados.itens_adicionados[0].operacao, 'substituido');
  const depois = await W.buscarCarrinho(cli, conv);
  assert.deepEqual(depois.map(i => [i.nome, i.quantidade]), [['TORTA QUATRO LEITES', 1.5]]);
  assert.match(W.MENSAGENS.itensAdicionados(plano.lote, b.dados), /Carrinho atualizado!\*\n\n• 1,5 kg de TORTA QUATRO LEITES \(quantidade atualizada\)/);
});

teste('API: salgadinho respondido com o tipo grava o produto do catálogo', async () => {
  const conv = novaConversa();
  const itens = resposta([{ nome: 'salgadinho', variacao: 'quiche de queijo', quantidade: 10 }, { nome: 'mini quiches de alho-poró', quantidade: 10 }]).itens;
  const a = await W.adicionarLote(cli, requisicao(conv, itens));
  assert.equal(a.ok, true, JSON.stringify(a));
  assert.deepEqual(a.dados.itens_adicionados.map(i => i.nome), ['MINI QUICHES (Queijo)', 'MINI QUICHES (Alho poró)']);
});

// --- v3.9: não repetir a mesma pergunta ---

teste('Recusa das opções: "nenhuma das opções", "não é isso"; resposta normal não conta', () => {
  for (const t of ['Não seria nenhuma das opções', 'nenhuma', 'Nenhum desses', 'não é isso', 'Nao era esse', 'não quero nenhum', 'não serve esses']) {
    assert.equal(W.clienteRecusouOpcoes([t]), true, t);
  }
  for (const t of ['A torta queria de 1.5kg', 'pode ser o de cenoura', 'sem nenhum açúcar, o de laranja', 'é isso mesmo', 'o M']) {
    assert.equal(W.clienteRecusouOpcoes([t]), false, t);
  }
});

teste('Mesma pergunta: igual ignorando maiúsculas, acentos e espaços; diferente ou vazia não', () => {
  const a = W.MENSAGENS.pendencias([{ codigo: 'CATEGORIA_INCOMPLETA', produto: 'BOLO', campo: 'produto', opcoes: ['BOLO DE CENOURA', 'BOLO DE LARANJA'], pergunta: '', item_index: 0 }]);
  assert.equal(W.mesmaPergunta(a, a.toUpperCase()), true);
  assert.equal(W.mesmaPergunta(a, a.replace('CENOURA', 'CHOCOLATE')), false);
  assert.equal(W.mesmaPergunta(null, a), false);
  assert.match(W.MENSAGENS.encaminharEquipe(), /Não encontrei esse produto no nosso catálogo.*equipe.*orçamento/);
});

// --- v3.8: telefone do WhatsApp e dados da encomenda ---

teste('"Não encontrado" pela segunda vez seguida encaminha, mesmo com outro sabor (cmw96l14y00koxkpa4lmeh33z)', () => {
  const nao = (produto) => ({ codigo: 'PRODUTO_NAO_ENCONTRADO', produto, campo: 'produto', opcoes: [], pergunta: '' });
  const tamanho = { codigo: 'TAMANHO_OBRIGATORIO', produto: 'BEIJINHO', campo: 'tamanho', opcoes: ['P', 'M', 'G'], pergunta: '' };
  // empadinha de palmito -> de frango: o cliente não sabe o nome do catálogo
  assert.equal(W.naoEncontradoDeNovo({ perguntas: [nao('EMPADINHA DE PALMITO'), nao('FOLHEADO DE FRANGO')] }, [nao('EMPADINHA DE FRANGO')]), true);
  // primeira vez, ou a anterior era outra pergunta: ainda pergunta
  assert.equal(W.naoEncontradoDeNovo(null, [nao('EMPADINHA DE PALMITO')]), false);
  assert.equal(W.naoEncontradoDeNovo({ perguntas: [tamanho] }, [nao('EMPADINHA DE PALMITO')]), false);
  // a anterior não encontrada foi resolvida e agora só falta tamanho: segue perguntando
  assert.equal(W.naoEncontradoDeNovo({ perguntas: [nao('EMPADINHA')] }, [tamanho]), false);
  assert.match(W.MENSAGENS.encaminharEquipe(), /nossa equipe/);
});

teste('Telefone da ferramenta: só dígitos, 10 a 15; o resto é ignorado', () => {
  assert.equal(W.telefoneDoCorpo({ telefone: '+55 (48) 98779-0004' }), '5548987790004');
  assert.equal(W.telefoneDoCorpo({ phone: 48987790004 }), '48987790004');
  assert.equal(W.telefoneDoCorpo({ telefone: '{{phone}}' }), null);
  assert.equal(W.telefoneDoCorpo({ telefone: '123' }), null);
  assert.equal(W.telefoneDoCorpo({}), null);
});

teste('Data do cliente vira AAAA-MM-DD; formato desconhecido não vai', () => {
  assert.equal(W.dataIso('2026-10-27'), '2026-10-27');
  assert.equal(W.dataIso('27/10/2026'), '2026-10-27');
  assert.equal(W.dataIso('7/1/2027'), '2027-01-07');
  assert.equal(W.dataIso('amanhã'), null);
  assert.equal(W.dataIso(undefined), null);
});

teste('Telefone vai no corpo do lote para a API', () => {
  const corpo = W.corpoLote({ ...requisicao('c', []), telefone: '48987790004' });
  assert.equal(corpo.telefone, '48987790004');
});

teste('API: data, retirada, loja e horário ditos pelo cliente ficam no carrinho', async () => {
  const conv = novaConversa();
  const itens = resposta([{ nome: 'brigadeiro', tamanho: 'M', quantidade: 10 }]).itens;
  assert.equal((await W.adicionarLote(cli, requisicao(conv, itens))).ok, true);
  await W.salvarEncomenda(cli, conv, '48987790004', {
    data_encomenda: '27/10/2026', retirada_ou_entrega: 'retirada', loja: 'Cocal do Sul', horario_entrega: '15:00', canal_pretendido: 'Cliente'
  });
  const c = await W.buscarCarrinho(cli, conv);
  assert.equal(c.length, 1);
  const bruto = (await (await fetch(`${BASE_URL}/api/chatbot/carrinho?conversationId=${conv}`)).json()).carrinho;
  assert.equal(bruto.data_encomenda, '2026-10-27');
  assert.equal(bruto.retirada_ou_entrega, 'Retirada');
  assert.equal(bruto.loja, 'Cocal do Sul');
  assert.equal(bruto.horario_entrega, '15:00');
  assert.equal(bruto.periodo_entrega, 'tarde');
  assert.equal(bruto.telefone, '48987790004');
  // sem nenhum dado, não chama a API (e não quebra)
  await W.salvarEncomenda(cli, conv, null, { canal_pretendido: 'Cliente' });
});

teste('API: revendedor aprovado, sem canal informado, recebe preço de Revenda pelo telefone', async () => {
  const login = await (await fetch(`${BASE_URL}/api/auth/login`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: process.env.ADMIN_EMAIL || 'admin@casadodoce.com.br', senha: process.env.ADMIN_SENHA || 'SenhaForteSegura123!' })
  })).json();
  const auth = { 'Content-Type': 'application/json', Authorization: `Bearer ${login.token}` };
  const telefone = `4897${String(Date.now()).slice(-7)}`;
  const criado = await (await fetch(`${BASE_URL}/api/admin/clientes`, {
    method: 'POST', headers: auth, body: JSON.stringify({ nome: `Revenda worker ${rodada}`, telefone, tipo_pessoa: 'PJ' })
  })).json();
  const aprovado = await (await fetch(`${BASE_URL}/api/admin/clientes/${criado.cliente.id}/revenda`, {
    method: 'PATCH', headers: auth, body: JSON.stringify({ revenda_aprovada: true, observacao: 'teste worker' })
  })).json();
  assert.equal(aprovado.sucesso, true, JSON.stringify(aprovado));
  const itens = resposta([{ nome: 'beijinho', tamanho: 'P', quantidade: 100 }]).itens;
  const a = await W.adicionarLote(cli, { ...requisicao(novaConversa(), itens, null), telefone });
  assert.equal(a.ok, true, JSON.stringify(a));
  assert.equal(a.dados.carrinho.canal, 'Revenda');
  assert.equal(a.dados.carrinho.itens[0].preco_numerico, 1.45);
});

let ok = 0;
for (const t of testes) {
  try {
    await t.fn();
    ok++;
    console.log(`✅ ${t.nome}`);
  } catch (e) {
    console.log(`❌ ${t.nome}\n   ${e.message}`);
  }
}
console.log(`\n${ok}/${testes.length} testes passaram.`);
process.exit(ok === testes.length ? 0 : 1);
