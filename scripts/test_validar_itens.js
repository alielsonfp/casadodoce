// Testes de validarItensParaFechamento e da classificação de preço, com D1 simulado
// Uso: npx tsx scripts/test_validar_itens.js
import assert from 'node:assert';
import { validarItensParaFechamento } from '../backend/src/db.ts';
import { apresentarProduto, camposPreco, resumoPrecoItens } from '../backend/src/business.ts';

const produtos = {
  1: { id: 1, nome: 'Torta', preco: 'R$ 50,00', preco_numerico: 50, sob_consulta: 0, personalizado: 0, preco_tipo: 'fixo', unidade: 'unidade' },
  2: { id: 2, nome: 'Consulta', preco: 'Consulte', preco_numerico: 0, sob_consulta: 1, personalizado: 0, preco_tipo: 'sob_consulta' },
  3: { id: 3, nome: 'Bento', preco: 'R$ 29,50', preco_numerico: 29.5, sob_consulta: 0, personalizado: 1, preco_tipo: 'fixo' },
  4: { id: 4, nome: 'Torta Bombom', preco: 'R$ 69,00', preco_numerico: 69, sob_consulta: 0, personalizado: 0, preco_tipo: 'estimado', unidade: 'kg' },
  5: { id: 5, nome: 'Monte Seu Presente P', preco: 'Consulte', preco_numerico: 0, sob_consulta: 1, personalizado: 1, preco_tipo: 'estimado' }
};
const db = { prepare: () => ({ bind: (id) => ({ first: async () => produtos[id] || null }) }) };
const ok = (i) => ({ produto_id: 1, nome: 'Torta', quantidade: 1, subtotal: 50, preco_numerico: 50, ...i });
const run = (itens) => validarItensParaFechamento(db, itens);
const codigos = (r) => r.pendencias.map(p => p.codigo);

// bloqueios (dado corrompido)
assert.equal((await run([ok({ quantidade: 0 })])).codigo, 'ITEM_CARRINHO_INVALIDO');
assert.equal((await run([ok({ subtotal: 0 })])).codigo, 'ITEM_CARRINHO_INVALIDO');
assert.equal((await run([ok({ subtotal: 0 })])).atendimento_humano, false);
assert.equal((await run([ok({ produto_id: 99 })])).codigo, 'PRODUTO_NAO_ENCONTRADO');
assert.equal((await run([{ nome: 'Avulso sem preço', quantidade: 1, subtotal: 0, preco_numerico: 0 }])).codigo, 'ITEM_CARRINHO_INVALIDO');

// passa sem pendência
let r = await run([ok()]);
assert.equal(r.valido, true); assert.deepEqual(r.pendencias, []);
assert.equal((await run([{ nome: 'Avulso', quantidade: 1, subtotal: 5, preco_numerico: 5 }])).valido, true);
assert.equal((await run([ok({ preco_numerico: 50.005 })])).pendencias.length, 0);

// não bloqueiam mais: viram pendência
r = await run([ok({ produto_id: 2, preco_numerico: 0, subtotal: 0 })]);
assert.equal(r.valido, true); assert.deepEqual(codigos(r), ['PRODUTO_SOB_CONSULTA']);
r = await run([ok({ produto_id: 3, preco_numerico: 29.5, subtotal: 29.5, personalizado: true, aprovado: false })]);
assert.equal(r.valido, true); assert.deepEqual(codigos(r), ['ITEM_PERSONALIZADO_PENDENTE']);
r = await run([ok({ produto_id: 3, preco_numerico: 29.5, subtotal: 29.5, aprovado: true })]);
assert.deepEqual(codigos(r), []);
r = await run([ok({ preco_numerico: 45, subtotal: 45 })]);
assert.equal(r.valido, true); assert.deepEqual(codigos(r), ['PRODUTO_PRECO_DIVERGENTE']);
r = await run([ok({ produto_id: 5, preco_numerico: 0, subtotal: 0, personalizado: true })]);
assert.equal(r.valido, true); assert.deepEqual(codigos(r), ['ITEM_PERSONALIZADO_PENDENTE', 'PRODUTO_SOB_CONSULTA']);

// itens anotados com preco_tipo/unidade vindos do banco (carrinho antigo sem esses campos)
r = await run([ok({ produto_id: 4, preco_numerico: 69, quantidade: 1.5, subtotal: 103.5 })]);
assert.equal(r.itens[0].preco_tipo, 'estimado'); assert.equal(r.itens[0].unidade, 'kg');

// classificação de preço
assert.equal(camposPreco(produtos[4]).preco_estimado, true);
assert.match(camposPreco(produtos[4]).aviso_preco, /pesagem/);
assert.equal(camposPreco(produtos[1]).aviso_preco, null);
assert.equal(camposPreco({ unidade: 'kg' }).preco_tipo, 'estimado'); // fallback sem preco_tipo
assert.equal(camposPreco({ sob_consulta: 1 }).preco_tipo, 'sob_consulta');
assert.equal(apresentarProduto(produtos[2]).preco, null);
assert.equal(apresentarProduto(produtos[5]).preco, null);
assert.equal(apresentarProduto(produtos[5]).preco_estimado, true);
assert.equal(apresentarProduto(produtos[1]).preco, 'R$ 50,00');
assert.equal(apresentarProduto(produtos[3]).necessita_atendimento_humano, true);

// resumo do total
assert.equal(resumoPrecoItens([{ preco_tipo: 'fixo', preco_numerico: 10 }]).total_estimado, false);
assert.equal(resumoPrecoItens([{ preco_tipo: 'estimado', unidade: 'kg', preco_numerico: 69 }]).total_estimado, true);
assert.equal(resumoPrecoItens([{ preco_tipo: 'sob_consulta', preco_numerico: 0 }]).possui_item_sem_preco, true);

console.log('OK: validarItensParaFechamento + classificação de preço');
