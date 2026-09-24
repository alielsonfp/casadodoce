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

console.log('--- TESTE 1: Busca por "Torta Alemã" no canal Cliente ---');
let sql1 = `
  SELECT id, nome, nome_normalizado, canal, preco, preco_numerico 
  FROM produtos 
  WHERE canal = 'Cliente' AND ativo = 1 AND (
    nome_normalizado = 'torta alema' OR 
    nome_normalizado LIKE '%torta alema%'
  )
  ORDER BY (CASE WHEN nome_normalizado = 'torta alema' THEN 0 ELSE 1 END)
  LIMIT 5;
`;
let res1 = runSql(sql1);
console.log('Resultados T1:', res1);

console.log('\n--- TESTE 2: Busca por "Torta Alemã" no canal Revenda ---');
let sql2 = `
  SELECT id, nome, nome_normalizado, canal, preco, preco_numerico 
  FROM produtos 
  WHERE canal = 'Revenda' AND ativo = 1 AND (
    nome_normalizado = 'torta alema' OR 
    nome_normalizado LIKE '%torta alema%'
  )
  ORDER BY (CASE WHEN nome_normalizado = 'torta alema' THEN 0 ELSE 1 END)
  LIMIT 5;
`;
let res2 = runSql(sql2);
console.log('Resultados T2:', res2);

console.log('\n--- TESTE 3: Busca por "Alema" (sem acento) ---');
let sql3 = `
  SELECT id, nome, nome_normalizado, canal 
  FROM produtos 
  WHERE ativo = 1 AND nome_normalizado LIKE '%alema%'
  ORDER BY (CASE WHEN nome_normalizado = 'torta alema' THEN 0 ELSE 1 END)
  LIMIT 5;
`;
let res3 = runSql(sql3);
console.log('Resultados T3:', res3);

console.log('\n--- TESTE 4: Busca por "Torta Morango" (priorização de exato/prefixo) ---');
let sql4 = `
  SELECT id, nome, nome_normalizado, canal 
  FROM produtos 
  WHERE canal = 'Cliente' AND ativo = 1 AND (
    nome_normalizado LIKE '%torta%' AND nome_normalizado LIKE '%morango%'
  )
  ORDER BY (
    CASE 
      WHEN nome_normalizado = 'torta morango' THEN 0
      WHEN nome_normalizado LIKE 'torta morango%' THEN 1
      WHEN nome_normalizado LIKE '%torta morango%' THEN 2
      WHEN nome_normalizado LIKE 'torta de morango%' THEN 3
      ELSE 4
    END
  ) ASC
  LIMIT 5;
`;
let res4 = runSql(sql4);
console.log('Resultados T4:', res4);
