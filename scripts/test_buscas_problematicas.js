// Fetch nativo do Node 22

const BASE_URL = process.env.BASE_URL || 'https://casadodoce-sistema.anderson-9d7.workers.dev';

const CENARIOS_PROBLEMATICOS = [
  { termo: '4 leites', descricao: 'Número arábico no lugar de extenso (4 leites -> quatro leites)' },
  { termo: '2 amores', descricao: 'Número arábico no lugar de extenso (2 amores -> dois amores)' },
  { termo: 'martha rocha', descricao: 'Variação ortográfica com "th" vs "t"' },
  { termo: 'marta rocha', descricao: 'Variação ortográfica padrão' },
  { termo: 'torta alema', descricao: 'Sem acento til (alema -> alemã)' },
  { termo: 'torta de limao', descricao: 'Com preposição e sem acento (limao -> limão)' },
  { termo: 'brigadeiros', descricao: 'Plural digitado pelo cliente ("brigadeiros" -> "brigadeiro")' },
  { termo: 'coxinhas', descricao: 'Plural de salgados ("coxinhas" -> "coxinha")' },
  { termo: 'trufas de amarula', descricao: 'Inversão de termos ("trufas de amarula" vs "AMARULA (TRUFA)")' },
  { termo: 'morango suspiro', descricao: 'Palavras separadas fora de ordem exata' },
  { termo: 'leite ninho', descricao: 'Termo comercial popular ("leite ninho" vs "leitinho")' },
  { termo: 'red velvet', descricao: 'Termo estrangeiro' },
  { termo: 'banoffee', descricao: 'Grafia com "ff" e "ee"' },
  { termo: 'banofe', descricao: 'Erro de digitação comum ("banofe")' },
  { termo: 'pacoca', descricao: 'Sem cedilha e sem acento ("pacoca" -> "paçoca")' },
  { termo: 'siria', descricao: 'Sem acento agudo ("siria" -> "síria")' },
  { termo: 'maracuja', descricao: 'Sem acento no final ("maracuja" -> "maracujá")' },
  { termo: 'camarao', descricao: 'Sem til ("camarao" -> "camarão")' },
  { termo: 'ovomaltine', descricao: 'Palavra aglutinada ("ovomaltine" vs "OVO MALTINE")' },
  { termo: 'prestigio', descricao: 'Sem acento agudo ("prestigio" -> "prestígio")' },
  { termo: 'maca caramelizada', descricao: 'Sem cedilha e sem til ("maca" -> "maçã")' },
  { termo: 'frango com requeijao', descricao: 'Recheio composto de salgado assado' },
  { termo: 'palmito requeijao', descricao: 'Palavras-chave sem preposição' },
  { termo: 'barra de chocolate', descricao: 'Item com especificações de gramatura entre parênteses' },
  { termo: 'sem lactose', descricao: 'Busca por categoria funcional / restrição alimentar' }
];

async function testarCenarios() {
  console.log('='.repeat(80));
  console.log('🔍 TESTE DE BUSCA DE PRODUTOS "MAIS PROBLEMÁTICOS" (CASOS DE BORDA WHATSAPP)');
  console.log(`🌐 Alvo: ${BASE_URL}`);
  console.log(`📋 Total de Cenários: ${CENARIOS_PROBLEMATICOS.length}`);
  console.log('='.repeat(80));

  const resultados = [];
  let aprovados = 0;
  let reprovados = 0;

  for (let i = 0; i < CENARIOS_PROBLEMATICOS.length; i++) {
    const cenario = CENARIOS_PROBLEMATICOS[i];
    const inicio = performance.now();
    const url = `${BASE_URL}/api/chatbot/produtos?q=${encodeURIComponent(cenario.termo)}&canal=Cliente`;

    try {
      const res = await fetch(url);
      const duracao = Math.round(performance.now() - inicio);
      const data = await res.json();
      const total = data.total || 0;
      const produtos = data.produtos || [];
      const encontrou = total > 0;

      if (encontrou) {
        aprovados++;
      } else {
        reprovados++;
      }

      const statusEmoji = encontrou ? '✅' : '⚠️ ';
      const primeiroNome = produtos[0]?.nome ? `[${produtos[0].nome}]` : '(Nenhum item)';

      console.log(`${statusEmoji} #${String(i + 1).padStart(2, '0')}: "${cenario.termo.padEnd(20, ' ')}" -> ${String(total).padStart(2, ' ')} itens (${duracao} ms) ${primeiroNome}`);

      resultados.push({
        numero: i + 1,
        termo: cenario.termo,
        descricao: cenario.descricao,
        totalEncontrado: total,
        primeiroItem: produtos[0]?.nome || '-',
        latenciaMs: duracao,
        aprovado: encontrou
      });
    } catch (err) {
      reprovados++;
      console.log(`❌ #${String(i + 1).padStart(2, '0')}: "${cenario.termo}" -> ERRO: ${err.message}`);
      resultados.push({
        numero: i + 1,
        termo: cenario.termo,
        descricao: cenario.descricao,
        totalEncontrado: 0,
        primeiroItem: `ERRO: ${err.message}`,
        latenciaMs: 0,
        aprovado: false
      });
    }
  }

  console.log('\n' + '='.repeat(80));
  console.log(`📊 CONSOLIDAÇÃO DOS CENÁRIOS PROBLEMÁTICOS:`);
  console.log(`- Total Testados: ${CENARIOS_PROBLEMATICOS.length}`);
  console.log(`- Encontrados com Sucesso: ${aprovados}`);
  console.log(`- Não Localizados (0 resultados): ${reprovados}`);
  console.log(`- Taxa de Assertividade Atual: ${((aprovados / CENARIOS_PROBLEMATICOS.length) * 100).toFixed(1)}%`);
  console.log('='.repeat(80));

  return resultados;
}

testarCenarios().catch(err => {
  console.error('Falha nos testes:', err);
  process.exit(1);
});
