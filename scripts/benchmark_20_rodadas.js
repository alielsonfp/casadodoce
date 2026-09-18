import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configurações do Teste
const BASE_URL = process.env.BASE_URL || process.argv[2] || 'https://casadodoce-sistema.anderson-9d7.workers.dev';
const RODADAS = parseInt(process.env.RODADAS || '20', 10);

console.log('='.repeat(70));
console.log(`🍰 BATERIA DE BENCHMARK 20 RODADAS — CASA DO DOCE`);
console.log(`🌐 Alvo: ${BASE_URL}`);
console.log(`🔄 Total de Ciclos Completos: ${RODADAS} rodadas`);
console.log('='.repeat(70));

// Coleta de métricas por tipo de requisição
const metricas = {};

function registrarMetrica(nome, duracaoMs, statusHttp, sucesso) {
  if (!metricas[nome]) {
    metricas[nome] = {
      nome,
      duracoes: [],
      sucessos: 0,
      falhas: 0,
      statusCodes: {}
    };
  }

  metricas[nome].duracoes.push(duracaoMs);
  if (sucesso) {
    metricas[nome].sucessos++;
  } else {
    metricas[nome].falhas++;
  }

  metricas[nome].statusCodes[statusHttp] = (metricas[nome].statusCodes[statusHttp] || 0) + 1;
}

// Utilitário de requisição cronometrada
async function chamarApi(nome, url, options = {}, statusEsperado = 200) {
  const inicio = performance.now();
  let statusHttp = 0;
  let sucesso = false;
  let dados = null;

  try {
    const res = await fetch(url, options);
    statusHttp = res.status;
    const duracao = performance.now() - inicio;

    sucesso = statusHttp === statusEsperado;
    dados = await res.json().catch(() => ({}));
    registrarMetrica(nome, duracao, statusHttp, sucesso);
    return { sucesso, duracao, statusHttp, dados };
  } catch (err) {
    const duracao = performance.now() - inicio;
    registrarMetrica(nome, duracao, 0, false);
    return { sucesso: false, duracao, statusHttp: 0, erro: err.message };
  }
}

// Utilitários de Estatística
function calcularEstatisticas(duracoes) {
  if (!duracoes || duracoes.length === 0) {
    return { min: 0, max: 0, media: 0, mediana: 0, p95: 0 };
  }

  const ordenadas = [...duracoes].sort((a, b) => a - b);
  const min = ordenadas[0];
  const max = ordenadas[ordenadas.length - 1];
  const soma = ordenadas.reduce((acc, val) => acc + val, 0);
  const media = soma / ordenadas.length;

  const meio = Math.floor(ordenadas.length / 2);
  const mediana = ordenadas.length % 2 !== 0 ? ordenadas[meio] : (ordenadas[meio - 1] + ordenadas[meio]) / 2;

  const idxP95 = Math.floor(ordenadas.length * 0.95);
  const p95 = ordenadas[Math.min(idxP95, ordenadas.length - 1)];

  return {
    min: Math.round(min),
    max: Math.round(max),
    media: Math.round(media * 10) / 10,
    mediana: Math.round(mediana),
    p95: Math.round(p95)
  };
}

