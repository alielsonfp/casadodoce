import { execSync } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function runSql(sql) {
  const safeSql = sql.replace(/"/g, '\\"');
  const res = execSync(
    `npx wrangler d1 execute casadodoce-db --remote --command="${safeSql}" --json`,
    { cwd: path.join(__dirname, '../backend'), encoding: 'utf-8' }
  );
  return JSON.parse(res)[0]?.results || [];
}

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✅ PASS: ${message}`);
    passed++;
  } else {
    console.error(`  ❌ FAIL: ${message}`);
    failed++;
  }
}

console.log('================================================================');
console.log('TESTES DE VALIDAÇÃO: FRENTES 1, 2 E 3 (CASA DO DOCE)');
console.log('================================================================\n');

// -----------------------------------------------------------------------------
// FRENTE 1: BUSCA NORMALIZADA DE PRODUTOS
// -----------------------------------------------------------------------------
console.log('--- FRENTE 1: BUSCA NORMALIZADA DE PRODUTOS ---');

// T1: 'Torta Alemã' no canal Cliente deve retornar ID 188
const resT1 = runSql(`
  SELECT id, nome, canal, preco_numerico FROM produtos 
  WHERE canal = 'Cliente' AND ativo = 1 AND (
    nome_normalizado = 'torta alema' OR nome_normalizado LIKE '%torta alema%'
  )
  ORDER BY (CASE WHEN nome_normalizado = 'torta alema' THEN 0 ELSE 1 END)
  LIMIT 5;
`);
assert(resT1.length > 0 && resT1[0].id === 188, `T1: 'Torta Alemã' (Cliente) retorna ID 188 (obtido: ${resT1[0]?.id})`);

// T2: 'Torta Alemã' no canal Revenda deve retornar ID 796
const resT2 = runSql(`
  SELECT id, nome, canal, preco_numerico FROM produtos 
  WHERE canal = 'Revenda' AND ativo = 1 AND (
    nome_normalizado = 'torta alema' OR nome_normalizado LIKE '%torta alema%'
  )
  ORDER BY (CASE WHEN nome_normalizado = 'torta alema' THEN 0 ELSE 1 END)
  LIMIT 5;
`);
assert(resT2.length > 0 && resT2[0].id === 796, `T2: 'Torta Alemã' (Revenda) retorna ID 796 (obtido: ${resT2[0]?.id})`);

// T3: 'Alema' (sem acento) deve encontrar tanto ID 188 quanto ID 796
const resT3 = runSql(`
  SELECT id, nome, canal FROM produtos 
  WHERE ativo = 1 AND nome_normalizado LIKE '%alema%'
  ORDER BY id ASC;
`);
const idsT3 = resT3.map(r => r.id);
assert(idsT3.includes(188) && idsT3.includes(796), `T3: 'Alema' encontra IDs 188 e 796 (obtidos: ${idsT3.join(', ')})`);

// T4: 'Torta Morango' prioriza nome exato/prefixo antes de outros itens
const resT4 = runSql(`
  SELECT id, nome, nome_normalizado FROM produtos 
  WHERE canal = 'Cliente' AND ativo = 1 AND (
    nome_normalizado LIKE '%torta%' AND nome_normalizado LIKE '%morango%'
  )
  ORDER BY (
    CASE 
      WHEN nome_normalizado = 'torta morango' THEN 0
      WHEN nome_normalizado LIKE 'torta morango%' THEN 1
      WHEN nome_normalizado LIKE '%torta morango%' THEN 2
      ELSE 3
    END
  ) ASC
  LIMIT 5;
`);
assert(resT4.length > 0 && resT4[0].id === 218 && resT4[0].nome === 'TORTA MORANGO', `T4: 'Torta Morango' prioriza ID 218 'TORTA MORANGO' no topo (obtido: ID ${resT4[0]?.id} '${resT4[0]?.nome}')`);

// T5: Busca de termo no meio da frase (ex: 'nata e suspiro')
const resT5 = runSql(`
  SELECT id, nome FROM produtos 
  WHERE ativo = 1 AND nome_normalizado LIKE '%nata e suspiro%'
  LIMIT 5;
`);
assert(resT5.length > 0, `T5: Busca no meio da frase ('nata e suspiro') retorna produto (obtido: ${resT5[0]?.nome})`);

// -----------------------------------------------------------------------------
// FRENTE 2: REGRAS DE NEGÓCIO E FECHAMENTO MANUAL DE PEDIDO
// -----------------------------------------------------------------------------
console.log('\n--- FRENTE 2: REGRAS DE HORÁRIO, QUANTIDADE FRACIONADA E FECHAMENTO ---');

import { parseQuantidadeItem, validarDataHorarioPedido } from '../backend/src/business.ts';

// T6: Quantidade fracionada (0.5 kg)
const qtdFrac = parseQuantidadeItem('0.5');
assert(qtdFrac.valida === true && qtdFrac.valor === 0.5, `T6: Leitura de quantidade fracionada ('0.5' -> 0.5 kg)`);

// T7: Validação de horário - Domingo permitido para retirada/entrega (08:00-20:30)
const domingoVal = validarDataHorarioPedido({
  data_encomenda: '2026-09-27', // Domingo
  horario_entrega: '14:00',
  retirada_ou_entrega: 'Retirada'
});
assert(domingoVal.codigo !== 'DATA_LOJA_FECHADA', `T7: Domingo não é bloqueado como loja fechada (retornou: ${domingoVal.mensagem})`);

// -----------------------------------------------------------------------------
// FRENTE 3: GESTÃO E CADASTRO DE CLIENTES (PF / PJ / DOCUMENTOS / CEP)
// -----------------------------------------------------------------------------
console.log('\n--- FRENTE 3: VALIDAÇÃO DE DOCUMENTOS, CEP E CLIENTES ---');

import {
  validarCPF,
  validarCNPJ,
  validarDataNascimento,
  validarTelefoneBR,
  buscarEnderecoPorCep
} from '../backend/src/db.ts';

// T8: Validação de CPF
assert(validarCPF('52998224725') === true, `T8.1: CPF válido (52998224725) aceito`);
assert(validarCPF('11111111111') === false, `T8.2: CPF com dígitos repetidos (11111111111) rejeitado`);
assert(validarCPF('12345678900') === false, `T8.3: CPF com dígitos verificadores inválidos rejeitado`);

// T9: Validação de CNPJ
assert(validarCNPJ('11444777000161') === true, `T9.1: CNPJ válido (11444777000161) aceito`);
assert(validarCNPJ('00000000000000') === false, `T9.2: CNPJ zerado rejeitado`);
assert(validarCNPJ('11444777000199') === false, `T9.3: CNPJ com dígitos verificadores inválidos rejeitado`);

// T10: Validação de Data de Nascimento (PF)
assert(validarDataNascimento('1990-05-15').valida === true, `T10.1: Data de nascimento válida (1990-05-15) aceita`);
assert(validarDataNascimento('2099-01-01').valida === false, `T10.2: Data de nascimento futura (2099-01-01) rejeitada`);
assert(validarDataNascimento('1850-01-01').valida === false, `T10.3: Idade irreal (> 125 anos) rejeitada`);

// T11: Validação de Telefone BR com DDD
assert(validarTelefoneBR('48999998888') === true, `T11.1: Celular 11 dígitos com DDD (48999998888) aceito`);
assert(validarTelefoneBR('4834331234') === true, `T11.2: Fixo 10 dígitos com DDD (4834331234) aceito`);
assert(validarTelefoneBR('1234567') === false, `T11.3: Telefone incompleto sem DDD rejeitado`);

// T12: Consulta de CEP no ViaCEP
const cepResult = await buscarEnderecoPorCep('88801-000');
assert(
  cepResult.ok === true && cepResult.endereco.cidade.toLowerCase().includes('crici'),
  `T12: Consulta de CEP 88801-000 via ViaCEP retorna Criciúma/SC (obtido: ${cepResult.endereco?.cidade}/${cepResult.endereco?.uf})`
);

console.log('\n================================================================');
console.log(`TOTAL DE TESTES: ${passed + failed} | APROVADOS: ${passed} | FALHAS: ${failed}`);
console.log('================================================================');

if (failed > 0) {
  process.exit(1);
}
