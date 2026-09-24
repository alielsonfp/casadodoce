import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function normalizeText(text) {
  if (!text) return '';
  return text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

console.log('1. Buscando produtos do D1 remoto...');
const rawOutput = execSync(
  'npx wrangler d1 execute casadodoce-db --remote --command="SELECT id, nome, classe, recheio FROM produtos;" --json',
  { cwd: path.join(__dirname, '../backend'), encoding: 'utf-8' }
);

const parsed = JSON.parse(rawOutput);
const produtos = parsed[0]?.results || [];
console.log(`Encontrados ${produtos.length} produtos.`);

if (produtos.length === 0) {
  console.log('Nenhum produto para reindexar.');
  process.exit(0);
}

const sqlLines = produtos.map(p => {
  const nomeNorm = normalizeText(p.nome || '').replace(/'/g, "''");
  const classeNorm = normalizeText(p.classe || '').replace(/'/g, "''");
  const recheioNorm = normalizeText(p.recheio || '').replace(/'/g, "''");
  return `UPDATE produtos SET nome_normalizado = '${nomeNorm}', classe_normalizada = '${classeNorm}', recheio_normalizado = '${recheioNorm}' WHERE id = ${p.id};`;
});

const tempSqlPath = path.join(__dirname, 'temp_reindex.sql');
fs.writeFileSync(tempSqlPath, sqlLines.join('\n'), 'utf-8');
console.log(`2. Arquivo SQL gerado em ${tempSqlPath} com ${sqlLines.length} comandos.`);

console.log('3. Executando no D1 remoto...');
execSync(`npx wrangler d1 execute casadodoce-db --remote --file="${tempSqlPath}" -y`, {
  cwd: path.join(__dirname, '../backend'),
  stdio: 'inherit'
});

fs.unlinkSync(tempSqlPath);
console.log('4. Reindexação concluída com sucesso!');
