// Emergência só com reclamação de pedido no motivo; o resto vai para o Comercial
// Uso: npx tsx scripts/test_destino_encaminhamento.js
import assert from 'node:assert';
import { destinoDoEncaminhamento } from '../backend/src/business.ts';

const vaiPara = (motivo, destino = 'emergencia') => destinoDoEncaminhamento(destino, motivo).destino;

// continua na Emergência: reclamação de pedido
for (const motivo of [
  'Cliente relata que faltou 10 brigadeiros na entrega.',
  'Faltaram os salgados no pedido de hoje.',
  'Pedido não chegou até agora, cliente aguardando desde as 14h.',
  'Cliente disse que o pedido ainda não chegou.',
  'Cliente diz que não recebeu a encomenda.',
  'A torta chegou amassada.',
  'Bolo veio estragado, cliente pede solução.',
  'Os doces derreteram na entrega.',
  'Entrega atrasada, cliente reclamando.',
  'Veio errado: pediu torta de morango e recebeu de limão.',
  'Pedido incompleto, veio sem a caixa de doces.',
  'Cliente quer reembolso porque o produto veio com problema.',
  'Problema com o pedido entregue ontem.',
  'Cliente encontrou cabelo no salgado.'
]) assert.equal(vaiPara(motivo), 'emergencia', motivo);

// vai para o Comercial: não é reclamação de pedido
for (const motivo of [
  'Cliente pediu a lista de cestas de Natal. O envio do catálogo de Natal falhou no sistema.',
  'Cliente enviou foto do status e perguntou qual seria esse produto.',
  'Cliente respondeu um status com imagem perguntando o nome do produto.',
  'Cliente quer saber o valor do cento de doces.',
  'Cliente quer docinho concha do mar, não está no catálogo.',
  'Cliente pediu desconto no pedido de 50 brigadeiros.',
  'Cliente perguntou como funciona a entrega.',
  '',
  'Imagem recebida.'
]) assert.equal(vaiPara(motivo), 'comercial', motivo);

// os outros destinos nunca mudam
assert.equal(vaiPara('qualquer coisa', 'comercial'), 'comercial');
assert.equal(vaiPara('faltou produto', 'comercial'), 'comercial');
assert.equal(vaiPara('', 'cadastro'), 'cadastro');
assert.equal(destinoDoEncaminhamento('emergencia', 'Catálogo não foi enviado').trocado, true);
assert.equal(destinoDoEncaminhamento('emergencia', 'Faltou um bolo').trocado, false);
console.log('OK: destino do encaminhamento');
