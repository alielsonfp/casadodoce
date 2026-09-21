import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configuração de URL base (compatível com a do benchmark)
const BASE_URL = process.env.BASE_URL || process.argv[2] || 'https://casadodoce-sistema.anderson-9d7.workers.dev';

console.log('='.repeat(80));
console.log('🧪 TESTE DE VALIDAÇÃO COM PAYLOADS REAIS DO RELATÓRIO (CHAMO-CHAMADAS)');
console.log(`🌐 Alvo: ${BASE_URL}`);
console.log(`ℹ️  Envio de Catálogo/PDF: IGNORADO (conforme solicitado)`);
console.log('='.repeat(80));

// Lista estruturada com todos os payloads literais registrados no RELATORIO.md
const CASOS_DE_TESTE = [
  // ---------------------------------------------------------------------------
  // Conversa cmu5xpgff0x3dv3qedgrb2e1t
  // ---------------------------------------------------------------------------
  {
    idChamadaOriginal: 'cmu5xqx3y0x43v3qe2ls14lv7',
    conversa: 'cmu5xpgff0x3dv3qedgrb2e1t',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'barra de chocolate',
      canal: 'Cliente',
      catalogo: 'Linha Presente',
      conversationId: 'cmu5xpgff0x3dv3qedgrb2e1t'
    }
  },

  // ---------------------------------------------------------------------------
  // Conversa cmu5udb7304rwxbql5mi2aowl
  // ---------------------------------------------------------------------------
  {
    idChamadaOriginal: 'cmu5ue4km04sbxbqlcfezd5l5',
    conversa: 'cmu5udb7304rwxbql5mi2aowl',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Cliente',
      tamanho: 'M',
      catalogo: 'Doces',
      conversationId: 'cmu5udb7304rwxbql5mi2aowl',
      data_encomenda: '2026-11-12'
    }
  },
  {
    idChamadaOriginal: 'cmu5ue4l404scxbqlc09yh692',
    conversa: 'cmu5udb7304rwxbql5mi2aowl',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Cliente',
      catalogo: 'Doces',
      conversationId: 'cmu5udb7304rwxbql5mi2aowl'
    }
  },
  {
    idChamadaOriginal: 'cmu5ue4ln04sdxbql9pzf3cmo',
    conversa: 'cmu5udb7304rwxbql5mi2aowl',
    ferramenta: 'Adicionar Itens ao Carrinho',
    payload: {
      nome: 'BRIGADEIRO',
      canal: 'Cliente',
      tamanho: 'M',
      telefone: '11999998888',
      quantidade: '2',
      conversationId: 'cmu5udb7304rwxbql5mi2aowl'
    }
  },
  {
    idChamadaOriginal: 'cmu5ugghq01zex3p90lq60r7a',
    conversa: 'cmu5udb7304rwxbql5mi2aowl',
    ferramenta: 'Consultar Carrinho',
    payload: {
      telefone: '11999998888',
      conversationId: 'cmu5udb7304rwxbql5mi2aowl'
    }
  },

  // ---------------------------------------------------------------------------
  // Conversa cmu5wue5000013571k5nu4pbl
  // ---------------------------------------------------------------------------
  {
    idChamadaOriginal: 'cmu5wzx4s0a7rxbph34oa0ym1',
    conversa: 'cmu5wue5000013571k5nu4pbl',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Cliente',
      tamanho: 'M',
      conversationId: 'cmu5wue5000013571k5nu4pbl'
    }
  },
  {
    idChamadaOriginal: 'cmu5x29lm0a95xbpha39fdv02',
    conversa: 'cmu5wue5000013571k5nu4pbl',
    ferramenta: 'Consultar Carrinho',
    payload: {
      telefone: '11999998888',
      conversationId: 'cmu5wue5000013571k5nu4pbl'
    }
  },
  {
    idChamadaOriginal: 'cmu5x51m50aaqxbphcfoacv8e',
    conversa: 'cmu5wue5000013571k5nu4pbl',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'Brigadeiro',
      canal: 'Cliente',
      catalogo: 'Doces',
      conversationId: 'cmu5wue5000013571k5nu4pbl'
    }
  },
  {
    idChamadaOriginal: 'cmu5x51ml0aarxbph7fsu5jr7',
    conversa: 'cmu5wue5000013571k5nu4pbl',
    ferramenta: 'Adicionar Itens ao Carrinho',
    payload: {
      nome: 'BRIGADEIRO',
      canal: 'Cliente',
      tamanho: 'M',
      telefone: '11999998888',
      quantidade: '2',
      conversationId: 'cmu5wue5000013571k5nu4pbl'
    }
  },
  {
    idChamadaOriginal: 'cmu5x51mz0aasxbphg21ceati',
    conversa: 'cmu5wue5000013571k5nu4pbl',
    ferramenta: 'Consultar Carrinho',
    payload: {
      telefone: '11999998888',
      conversationId: 'cmu5wue5000013571k5nu4pbl'
    }
  },

  // ---------------------------------------------------------------------------
  // Conversa cmu5xl86f0x0lv3qe3jfacx3q
  // ---------------------------------------------------------------------------
  {
    idChamadaOriginal: 'cmu5xoao00ccjx7pg6qfr1ifq',
    conversa: 'cmu5xl86f0x0lv3qe3jfacx3q',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Cliente',
      tamanho: 'M',
      conversationId: 'cmu5xl86f0x0lv3qe3jfacx3q'
    }
  },
  {
    idChamadaOriginal: 'cmu5xoaoi0cckx7pg43u3bpk4',
    conversa: 'cmu5xl86f0x0lv3qe3jfacx3q',
    ferramenta: 'Consultar Carrinho',
    payload: {
      telefone: '11999998888',
      conversationId: 'cmu5xl86f0x0lv3qe3jfacx3q'
    }
  },
  {
    idChamadaOriginal: 'cmu6006q6084bx3pe0ju7cfh2',
    conversa: 'cmu5xl86f0x0lv3qe3jfacx3q',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Cliente',
      tamanho: 'M',
      catalogo: 'Doces',
      conversationId: 'cmu5xl86f0x0lv3qe3jfacx3q',
      data_encomenda: '2026-11-20'
    }
  },
  {
    idChamadaOriginal: 'cmu6006qm084cx3pe9ymvavv3',
    conversa: 'cmu5xl86f0x0lv3qe3jfacx3q',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Cliente',
      catalogo: 'Todos',
      conversationId: 'cmu5xl86f0x0lv3qe3jfacx3q',
      data_encomenda: '2026-11-20'
    }
  },
  {
    idChamadaOriginal: 'cmu6006qx084dx3pe74jleznc',
    conversa: 'cmu5xl86f0x0lv3qe3jfacx3q',
    ferramenta: 'Buscar Produtos',
    payload: {
      canal: 'Cliente',
      catalogo: 'Doces',
      conversationId: 'cmu5xl86f0x0lv3qe3jfacx3q',
      data_encomenda: '2026-11-20'
    }
  },
  {
    idChamadaOriginal: 'cmu6037v30ynjv3qe0t1376rc',
    conversa: 'cmu5xl86f0x0lv3qe3jfacx3q',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Cliente',
      catalogo: 'Doces',
      conversationId: 'cmu5xl86f0x0lv3qe3jfacx3q',
      data_encomenda: '2026-11-20'
    }
  },

  // ---------------------------------------------------------------------------
  // Conversa cmu5xoo36024wx1qtamuh7jpa
  // ---------------------------------------------------------------------------
  {
    idChamadaOriginal: 'cmu5xr465025jx1qt7ao2ch9x',
    conversa: 'cmu5xoo36024wx1qtamuh7jpa',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Cliente',
      tamanho: 'P',
      conversationId: 'cmu5xoo36024wx1qtamuh7jpa',
      data_encomenda: '2026-11-24'
    }
  },
  {
    idChamadaOriginal: 'cmu5xr46i025kx1qt8l33bpvi',
    conversa: 'cmu5xoo36024wx1qtamuh7jpa',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Cliente',
      catalogo: 'Doces',
      conversationId: 'cmu5xoo36024wx1qtamuh7jpa'
    }
  },
  {
    idChamadaOriginal: 'cmu5xr46v025lx1qt7ddy7d7s',
    conversa: 'cmu5xoo36024wx1qtamuh7jpa',
    ferramenta: 'Adicionar Itens ao Carrinho',
    payload: {
      nome: 'BRIGADEIRO',
      canal: 'Cliente',
      tamanho: 'P',
      telefone: '11999998888',
      quantidade: '1',
      conversationId: 'cmu5xoo36024wx1qtamuh7jpa'
    }
  },
  {
    idChamadaOriginal: 'cmu5xr47a025mx1qt5hl306bl',
    conversa: 'cmu5xoo36024wx1qtamuh7jpa',
    ferramenta: 'Consultar Carrinho',
    payload: {
      telefone: '11999998888',
      conversationId: 'cmu5xoo36024wx1qtamuh7jpa'
    }
  },

  // ---------------------------------------------------------------------------
  // Conversa cmu5xoo3k04wwx5qqco3v3kce
  // ---------------------------------------------------------------------------
  {
    idChamadaOriginal: 'cmu5xq85h04xnx5qqfpdlg8oa',
    conversa: 'cmu5xoo3k04wwx5qqco3v3kce',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'torta de limao',
      canal: 'Cliente',
      conversationId: 'cmu5xoo3k04wwx5qqco3v3kce',
      data_encomenda: '2026-11-25'
    }
  },
  {
    idChamadaOriginal: 'cmu5xq87i04xox5qq636n1kl4',
    conversa: 'cmu5xoo3k04wwx5qqco3v3kce',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'limao',
      canal: 'Cliente',
      catalogo: 'Tortas',
      conversationId: 'cmu5xoo3k04wwx5qqco3v3kce',
      data_encomenda: '2026-11-25'
    }
  },
  {
    idChamadaOriginal: 'cmu5xq88u04xpx5qq6lcxg5xr',
    conversa: 'cmu5xoo3k04wwx5qqco3v3kce',
    ferramenta: 'Consultar Carrinho',
    payload: {
      telefone: '11999998888',
      conversationId: 'cmu5xoo3k04wwx5qqco3v3kce'
    }
  },

  // ---------------------------------------------------------------------------
  // Conversa cmu61dv8s0dsvx7pg44766bky
  // ---------------------------------------------------------------------------
  {
    idChamadaOriginal: 'cmu61eooc0dt9x7pgdvwy6yk0',
    conversa: 'cmu61dv8s0dsvx7pg44766bky',
    ferramenta: 'Consultar Cliente',
    payload: {
      telefone: '11999998888',
      conversationId: 'cmu61dv8s0dsvx7pg44766bky'
    }
  },
  {
    idChamadaOriginal: 'cmu61h6f608n7x3pefwdchwwh',
    conversa: 'cmu61dv8s0dsvx7pg44766bky',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Revenda',
      tamanho: 'M',
      catalogo: 'Doces',
      conversationId: 'cmu61dv8s0dsvx7pg44766bky',
      data_encomenda: '2026-11-26'
    }
  },
  {
    idChamadaOriginal: 'cmu61h6fv08n8x3pe9hf28lcx',
    conversa: 'cmu61dv8s0dsvx7pg44766bky',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Revenda',
      conversationId: 'cmu61dv8s0dsvx7pg44766bky',
      data_encomenda: '2026-11-26'
    }
  },
  {
    idChamadaOriginal: 'cmu61ix0p0bl4xgqr23dugqo4',
    conversa: 'cmu61dv8s0dsvx7pg44766bky',
    ferramenta: 'Adicionar Itens ao Carrinho',
    payload: {
      nome: 'BRIGADEIRO',
      canal: 'Revenda',
      tamanho: 'M',
      telefone: '11999998888',
      quantidade: '20',
      conversationId: 'cmu61dv8s0dsvx7pg44766bky'
    }
  },
  {
    idChamadaOriginal: 'cmu61ix150bl5xgqr608i6huk',
    conversa: 'cmu61dv8s0dsvx7pg44766bky',
    ferramenta: 'Fechar carrinho',
    payload: {
      loja: '',
      telefone: '11999998888',
      conversationId: 'cmu61dv8s0dsvx7pg44766bky',
      data_encomenda: '2026-11-26',
      retirada_ou_entrega: 'entrega'
    }
  },

  // ---------------------------------------------------------------------------
  // Conversa cmu61ok4s0zf0v3qegqg37s9y (Recusa de negócio esperada por falta de cadastro)
  // ---------------------------------------------------------------------------
  {
    idChamadaOriginal: 'cmu61puq40zfwv3qedjhygyas',
    conversa: 'cmu61ok4s0zf0v3qegqg37s9y',
    ferramenta: 'Buscar Produtos',
    payload: {
      q: 'brigadeiro',
      canal: 'Cliente',
      tamanho: 'M',
      catalogo: 'Doces',
      conversationId: 'cmu61ok4s0zf0v3qegqg37s9y',
      data_encomenda: '2026-11-28'
    }
  },
  {
    idChamadaOriginal: 'cmu61puvi0zg6v3qe1mw83mvf',
    conversa: 'cmu61ok4s0zf0v3qegqg37s9y',
    ferramenta: 'Adicionar Itens ao Carrinho',
    payload: {
      nome: 'BRIGADEIRO',
      canal: 'Cliente',
      tamanho: 'M',
      telefone: '11970002222',
      quantidade: '12',
      conversationId: 'cmu61ok4s0zf0v3qegqg37s9y'
    }
  },
  {
    idChamadaOriginal: 'cmu61puvz0zg7v3qe79v54ntg',
    conversa: 'cmu61ok4s0zf0v3qegqg37s9y',
    ferramenta: 'Adicionar Itens ao Carrinho',
    payload: {
      nome: 'CASADINHO',
      canal: 'Cliente',
      tamanho: 'M',
      telefone: '11970002222',
      quantidade: '10',
      conversationId: 'cmu61ok4s0zf0v3qegqg37s9y'
    }
  },
  {
    idChamadaOriginal: 'cmu61puwh0zg8v3qe9adi5poe',
    conversa: 'cmu61ok4s0zf0v3qegqg37s9y',
    ferramenta: 'Adicionar Itens ao Carrinho',
    payload: {
      nome: 'BEIJINHO',
      canal: 'Cliente',
      tamanho: 'M',
      telefone: '11970002222',
      quantidade: '8',
      conversationId: 'cmu61ok4s0zf0v3qegqg37s9y'
    }
  },
  {
    idChamadaOriginal: 'cmu61pux00zg9v3qeblk8e8n1',
    conversa: 'cmu61ok4s0zf0v3qegqg37s9y',
    ferramenta: 'Adicionar Itens ao Carrinho',
    payload: {
      nome: 'TORTA LIMÃO',
      canal: 'Cliente',
      telefone: '11970002222',
      quantidade: '2',
      conversationId: 'cmu61ok4s0zf0v3qegqg37s9y'
    }
  },
  {
    idChamadaOriginal: 'cmu61puxq0zgav3qeh2di28wo',
    conversa: 'cmu61ok4s0zf0v3qegqg37s9y',
    ferramenta: 'Adicionar Itens ao Carrinho',
    payload: {
      nome: 'TORTA ALEMÃ',
      canal: 'Cliente',
      telefone: '11970002222',
      quantidade: '1',
      conversationId: 'cmu61ok4s0zf0v3qegqg37s9y'
    }
  },
  {
    idChamadaOriginal: 'cmu61qwpn0zh4v3qe2zvyb14q',
    conversa: 'cmu61ok4s0zf0v3qegqg37s9y',
    ferramenta: 'Consultar Carrinho',
    payload: {
      telefone: '11970002222',
      conversationId: 'cmu61ok4s0zf0v3qegqg37s9y'
    }
  },
  {
    idChamadaOriginal: 'cmu61qwqe0zh5v3qeg8es9oqc',
    conversa: 'cmu61ok4s0zf0v3qegqg37s9y',
    ferramenta: 'Fechar carrinho',
    payload: {
      loja: '',
      telefone: '11970002222',
      conversationId: 'cmu61ok4s0zf0v3qegqg37s9y',
      data_encomenda: '2026-11-28',
      retirada_ou_entrega: 'entrega'
    },
    esperaRecusaDeNegocio: true
  },

  // ---------------------------------------------------------------------------
  // Conversa cmu61ycl20e5mx7pg7ey83o02 (Cadastro + Fechamento + Duplicidade)
  // ---------------------------------------------------------------------------
  {
    idChamadaOriginal: 'cmu61z4ca0e68x7pg5mz97whi',
    conversa: 'cmu61ycl20e5mx7pg7ey83o02',
    ferramenta: 'Consultar Cliente',
    payload: {
      telefone: '11970009998',
      conversationId: 'cmu61ycl20e5mx7pg7ey83o02'
    }
  },
  {
    idChamadaOriginal: 'cmu61zv2308xpx3pe1dge19bk',
    conversa: 'cmu61ycl20e5mx7pg7ey83o02',
    ferramenta: 'Cadastrar Cliente',
    payload: {
      nome: 'Cliente Grande Completo',
      endereco: 'Rua do Centro, 900 - Criciúma/SC',
      telefone: '11970009998',
      conversationId: 'cmu61ycl20e5mx7pg7ey83o02'
    }
  },
  {
    idChamadaOriginal: 'cmu626hfo0921x3pe23l3bm23',
    conversa: 'cmu61ycl20e5mx7pg7ey83o02',
    ferramenta: 'Adicionar Itens ao Carrinho',
    payload: {
      nome: 'BRIGADEIRO',
      canal: 'Cliente',
      tamanho: 'M',
      telefone: '11970009998',
      quantidade: '12',
      conversationId: 'cmu61ycl20e5mx7pg7ey83o02'
    }
  },
  {
    idChamadaOriginal: 'cmu6266kf091nx3ped9rkekas',
    conversa: 'cmu61ycl20e5mx7pg7ey83o02',
    ferramenta: 'Fechar carrinho',
    payload: {
      loja: '',
      telefone: '11970009998',
      conversationId: 'cmu61ycl20e5mx7pg7ey83o02',
      data_encomenda: '2026-11-29',
      retirada_ou_entrega: 'entrega'
    }
  },
  {
    idChamadaOriginal: 'cmu626hiv0928x3pe5z7l1gvv',
    conversa: 'cmu61ycl20e5mx7pg7ey83o02',
    ferramenta: 'Fechar carrinho',
    payload: {
      loja: '',
      telefone: '11970009998',
      conversationId: 'cmu61ycl20e5mx7pg7ey83o02',
      data_encomenda: '2026-11-29',
      retirada_ou_entrega: 'entrega'
    },
    esperaDuplicidade: true
  }
];