async function executarFluxoCompleto(rodada) {
  const inicioCiclo = performance.now();
  const convId = `test_conv_${Date.now()}_r${rodada}`;

  // 1. Healthcheck
  await chamarApi('1. GET /health (Healthcheck)', `${BASE_URL}/health`);

  // 2. Login Admin
  const loginAdmin = await chamarApi(
    '2. POST /api/auth/login (Admin)',
    `${BASE_URL}/api/auth/login`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@casadodoce.com.br', senha: 'SenhaForteSegura123!' })
    }
  );
  const tokenAdmin = loginAdmin.dados?.token || '';

  // 3. Login Cozinha (para teste RBAC)
  const loginCozinha = await chamarApi(
    '3. POST /api/auth/login (Cozinha)',
    `${BASE_URL}/api/auth/login`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'cozinha@casadodoce.com.br', senha: 'Cozinha123!' })
    }
  );
  const tokenCozinha = loginCozinha.dados?.token || '';

  const authHeadersAdmin = { 'Authorization': `Bearer ${tokenAdmin}`, 'Content-Type': 'application/json' };
  const authHeadersCozinha = { 'Authorization': `Bearer ${tokenCozinha}`, 'Content-Type': 'application/json' };

  // 4. Auth Me
  await chamarApi('4. GET /api/auth/me', `${BASE_URL}/api/auth/me`, { headers: authHeadersAdmin });

  // 5. Dashboard Stats
  await chamarApi('5. GET /api/admin/dashboard/stats', `${BASE_URL}/api/admin/dashboard/stats`, { headers: authHeadersAdmin });

  // 6. Listar Clientes
  await chamarApi('6. GET /api/admin/clientes', `${BASE_URL}/api/admin/clientes`, { headers: authHeadersAdmin });

  // 7. Listar Pedidos
  await chamarApi('7. GET /api/admin/pedidos', `${BASE_URL}/api/admin/pedidos`, { headers: authHeadersAdmin });

  // 8. Buscar Produtos (Catálogo 858 itens)
  await chamarApi('8. GET /api/admin/produtos (Busca termo)', `${BASE_URL}/api/admin/produtos?termo=torta&canal=Cliente`, { headers: authHeadersAdmin });

  // 9. Chatbot - Cadastrar/Consultar Cliente
  await chamarApi(
    '9. POST /api/chatbot/cliente (Cadastrar/Consultar)',
    `${BASE_URL}/api/chatbot/cliente`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome: `Cliente Benchmark ${rodada}`,
        telefone: `4899111${String(rodada).padStart(4, '0')}`,
        endereco: `Rua do Centro, ${rodada} - Criciúma/SC`,
        conversationId: convId
      })
    }
  );

  // 10. Chatbot - Buscar Produtos
  await chamarApi('10. GET /api/chatbot/produtos (Bot Busca)', `${BASE_URL}/api/chatbot/produtos?termo=brigadeiro&canal=Cliente`);

  // 11. Chatbot - Adicionar Item no Carrinho
  await chamarApi(
    '11. POST /api/chatbot/carrinho/item',
    `${BASE_URL}/api/chatbot/carrinho/item`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: convId,
        nome: 'TORTA HOLANDESA',
        tamanho: 'G',
        preco: 'R$ 120,00',
        preco_numerico: 120.0,
        quantidade: 1,
        cliente: `Cliente Benchmark ${rodada}`,
        telefone: `4899111${String(rodada).padStart(4, '0')}`
      })
    }
  );

  // 12. Chatbot - Consultar Carrinho
  await chamarApi('12. GET /api/chatbot/carrinho', `${BASE_URL}/api/chatbot/carrinho?conversationId=${convId}`);

  // 13. Chatbot - Fechar Pedido
  const fecharPedidoRes = await chamarApi(
    '13. POST /api/chatbot/pedido',
    `${BASE_URL}/api/chatbot/pedido`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        conversationId: convId,
        cliente: `Cliente Benchmark ${rodada}`,
        telefone: `4899111${String(rodada).padStart(4, '0')}`,
        endereco: `Rua do Centro, ${rodada} - Criciúma/SC`,
        retirada_ou_entrega: 'Retirada',
        loja: 'Loja Centro'
      })
    }
  );

  // 14. Atualizar Status do Pedido no Kanban
  const idPedidoCriado = fecharPedidoRes.dados?.pedido?.id_pedido;
  if (idPedidoCriado) {
    await chamarApi(
      '14. PATCH /api/admin/pedidos/:id/status',
      `${BASE_URL}/api/admin/pedidos/${idPedidoCriado}/status`,
      {
        method: 'PATCH',
        headers: authHeadersAdmin,
        body: JSON.stringify({ status: 'Em Produção', notificar_cliente: false })
      }
    );
  }

  // 15. Atualizar Preço do Produto (Admin permitido)
  await chamarApi(
    '15. PATCH /api/admin/produtos/1 (Admin Preço)',
    `${BASE_URL}/api/admin/produtos/1`,
    {
      method: 'PATCH',
      headers: authHeadersAdmin,
      body: JSON.stringify({ preco: 'R$ 1,70', preco_numerico: 1.7 })
    }
  );

  // 16. Teste de RBAC - Cozinha Bloqueada de Editar Preço (Esperado: 403 Forbidden)
  await chamarApi(
    '16. PATCH /api/admin/produtos/1 (RBAC Cozinha)',
    `${BASE_URL}/api/admin/produtos/1`,
    {
      method: 'PATCH',
      headers: authHeadersCozinha,
      body: JSON.stringify({ preco: 'R$ 99,00' })
    },
    403
  );

  // 17. Configurações de Horários
  await chamarApi('17. GET /api/admin/configuracoes', `${BASE_URL}/api/admin/configuracoes`, { headers: authHeadersAdmin });

  // 18. Listar Catálogos
  await chamarApi('18. GET /api/admin/catalogos', `${BASE_URL}/api/admin/catalogos`, { headers: authHeadersAdmin });

  // 19. Entrega do Front-end SPA (HTML Raiz)
  const inicioHtml = performance.now();
  try {
    const resHtml = await fetch(`${BASE_URL}/`);
    const duracaoHtml = performance.now() - inicioHtml;
    registrarMetrica('19. GET / (Front-end SPA HTML)', duracaoHtml, resHtml.status, resHtml.status === 200);
  } catch {
    registrarMetrica('19. GET / (Front-end SPA HTML)', performance.now() - inicioHtml, 0, false);
  }

  const duracaoCiclo = Math.round(performance.now() - inicioCiclo);
  process.stdout.write(`   Rodada ${String(rodada).padStart(2, ' ')}/${RODADAS} concluída em ${duracaoCiclo} ms\n`);
}

