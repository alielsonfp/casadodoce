// Auditoria do catálogo (canal Cliente): para cada produto ativo, testa as formas comuns de pedir
// (nome exato, sem parênteses, sem acento, só o sabor da torta, "bolo" no lugar de torta, diminutivo)
// na rota validar-lote, que não grava nada, e classifica: OK, PERGUNTA (o produto está entre as opções),
// ERRADO (pegou outro produto), NAO_ACHOU, OUTRO. Rodar depois de mudar o catálogo.
// Uso (servidor local ligado com a base que se quer auditar):
//   cd backend && npx wrangler d1 execute casadodoce-db --local --json --command "SELECT * FROM produtos WHERE ativo=1" > ../produtos_auditoria.json
//   BASE_URL=http://127.0.0.1:8787 node scripts/auditoria_catalogo.mjs produtos_auditoria.json
// Resultado detalhado em auditoria_resultados.json (mesma pasta do arquivo de produtos).
import { readFileSync, writeFileSync } from 'node:fs';
const B = process.env.BASE_URL || 'http://127.0.0.1:8787';
import { dirname, join, resolve } from 'node:path';
const ARQUIVO = resolve(process.argv[2] || 'produtos_auditoria.json');
const SAIDA = join(dirname(ARQUIVO), 'auditoria_resultados.json');
const produtos = JSON.parse(readFileSync(ARQUIVO, 'utf8'))[0].results.filter(p => p.canal === 'Cliente');
const semAcento = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '');
const semParenteses = s => s.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();

function variantes(p) {
  const nome = p.nome.trim();
  const base = semParenteses(nome);
  const kg = String(p.unidade || '').toLowerCase() === 'kg';
  const v = [['exato', nome]];
  if (base !== nome) v.push(['sem_parenteses', base]);
  v.push(['minusculo_sem_acento', semAcento(nome).toLowerCase()]);
  const cat = semAcento(String(p.catalogo || '')).toLowerCase();
  const n = semAcento(base).toLowerCase();
  if (cat === 'tortas' && /^torta\s+/.test(n)) {
    const sabor = n.replace(/^torta\s+(de\s+)?/, '');
    v.push(['so_sabor', sabor]);
    v.push(['bolo_no_lugar_de_torta', `bolo de ${sabor}`]);
    v.push(['diminutivo', `tortinha de ${sabor}`]);
  }
  if (cat === 'bolos' && /^bolo\s+/.test(n)) {
    v.push(['diminutivo', n.replace(/^bolo\b/, 'bolinho')]);
  }
  return v.map(([tipo, texto]) => ({ tipo, item: { nome: texto, quantidade: kg ? 1 : 2, ...(kg ? { unidade: 'kg' } : {}), ...(p.tamanho ? { tamanho: p.tamanho } : {}) } }));
}

let seq = 0;
async function validar(item) {
  const r = await fetch(B + '/api/chatbot/carrinho/validar-lote', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ conversationId: `aud-${++seq}`, telefone: '5548900001111', canal: 'Cliente', itens: [item] })
  });
  return r.json();
}
function classificar(p, j) {
  const it = j.itens?.[0];
  if (j.codigo === 'LOTE_VALIDO' && it) return it.produto_id === p.id ? ['OK', ''] : ['ERRADO', `pegou ${it.nome}${it.tamanho ? ` (${it.tamanho})` : ''} #${it.produto_id}`];
  const pend = (j.pendencias || [])[0] || {};
  const ids = (pend.opcoes_detalhe || []).map(o => o.produto_id ?? o.id);
  const opcoes = (pend.opcoes || []).map(String);
  const citado = ids.includes(p.id) || opcoes.some(o => semAcento(o).toUpperCase().includes(semAcento(semParenteses(p.nome)).toUpperCase()));
  const resumo = `${pend.codigo || j.codigo}: ${(pend.mensagem || j.mensagem || '').slice(0, 160)}`;
  if (citado) return ['PERGUNTA', `${opcoes.length} opção(ões) | ${resumo}`];
  if (pend.codigo === 'PRODUTO_NAO_ENCONTRADO') return ['NAO_ACHOU', resumo];
  return ['OUTRO', resumo];
}

const tarefas = produtos.flatMap(p => variantes(p).map(v => ({ p, ...v })));
const resultados = [];
let i = 0;
async function trabalhador() {
  while (i < tarefas.length) {
    const t = tarefas[i++];
    try {
      const [classe, detalhe] = classificar(t.p, await validar(t.item));
      resultados.push({ id: t.p.id, produto: t.p.nome, tamanho: t.p.tamanho, catalogo: t.p.catalogo, classe_cat: t.p.classe, tipo: t.tipo, pedido: t.item.nome, resultado: classe, detalhe });
    } catch (e) { resultados.push({ id: t.p.id, produto: t.p.nome, tipo: t.tipo, pedido: t.item.nome, resultado: 'ERRO', detalhe: String(e.message) }); }
  }
}
await Promise.all(Array.from({ length: 6 }, trabalhador));
writeFileSync(SAIDA, JSON.stringify(resultados, null, 1));
const cont = {};
for (const r of resultados) { const k = `${r.tipo} ${r.resultado}`; cont[k] = (cont[k] || 0) + 1; }
console.log(`${produtos.length} produtos, ${resultados.length} pedidos testados`);
console.log(Object.entries(cont).sort().map(([k, v]) => `${k.padEnd(36)} ${v}`).join('\n'));