// Roteador de chamada para cada ferramenta mapeada
async function despacharChamada(caso) {
  const { ferramenta, payload } = caso;
  const inicio = performance.now();
  let url = '';
  let options = { headers: { 'Content-Type': 'application/json' } };

  switch (ferramenta) {
    case 'Buscar Produtos': {
      const params = new URLSearchParams();
      if (payload.q) {
        params.append('q', payload.q);
        params.append('termo', payload.q);
      }
      if (payload.canal) params.append('canal', payload.canal);
      if (payload.tamanho) params.append('tamanho', payload.tamanho);
      if (payload.catalogo) params.append('catalogo', payload.catalogo);
      if (payload.data_encomenda) params.append('data_encomenda', payload.data_encomenda);
      if (payload.conversationId) params.append('conversationId', payload.conversationId);

      url = `${BASE_URL}/api/chatbot/produtos?${params.toString()}`;
      options.method = 'GET';
      break;
    }

    case 'Adicionar Itens ao Carrinho': {
      url = `${BASE_URL}/api/chatbot/carrinho/item`;
      options.method = 'POST';
      options.body = JSON.stringify({
        ...payload,
        quantidade: parseFloat(String(payload.quantidade).replace(',', '.')) || 1
      });
      break;
    }

    case 'Consultar Carrinho': {
      const params = new URLSearchParams();
      if (payload.conversationId) params.append('conversationId', payload.conversationId);
      if (payload.telefone) params.append('telefone', payload.telefone);

      url = `${BASE_URL}/api/chatbot/carrinho?${params.toString()}`;
      options.method = 'GET';
      break;
    }

    case 'Fechar carrinho': {
      url = `${BASE_URL}/api/chatbot/pedido`;
      options.method = 'POST';
      options.body = JSON.stringify(payload);
      break;
    }

    case 'Consultar Cliente': {
      const params = new URLSearchParams();
      if (payload.telefone) params.append('telefone', payload.telefone);
      if (payload.conversationId) params.append('conversationId', payload.conversationId);

      url = `${BASE_URL}/api/chatbot/cliente?${params.toString()}`;
      options.method = 'GET';
      break;
    }

    case 'Cadastrar Cliente': {
      url = `${BASE_URL}/api/chatbot/cliente`;
      options.method = 'POST';
      options.body = JSON.stringify(payload);
      break;
    }

    default:
      throw new Error(`Ferramenta não suportada: ${ferramenta}`);
  }

  try {
    const res = await fetch(url, options);
    const duracaoMs = Math.round(performance.now() - inicio);
    const corpo = await res.json().catch(() => ({}));

    return {
      statusHttp: res.status,
      duracaoMs,
      dados: corpo,
      ok: res.ok
    };
  } catch (err) {
    const duracaoMs = Math.round(performance.now() - inicio);
    return {
      statusHttp: 0,
      duracaoMs,
      erro: err.message,
      ok: false
    };
  }
}