async function main() {
  const inicioGeral = performance.now();

  console.log(`Iniciando execução de ${RODADAS} ciclos completos...\n`);

  for (let i = 1; i <= RODADAS; i++) {
    await executarFluxoCompleto(i);
  }

  const duracaoTotalGeral = Math.round((performance.now() - inicioGeral) / 1000);

  console.log('\n' + '='.repeat(70));
  console.log(`📊 GERANDO RELATÓRIO DE BENCHMARK DOS TESTES...`);
  console.log('='.repeat(70));

  const resultadosTabela = [];
  let totalRequisicoes = 0;
  let totalSucessos = 0;
  let totalFalhas = 0;

  for (const chave of Object.keys(metricas)) {
    const m = metricas[chave];
    const stats = calcularEstatisticas(m.duracoes);
    const taxaSucesso = ((m.sucessos / m.duracoes.length) * 100).toFixed(1);

    totalRequisicoes += m.duracoes.length;
    totalSucessos += m.sucessos;
    totalFalhas += m.falhas;

    resultadosTabela.push({
      endpoint: m.nome,
      qtd: m.duracoes.length,
      sucesso: `${taxaSucesso}%`,
      min: `${stats.min} ms`,
      media: `${stats.media} ms`,
      mediana: `${stats.mediana} ms`,
      p95: `${stats.p95} ms`,
      max: `${stats.max} ms`,
      _mediaNum: stats.media
    });
  }

  const tempoMedioGeral = Math.round(
    resultadosTabela.reduce((acc, r) => acc + r._mediaNum, 0) / resultadosTabela.length
  );

  console.table(resultadosTabela.map(({ _mediaNum, ...resto }) => resto));

  console.log(`\n📈 RESUMO CONSOLIDADO:`);
  console.log(`- Total de Requisições Executadas: ${totalRequisicoes}`);
  console.log(`- Taxa Geral de Sucesso: ${((totalSucessos / totalRequisicoes) * 100).toFixed(2)}% (${totalSucessos}/${totalRequisicoes})`);
  console.log(`- Tempo Médio Geral por Requisição: ${tempoMedioGeral} ms`);
  console.log(`- Duração Total dos Testes: ${duracaoTotalGeral} segundos`);
}

main().catch(err => {
  console.error('Erro fatal durante a bateria de testes:', err);
  process.exit(1);
});
