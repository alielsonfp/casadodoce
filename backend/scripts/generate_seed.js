import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Função de hash PBKDF2 usando crypto do Node / WebCrypto
async function hashPassword(senha, salt) {
  return new Promise((resolve, reject) => {
    crypto.pbkdf2(senha, salt, 100000, 32, 'sha256', (err, derivedKey) => {
      if (err) reject(err);
      else resolve(derivedKey.toString('hex'));
    });
  });
}

function parsePreco(str) {
  if (!str) return 0.0;
  const limpo = str.toString()
    .replace(/[R$\s]/g, '')
    .replace(',', '.');
  const num = parseFloat(limpo);
  return isNaN(num) ? 0.0 : num;
}

function escapeSql(str) {
  if (str === null || str === undefined) return 'NULL';
  return `'${str.toString().replace(/'/g, "''")}'`;
}

async function run() {
  console.log('Gerando seed SQL...');

  // 1. Usuários
  const adminSalt = 'salt_admin_casa_do_doce_2026';
  const adminHash = await hashPassword('SenhaForteSegura123!', adminSalt);

  const operadorSalt = 'salt_operador_casa_do_doce_2026';
  const operadorHash = await hashPassword('Operador123!', operadorSalt);

  const cozinhaSalt = 'salt_cozinha_casa_do_doce_2026';
  const cozinhaHash = await hashPassword('Cozinha123!', cozinhaSalt);

  let sql = `-- ==========================================================
-- SEED INICIAL: Casa do Doce
-- Usuários, Configurações, Catálogos R2 e 858 Produtos
-- ==========================================================

-- 1. USUÁRIOS PADRÃO
INSERT OR REPLACE INTO usuarios (id, nome, email, senha_hash, salt, perfil, ativo) VALUES
('usr_admin_01', 'Gerência Casa do Doce', 'admin@casadodoce.com.br', '${adminHash}', '${adminSalt}', 'admin', 1),
('usr_operador_01', 'Atendimento Loja', 'operador@casadodoce.com.br', '${operadorHash}', '${operadorSalt}', 'operador', 1),
('usr_cozinha_01', 'Cozinha e Produção', 'cozinha@casadodoce.com.br', '${cozinhaHash}', '${cozinhaSalt}', 'cozinha', 1);

-- 2. CONFIGURAÇÕES DO SISTEMA (HORÁRIOS E REGRAS)
INSERT OR REPLACE INTO configuracoes (chave, valor, descricao) VALUES
('horarios_semana', '{"seg_sex":{"abertura":"07:00","fechamento":"18:00","aberto":true},"sab":{"abertura":"08:00","fechamento":"12:00","aberto":true},"dom":{"abertura":"00:00","fechamento":"00:00","aberto":false}}', 'Horário de funcionamento padrão da Casa do Doce'),
('feriados', '["2026-01-01","2026-04-03","2026-04-21","2026-05-01","2026-06-04","2026-09-07","2026-10-12","2026-11-02","2026-11-15","2026-12-25"]', 'Datas com atendimento especial ou fechamento'),
('telefone_contato', '{"whatsapp":"11988887777","loja_centro":"1133334444"}', 'Telefones oficiais para contato e recuperação de carrinhos'),
('taxa_entrega_padrao', '{"valor":15.00,"tempo_minutos":45}', 'Configuração de logística e entrega');

-- 3. OS 11 CATÁLOGOS CANÔNICOS (INTEGRADOS AO R2)
INSERT OR REPLACE INTO catalogos_pdf (chave, titulo, canal, r2_object_key, url_publica, tamanho_bytes) VALUES
('doces_cliente', 'Catálogo de Doces', 'Cliente', 'catalogos/Catalogo_Doces_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1LnYYB9Wb0syEcur2UKNcS6WJDR1gf7ig', 43034880),
('bolos_cliente', 'Catálogo de Bolos', 'Cliente', 'catalogos/Catalogo_Bolos_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1rAKeR0wq5Lxxb3p0zuGRIz4ecdwPuqMi', 21181234),
('tortas_cliente', 'Catálogo de Tortas', 'Cliente', 'catalogos/Catalogo_Tortas_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1c3GwXgElFPYG3tsGjZm5sfMlElTV-Ic2', 21181234),
('salgados_cliente', 'Catálogo de Salgados', 'Cliente', 'catalogos/Catalogo_Salgados_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1mqMDcBAhGpSD-XvY76RAaJN-nHZ070bR', 1468006),
('cestas_cliente', 'Catálogo de Cestas', 'Cliente', 'catalogos/Catalogo_Cestas_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1PmGsSMAGSQyu9w90lhp67wk5PUuUw-NF', 44564480),
('linha_presente_cliente', 'Catálogo Linha Presente', 'Cliente', 'catalogos/Catalogo_LinhaPresente_Cliente.pdf', 'https://drive.google.com/uc?export=download&id=1MSI_3jArUz9mRIR240n50aJs2yQ6hSkg', 2306867),
('doces_revenda', 'Catálogo de Doces (Revenda)', 'Revenda', 'catalogos/Catalogo_Doces_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=10u-IaX3vblkM1r-pQpQzAKYy5LuHW2m6', 46766489),
('bolos_revenda', 'Catálogo de Bolos (Revenda)', 'Revenda', 'catalogos/Catalogo_Bolos_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=1yFWVnlfa9213Q09Vx2RnaQhl8FIzyKWu', 21495808),
('tortas_revenda', 'Catálogo de Tortas (Revenda)', 'Revenda', 'catalogos/Catalogo_Tortas_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=1bL5J9bs1tFy7erDw1-J1FhbzjqSZZmwy', 21181234),
('salgados_revenda', 'Catálogo de Salgados (Revenda)', 'Revenda', 'catalogos/Catalogo_Salgados_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=1Y6ZyJfvrlCUtllcU5pxVVscl-VBJ1Dsx', 40475033),
('cestas_revenda', 'Catálogo de Cestas (Revenda)', 'Revenda', 'catalogos/Catalogo_Cestas_Revenda.pdf', 'https://drive.google.com/uc?export=download&id=1tsa2MTWT2wzoX6HTY3R48pnneR_bOiEa', 44564480);

-- 4. PRODUTOS (858 ITENS)
`;

  // Carregar produtos de backend/src/produtos_data.js
  const produtosPath = path.resolve(__dirname, '../src/produtos_data.js');
  const fileContent = fs.readFileSync(produtosPath, 'utf8');

  // Encontrar o array CATALOGO_COMPLETO_DADOS
  const startIdx = fileContent.indexOf('const CATALOGO_COMPLETO_DADOS =');
  if (startIdx === -1) {
    throw new Error('Não encontrou CATALOGO_COMPLETO_DADOS em produtos_data.js');
  }

  // Extrair o array JSON
  const arrayStart = fileContent.indexOf('[', startIdx);
  const arrayEnd = fileContent.lastIndexOf('];');
  const arrayCode = fileContent.slice(arrayStart, arrayEnd + 1);
  const produtos = JSON.parse(arrayCode);

  console.log(`Carregados ${produtos.length} produtos.`);

  sql += `DELETE FROM produtos;\n`;

  // Agrupar inserts em blocos de 50 para performance no SQLite
  const chunkSize = 50;
  for (let i = 0; i < produtos.length; i += chunkSize) {
    const chunk = produtos.slice(i, i + chunkSize);
    sql += `INSERT INTO produtos (nome, tamanho, massa, recheio, cobertura, preco, preco_numerico, unidade, classe, catalogo, canal, sob_consulta, ativo) VALUES\n`;
    
    const valuesList = chunk.map(p => {
      const precoStr = p['Preço'] || '';
      const precoNum = parsePreco(precoStr);
      const sobConsulta = precoStr.toLowerCase().includes('consulte') || precoNum === 0.0 ? 1 : 0;
      
      return `(${escapeSql(p['Nome'])}, ${escapeSql(p['Tamanho'] || '')}, ${escapeSql(p['Massa'] || '')}, ${escapeSql(p['Recheio'] || '')}, ${escapeSql(p['Cobertura'] || '')}, ${escapeSql(precoStr)}, ${precoNum}, ${escapeSql(p['Unidade'] || '')}, ${escapeSql(p['Classe'] || '')}, ${escapeSql(p['Catálogo'] || '')}, ${escapeSql(p['Canal'] || 'Cliente')}, ${sobConsulta}, 1)`;
    });

    sql += valuesList.join(',\n') + ';\n\n';
  }

  // 5. Exemplo de pedidos e carrinhos iniciais para o Kanban e Monitor
  sql += `-- 5. DADOS DE DEMONSTRAÇÃO PARA O KANBAN E CARRINHOS
INSERT OR REPLACE INTO carrinhos (chave, conversation_id, telefone, cliente, endereco, itens_json, total_parcial, data_encomenda, retirada_ou_entrega, loja, status, ultima_atualizacao) VALUES
('cmu6q3om700012v6xmwt4jxzg', 'cmu6q3om700012v6xmwt4jxzg', '11988887777', 'Ana Beatriz Costa', 'Av. Paulista, 1000 - Apto 42', '[{"nome":"TORTA HOLANDESA","tamanho":"G","preco":"R$ 120,00","quantidade":1,"subtotal":120.00},{"nome":"BRIGADEIRO","tamanho":"P","preco":"R$ 1,70","quantidade":20,"subtotal":34.00}]', 154.00, '2026-09-20', 'Entrega', 'Loja Centro', 'aberto', datetime('now', 'localtime')),
('5511977776666', 'cmu89x011977776666', '11977776666', 'Carlos Eduardo Lima', 'Rua Augusta, 500', '[{"nome":"BOLO DE POTE BRIGADEIRO","tamanho":"","preco":"R$ 15,00","quantidade":4,"subtotal":60.00}]', 60.00, '2026-09-19', 'Retirada', 'Loja Jardins', 'abandonado', datetime('now', '-3 hours', 'localtime'));

INSERT OR REPLACE INTO pedidos (id_pedido, conversation_id, telefone, cliente, endereco, itens_lista, total_final, data_hora, status, data_encomenda, retirada_ou_entrega, loja, observacoes, criado_por) VALUES
('PED-20260918-1001', 'cmu6q3om700012v6xmwt4jxzg', '11988887777', 'Maria Silva', 'Rua das Flores, 123', '1x Torta Holandesa (G) - R$ 120,00\\n20x Brigadeiro (P) - R$ 34,00', 154.00, datetime('now', '-2 hours', 'localtime'), 'Aguardando Pagamento', '2026-09-20', 'Retirada', 'Loja Centro', 'Cliente solicitou vela de aniversário.', 'Chatbot'),
('PED-20260918-1002', 'cmu7a24911999998888', '11999998888', 'João Pedro Alcantara', 'Rua Oscar Freire, 850', '2x Bolo Red Velvet (M) - R$ 190,00\\n50x Coxinha sem Lactose - R$ 90,00', 280.00, datetime('now', '-1 hours', 'localtime'), 'Em Produção', '2026-09-19', 'Entrega', 'Loja Jardins', 'Entregar até as 15h.', 'Chatbot'),
('PED-20260918-1003', 'cmu5b12811988881234', '11988881234', 'Fernanda Souza', 'Alameda Santos, 200', '1x Cesta Especial Café da Manhã - R$ 180,00', 180.00, datetime('now', '-45 minutes', 'localtime'), 'Pronto', '2026-09-18', 'Retirada', 'Loja Centro', 'Retirada no balcão.', 'Chatbot'),
('PED-20260918-1004', 'cmu4c99911977774321', '11977774321', 'Roberto Santos', 'Rua Bela Cintra, 110', '1x Torta Alemã (M) - R$ 95,00', 95.00, datetime('now', '-30 minutes', 'localtime'), 'Saiu para Entrega', '2026-09-18', 'Entrega', 'Loja Jardins', 'Deixar na portaria.', 'usr_operador_01'),
('PED-20260918-1005', 'cmu3d88811966667890', '11966667890', 'Patrícia Mendes', 'Av. Rebouças, 1500', '100x Doces Finos Sortidos - R$ 220,00', 220.00, datetime('now', '-4 hours', 'localtime'), 'Entregue', '2026-09-18', 'Entrega', 'Loja Centro', 'Entregue com sucesso.', 'Chatbot');
`;

  const outputPath = path.resolve(__dirname, '../migrations/0002_seed.sql');
  fs.writeFileSync(outputPath, sql, 'utf8');
  console.log(`Seed gerado com sucesso em: ${outputPath}`);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