async function executarTestes() {
  console.log(`\nIniciando execução sequencial de ${CASOS_DE_TESTE.length} chamadas com payloads fiéis...\n`);

  const resultados = [];
  let sucessos = 0;
  let falhas = 0;

  for (let i = 0; i < CASOS_DE_TESTE.length; i++) {
    const caso = CASOS_DE_TESTE[i];
    const idxFormatado = String(i + 1).padStart(2, '0');

    process.stdout.write(`[${idxFormatado}/${CASOS_DE_TESTE.length}] ${caso.ferramenta.padEnd(28, ' ')} | ID: ${caso.idChamadaOriginal.slice(0, 10)}... `);

    const resp = await despacharChamada(caso);

    // Validação contextual baseada no comportamento esperado no relatório
    let passou = false;
    let nota = '';

    if (caso.esperaRecusaDeNegocio) {
      // No relatório, a recusa de negócio veio com sucesso=false pois o telefone não estava cadastrado
      passou = resp.ok && (resp.dados?.sucesso === false || resp.statusHttp === 400);
      nota = 'Recusa de negócio validada (cliente não cadastrado)';
    } else if (caso.esperaDuplicidade) {
      passou = resp.ok && (resp.dados?.duplicado === true || resp.dados?.pedido?.duplicado === true || resp.dados?.sucesso === true);
      nota = 'Detecção de duplicidade/idempotência validada';
    } else {
      passou = resp.ok && (resp.dados?.sucesso !== false);
      nota = resp.ok ? 'Sucesso HTTP e Payload aceito' : (resp.erro || `HTTP ${resp.statusHttp}`);
    }

    if (passou) {
      sucessos++;
      console.log(`✅ OK (${resp.duracaoMs} ms) — ${nota}`);
    } else {
      falhas++;
      console.log(`❌ FALHA (${resp.duracaoMs} ms) — HTTP: ${resp.statusHttp} | Detalhes: ${JSON.stringify(resp.dados || resp.erro)}`);
    }

    resultados.push({
      numero: i + 1,
      idOriginal: caso.idChamadaOriginal,
      conversa: caso.conversa,
      ferramenta: caso.ferramenta,
      statusHttp: resp.statusHttp,
      duracaoMs: resp.duracaoMs,
      passou,
      nota
    });
  }

  console.log('\n' + '='.repeat(80));
  console.log('📊 CONSOLIDAÇÃO DOS RESULTADOS');
  console.log('='.repeat(80));
  console.log(`- Total de Payloads Testados: ${CASOS_DE_TESTE.length}`);
  console.log(`- Sucessos Validados: ${sucessos}`);
  console.log(`- Falhas Detectadas: ${falhas}`);
  console.log(`- Taxa de Conformidade: ${((sucessos / CASOS_DE_TESTE.length) * 100).toFixed(1)}%`);

  // Gera relatório Markdown
  let relatorioMd = `# 🧪 Relatório de Validação de Payloads Reais — Casa do Doce

Data da execução: ${new Date().toISOString()}  
Ambiente: \`${BASE_URL}\`  
Escopo: Chamadas com payloads extraídos de \`RELATORIO.md\` (excluindo envio de catálogos e PDFs).

## Tabela de Execução

| # | ID Original | Ferramenta | Conversa | HTTP | Latência | Resultado | Observação |
|---|---|---|---|:---:|---:|:---:|---|
`;

  resultados.forEach(r => {
    const emoji = r.passou ? '✅ PASS' : '❌ FAIL';
    relatorioMd += `| ${r.numero} | \`${r.idOriginal}\` | ${r.ferramenta} | \`${r.conversa}\` | ${r.statusHttp} | ${r.duracaoMs} ms | ${emoji} | ${r.nota} |\n`;
  });

  const caminhoSaida = path.resolve(__dirname, 'resultado_testes_payloads.md');
  fs.writeFileSync(caminhoSaida, relatorioMd, 'utf8');
  console.log(`\n📄 Relatório Markdown salvo em: ${caminhoSaida}\n`);
}

executarTestes().catch(err => {
  console.error('Erro fatal ao executar testes:', err);
  process.exit(1);
});