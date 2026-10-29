// Gera scripts/natal_2026.sql com os produtos do Catálogo de Natal 2026 (canal Cliente;
// o catálogo não tem preços de Revenda). Cestas e kits levam a composição em "recheio",
// como o catálogo de Cestas. Rodar: node scripts/gerar_natal_2026.mjs
import { writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const normalizar = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const moeda = (v) => `R$ ${v.toFixed(2).replace('.', ',')}`;

const CESTAS = 'CESTAS E KITS DE NATAL';
const RESTRICAO = 'CESTAS DE NATAL SEM LACTOSE, SEM TRIGO E DIET';

// [nome, preço, composição]
const cestas = [
  ['Feliz Natal', 194, '1 caixa incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 espumante Freixenet 200ml; 1 barra chocolate ao leite 100g; 1 caixa com 9 bombons sortidos Casa do Doce; 1 pacote de Bruschette 85g; 3 bombons recheados Casa do Doce com 20g cada; 1 adorno temático'],
  ['Caixa do Carinho', 131, '1 caixa incluindo embalagem, laço e tag; 1 mini panetone decorado Casa do Doce 110g; 1 barra chocolate ao leite 100g; 2 bombons recheados Casa do Doce com 20g cada; 1 caneca; 1 adorno temático'],
  ['Caixa Natal 2026', 106, '1 caixa incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 sachê de café gourmet; 2 barras de chocolate (ao leite ou branco) Casa do Doce 30g cada; 1 caneca com canudo; 1 adorno temático'],
  ['Caixa Noel', 95, '1 caixa incluindo embalagem, laço e tag; 1 mini panetone Casa do Doce 80g; 3 bombons recheados Casa do Doce com 20g cada; 1 papai Noel com repeteco 30g; 1 adorno temático'],
  ['Caixa Ralph', 221, '1 caixa incluindo embalagem, laço e tag; 1 chocotone decorado Casa do Doce 450g; 1 vinho 450ml; 1 papai Noel em chocolate ao leite 100g; 1 caixa com 9 bombons sortidos Casa do Doce; 1 adorno temático'],
  ['Caixa Encanto', 226, '1 caixa incluindo embalagem, laço e tag; 1 vinho Cosecha Joven Capel 750ml; 1 barra chocolate Casa do Doce ao leite 140g; 1 pacote de Bruschette 85g; 4 bombons recheados Casa do Doce com 20g cada; 1 antepasto de berinjela Casa Madeira; 1 palito salgado Casa do Doce 100g; 1 adorno temático'],
  ['Cesta Dia do Natal', 205, '1 cesta incluindo embalagem, laço e tag; 1 porção de uva; 1 porção de morango; 1 pacote de palito salgado Casa do Doce 100g; 1 mini panetone decorado 110g; 1 caneca; 1 sachê cappuccino 20g; 1 barra chocolate ao leite Casa do Doce 140g; 1 bolo Casa do Doce 500g; 1 adorno temático'],
  ['Kit Celebração', 118, '1 caixa incluindo embalagem, laço e tag; 1 pacote de biscoito casadinho Casa do Doce 100g; 1 mini chocotone decorado Casa do Doce 110g; 1 árvore em chocolate ao leite Casa do Doce 40g; 2 sachês de chá; 2 xícaras com pires'],
  ['Caixa Afeto', 86, '1 caixa incluindo embalagem, laço e tag; 1 mini panetone Casa do Doce 80g; 1 barra escrita em chocolate ao leite 45g; 3 bombons recheados Casa do Doce com 20g cada; 1 lata com bolacha temática 100g'],
  ['Doce Casinha', 129, '1 caixa incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 lata com 4 bombons recheados Casa do Doce com 20g cada; 1 alfajor da casa; 1 ursinho de chocolate branco Casa do Doce 40g; 1 caneca; 1 adorno temático'],
  ['Caixa Nostalgia', 208, '1 caixa incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 chocotone da Casa do Doce 400g; 1 lata com biscoito casadinho Casa do Doce; 1 barra de chocolate escrita 45g; 1 taça; 3 bombons recheados Casa do Doce 20g cada; 1 vinho Casillero del Diablo 750ml; 1 adorno temático'],
  ['Natal Dourado', 266, '1 caixa incluindo embalagem, laço e tag; 1 chocotone decorado Casa do Doce 450g; 1 pacote de bolacha temática 100g; 2 barras de chocolate Casa do Doce (ao leite e branco) 140g cada; 1 alfajor da casa; 1 xícara com pires; 1 barra de chocolate ao leite 100g; 3 bombons recheados Casa do Doce com 20g cada; 1 adorno temático'],
  ['Boas Lembranças', 199, '1 caixa incluindo embalagem, laço e tag; 1 panetone Casa do Doce 400g; 1 pacote de bolacha temática 100g; 1 barra chocolate ao leite Casa do Doce 140g; 1 papai Noel em chocolate branco 100g; 1 sachê de cappuccino 20g; 3 bombons recheados Casa do Doce com 20g cada; 1 alfajor Casa do Doce; 1 caneca; 1 adorno temático'],
  ['Caixa Ternura', 150, '1 caixa incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 esfera com repeteco 30g; 1 lata com cookies Casa do Doce 180g; 1 sachê chocolate quente 250g; 1 xícara'],
  ['Caixa Flor de Natal', 96, '1 caixa incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 papai Noel em chocolate branco Casa do Doce 100g; 1 licor cremoso de chocolate Sítio Hoepers 250ml; 1 adorno temático'],
  ['Caixa Dia de Festa', 112, '1 caixa incluindo embalagem, laço e tag; 1 pacote de palito salgado 100g; 2 cervejas 330ml cada; 1 barra chocolate escrita ao leite 45g; 1 estrela decorativa com 1 bombom recheado Casa do Doce de 20g; 1 pacote de amendoim salgado Casa do Doce 100g; 1 adorno temático'],
  ['Caixa Minecraft', 111, 'Edição limitada. 1 caixa incluindo embalagem, laço e tag; 1 urso Catatau em chocolate ao leite Casa do Doce 120g; 1 pipoca gourmet Casa do Doce 120g; 2 bombons recheados Casa do Doce com 20g cada; 1 brinquedo massinha de modelar'],
  ['Caixa Hello', 100, 'Edição limitada. 1 caixa incluindo embalagem, laço e tag; 1 algodão doce Casa do Doce 60g; 4 bombons recheados Casa do Doce 20g cada; 1 pirulito de chocolate Casa do Doce; 1 brinquedo massinha de modelar'],
  ['Caixa Catatau', 98, '1 caixa incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 2 esferas com repeteco 30g cada; 1 urso de chocolate ao leite 120g; 1 mini urso de pelúcia'],
  ['Caixa Abraço de Urso', 123, 'Edição limitada. 1 caixa incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 urso Casa do Doce chocolate ao leite 120g; 1 esfera com repeteco 30g; 1 urso de pelúcia'],
  ['Doce Natal', 293, '1 cesta incluindo embalagem, laço e tag; 1 chocotone decorado Casa do Doce 450g; 1 Freixenet 750ml; 1 pacote de Bruschette 85g; 1 caixa com 9 bombons sortidos Casa do Doce; 1 barra chocolate ao leite Casa do Doce 100g; 1 cone com drágeas de chocolate ao leite e branco Casa do Doce; 1 esfera com repeteco 30g; 1 adorno temático'],
  ['Hoje é Natal', 265, '1 cesta incluindo embalagem, laço e tag; 1 chocotone decorado Casa do Doce 450g; 1 lata com 3 bombons recheados Casa do Doce com 20g cada; 1 papai Noel em chocolate ao leite Casa do Doce 100g; 1 barra de chocolate ao leite Casa do Doce 100g; 1 prosecco Aurora 750ml; 1 caixa de camuflados com 12 unidades; 2 bombons recheados Casa do Doce com 20g cada; 1 adorno temático'],
  ['Memórias de Natal', 128, '1 cesta incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 disco de amendoim misto Casa do Doce 200g; 1 bombom recheado Casa do Doce 20g; 1 barra de chocolate escrita 45g; 1 caixa com 4 camuflados; 2 cervejas 330ml cada'],
  ['Cachepô Noel', 88, '1 cachepô papai Noel incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 3 bombons recheados Casa do Doce com 20g cada; 1 mini chocotone decorado Casa do Doce 80g'],
  ['Cachepô 01', 169, '1 cachepô G incluindo embalagem, laço e tag; 1 mini panetone 80g; 1 barra de chocolate ao leite 100g; 1 Freixenet 200ml; 1 caixa com 9 bombons mistos Casa do Doce; 3 bombons recheados Casa do Doce com 20g cada; 1 adorno temático'],
  ['Cachepô 02', 119, '1 cachepô G incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 Moscatel 187ml; 1 papai Noel de chocolate ao leite 100g; 1 barra de chocolate Casa do Doce 140g; 2 bombons recheados Casa do Doce com 20g cada'],
  ['Cachepô 03', 96, '1 cachepô M incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 sachê de café gourmet; 1 caneca; 1 flor natural'],
  ['Cachepô 04', 66, '1 cachepô P incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 2 bombons recheados Casa do Doce com 20g cada; 1 barra de chocolate ao leite Casa do Doce 140g'],
  ['Lata 01', 79, '1 lata incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 caneca P; 1 sachê café gourmet 11g'],
  ['Lata 02', 64, '1 lata incluindo embalagem, laço e tag; 1 cerveja 330ml; 1 barra chocolate ao leite escrita 45g; 1 pacote palito salgado 100g'],
  ['Cesto Amarílis', 157, '1 cesta G incluindo embalagem, laço e tag; 1 lata com pacote de bolacha temática 100g; 1 chá verde Casa Madeira 500ml; 1 papai Noel em chocolate ao leite 100g; 1 sachê de cappuccino 20g; 1 caneca P; 1 adorno temático'],
  ['Cesto pra Dois', 139, '1 cesta M incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 2 canecas P; 2 sachês cappuccino 20g cada; 1 adorno temático'],
  ['Kit 01', 65, '1 caixa exclusiva Casa do Doce incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 estrela decorativa com 1 bombom recheado Casa do Doce 20g; 1 suco de uva Casa Madeira 250ml; 3 bombons recheados Casa do Doce com 20g'],
  ['Kit 02', 85, '1 caixa exclusiva Casa do Doce incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 3 bombons recheados Casa do Doce 20g cada; 1 caneca P; 1 barra de chocolate escrita 45g'],
  ['Kit 03', 60, '1 caixa exclusiva Casa do Doce incluindo embalagem, laço e tag; 1 mini panetone Casa do Doce 80g; 1 pacote de bolacha temática 100g; 1 papai Noel em chocolate ao leite Casa do Doce 100g'],
  ['Kit 04', 57, '1 caixa exclusiva Casa do Doce incluindo embalagem, laço e tag; 1 pacote de bolacha temática 100g; 1 estrela decorativa com 1 bombom recheado Casa do Doce 20g; 3 bombons recheados Casa do Doce com 20g; 2 barras de chocolate Casa do Doce (ao leite ou branco) 30g cada'],
  ['Kit Você é Especial', 75, '1 caixa exclusiva Casa do Doce incluindo embalagem, laço e tag; 1 mini chocotone decorado Casa do Doce 110g; 1 pacote de bolacha temática 100g; 1 estrela decorativa com 1 bombom recheado Casa do Doce 20g; 1 suco de uva Aurora 300ml; 1 ramo decorativo natalino'],
  ['Kit Lembrei de Você', 66, '1 caixa exclusiva Casa do Doce incluindo embalagem, laço e tag; 1 mini chocotone Casa do Doce 80g; 1 pacote de bolacha temática 100g; 1 estrela decorativa com 1 bombom recheado Casa do Doce 20g; 1 espumante moscatel Aurora 187ml'],
  ['Sacola 01', 65, '1 vidro de bolachas decoradas 100g; 1 bota de chocolate ao leite com confete 100g'],
  ['Sacola 02', 37, '1 mini chocotone 110g; 1 árvore de chocolate branco 40g'],
  ['Sacola 03', 39, '1 pacote de bolacha temática 100g; 1 cone Casa do Doce'],
  ['Sacola 04', 65, '1 vidro de bolachas decoradas 200g; 1 árvore de chocolate branco 40g']
];
const restricao = [
  ['Kit Natal Sem Lactose (Cappuccino e geleia)', 120, '1 caixa exclusiva Casa do Doce incluindo embalagem, laço e tag; 1 sachê cappuccino; 1 caneca G; 1 pacote de toast sem glúten 78g; 1 geleia Casa Madeira 220g; 1 ramo decorativo natalino'],
  ['Kit Natal Sem Lactose (Bolo no pote e docinhos)', 151, '1 caixa incluindo embalagem, laço e tag; 1 disco de amendoim misto Casa do Doce 200g; 1 bolo no pote 200g; 1 barra de chocolate ao leite sem lactose Casa do Doce 100g; 1 suco integral Casa Madeira 250ml; 1 pacote de bolacha de amêndoas 100g; 1 chaveiro natalino; 1 caixa com 4 docinhos sem lactose'],
  ['Kit Natal Sem Trigo', 134, '1 caixa incluindo embalagem, laço e tag; 1 pacote de snacks 25g; 1 mini geleia St Dalfour 28g; 1 suco integral Casa Madeira 250ml; 1 barra de chocolate ao leite sem lactose Casa do Doce 100g; 1 lata com 100g de bolacha de amêndoas; 1 ramo decorativo natalino'],
  ['Kit Natal Diet', 181, '1 caixa incluindo embalagem, laço e tag; 1 disco de amendoim misto Casa do Doce 200g; 1 sachê de café gourmet 11g; 2 barras de chocolate light Casa do Doce 65g cada; 1 pacote de palito salgado 100g; 1 geleia Casa Madeira 220g; 1 ramo decorativo natalino; 1 xícara']
];
// [classe, nome, preço, extra]
const avulsos = [
  ['CHOCOLATES DE NATAL', 'URSO CATATAU DE CHOCOLATE AO LEITE (120g)', 26],
  ['CHOCOLATES DE NATAL', 'PAPAI NOEL DE CHOCOLATE (Ao leite 100g)', 21],
  ['CHOCOLATES DE NATAL', 'PAPAI NOEL DE CHOCOLATE (Branco 100g)', 21],
  ['CHOCOLATES DE NATAL', 'BOTA DE CHOCOLATE AO LEITE COM CONFETE (100g)', 19.9],
  ['CHOCOLATES DE NATAL', 'ÁRVORE DE NATAL DE CHOCOLATE (Ao leite 40g)', 7],
  ['CHOCOLATES DE NATAL', 'ÁRVORE DE NATAL DE CHOCOLATE (Branco 40g)', 7],
  ['CHOCOLATES DE NATAL', 'BARRA DE CHOCOLATE DE NATAL (100g)', 21],
  ['CHOCOLATES DE NATAL', 'BARRA DE CHOCOLATE DE NATAL (45g)', 10],
  ['CHOCOLATES DE NATAL', 'BARRA DE CHOCOLATE DE NATAL RECHEADA COM BRIGADEIRO (300g)', 39.9],
  ['CHOCOLATES DE NATAL', 'PAPAI NOEL DECORATIVO COM DRÁGEAS DE CHOCOLATE', 28],
  ['DOCES DE NATAL', 'DONUTS TEMÁTICO DE NATAL', 7.7],
  ['DOCES DE NATAL', 'MINI DONUTS TEMÁTICO DE NATAL', 4.9],
  ['DOCES DE NATAL', 'CUP CAKE TEMÁTICO DE NATAL (embalagem cápsula)', 12],
  ['DOCES DE NATAL', 'ESTRELA DECORATIVA COM BOMBOM (20g)', 7],
  ['DOCES DE NATAL', 'ALFAJOR DE NATAL (80g)', 8],
  ['DOCES DE NATAL', 'PÃO DE MEL DE NATAL (80g)', 7.5],
  ['BOLACHAS DE NATAL', 'PACOTE DE BOLACHAS DECORADAS DE NATAL (100g)', 12.5, 'Vários modelos'],
  ['BOLACHAS DE NATAL', 'CAIXA DE BOLACHAS DECORADAS DE NATAL (160g)', 32],
  ['BOLACHAS DE NATAL', 'BOLACHA ESPECIAL DE NATAL (100g)', 12],
  ['BOLACHAS DE NATAL', 'POTE DE BOLACHAS NATALINAS (600g)', 89.9],
  // os outros tamanhos dependem dos vidros disponíveis: a equipe confirma (Graciele, 29/10)
  ['BOLACHAS DE NATAL', 'POTE DE BOLACHAS NATALINAS (Outros tamanhos, a partir de 100g)', null, 'Sob consulta: depende dos vidros disponíveis'],
  ['PANETONES E CHOCOTONES', 'PANETONE (Sem decoração 400g)', 23],
  ['PANETONES E CHOCOTONES', 'PANETONE (Decorado 450g)', 38],
  ['PANETONES E CHOCOTONES', 'PANETONE (Decorado 450g na caixa exclusiva)', 48],
  ['PANETONES E CHOCOTONES', 'CHOCOTONE (Sem decoração 400g)', 23],
  ['PANETONES E CHOCOTONES', 'CHOCOTONE (Decorado 450g)', 38],
  ['PANETONES E CHOCOTONES', 'CHOCOTONE TRUFADO (Na caixa 500g)', 49.9],
  ['PANETONES E CHOCOTONES', 'CHOCOTONE TRUFADO (750g)', 68],
  ['PANETONES E CHOCOTONES', 'MINI PANETONE (Sem decoração 80g)', 11.5],
  ['PANETONES E CHOCOTONES', 'MINI PANETONE (Decorado 110g)', 18],
  ['PANETONES E CHOCOTONES', 'MINI CHOCOTONE (Sem decoração 80g)', 11.5],
  ['PANETONES E CHOCOTONES', 'MINI CHOCOTONE (Decorado 110g)', 18],
  ['PANETONES E CHOCOTONES', 'MINI CHOCOTONE TRUFADO (170g)', 23.9],
  ['PANETONES E CHOCOTONES', 'EMBALAGEM DE TECIDO PARA PANETONE E CHOCOTONE', 15, 'Somente a embalagem, acompanha laço e tag'],
  ['CAMUFLADOS DE NATAL', 'CAIXA DE CAMUFLADOS DE NATAL (Caixa com 2)', 8],
  ['CAMUFLADOS DE NATAL', 'CAIXA DE CAMUFLADOS DE NATAL (Caixa com 4)', 16],
  ['CAMUFLADOS DE NATAL', 'CAIXA DE CAMUFLADOS DE NATAL (Caixa com 6)', 20],
  ['CAMUFLADOS DE NATAL', 'CAIXA DE CAMUFLADOS DE NATAL (Caixa com 9)', 29.9],
  ['CAMUFLADOS DE NATAL', 'CAIXA DE CAMUFLADOS DE NATAL (Caixa com 12)', 39.9]
];
// personalizados: [classe, nome, preço (null = sob consulta), tipo, massa, recheio]
const personalizados = [
  ['TORTA DECORADA DE NATAL', 'TORTA DECORADA DE NATAL', null, 'torta_decorada', '', ''],
  ['BENTÔ CAKE DE NATAL', 'BENTÔ CAKE DE NATAL', 26, 'bento_cake', 'Pão de ló branco', 'Doce de leite, brigadeiro ou beijinho'],
  ['BENTÔ CAKE DE NATAL', 'BENTÔ CAKE DE NATAL - Sem Lactose', 29.5, 'bento_cake', 'Pão de ló branco', 'Brigadeiro ou beijinho'],
  // começa com BRINDE: o pedido de "panetone" não lista o produto de empresa
  ['PANETONE PERSONALIZADO PARA EMPRESAS', 'BRINDE COM LOGO PERSONALIZADA (Panetone ou chocotone decorado na caixa de acetato)', 26, 'logo_empresa', '', 'Panetone ou chocotone decorado'],
  ['PANETONE PERSONALIZADO PARA EMPRESAS', 'BRINDE COM LOGO PERSONALIZADA (Panetone ou chocotone decorado no saquinho com laço)', 19, 'logo_empresa', '', 'Panetone ou chocotone decorado']
];

const sql = (v) => v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const linhas = [];
const inserir = (p) => {
  const preco = p.preco === null ? 'Consulte' : moeda(p.preco);
  const valores = {
    nome: p.nome, tamanho: '', massa: p.massa || '', recheio: p.recheio || '', cobertura: '',
    preco, preco_numerico: p.preco ?? 0, unidade: 'unidade', classe: p.classe, catalogo: 'Natal', canal: 'Cliente',
    sob_consulta: p.preco === null ? 1 : 0, ativo: 1, nome_normalizado: normalizar(p.nome),
    classe_normalizada: normalizar(p.classe), recheio_normalizado: normalizar(p.recheio || ''),
    personalizado: p.tipo ? 1 : 0, tipo_personalizado: p.tipo || null,
    preco_tipo: p.preco === null ? 'sob_consulta' : 'fixo'
  };
  const colunas = Object.keys(valores);
  // rodar de novo não duplica nem apaga (carrinhos guardam o produto_id)
  linhas.push(`INSERT INTO produtos (${colunas.join(', ')}, atualizado_em) SELECT ${colunas.map(k => sql(valores[k])).join(', ')}, datetime('now', 'localtime') WHERE NOT EXISTS (SELECT 1 FROM produtos WHERE catalogo = 'Natal' AND canal = 'Cliente' AND nome = ${sql(p.nome)});`);
};
for (const [nome, preco, recheio] of cestas) inserir({ classe: CESTAS, nome, preco, recheio });
for (const [nome, preco, recheio] of restricao) inserir({ classe: RESTRICAO, nome, preco, recheio });
for (const [classe, nome, preco, recheio] of avulsos) inserir({ classe, nome, preco, recheio });
for (const [classe, nome, preco, tipo, massa, recheio] of personalizados) inserir({ classe, nome, preco, tipo, massa, recheio });

const cabecalho = [
  '-- Catálogo de Natal 2026 (gerado por scripts/gerar_natal_2026.mjs; não editar à mão).',
  '-- Canal Cliente. Pode rodar de novo: produto que já existe (mesmo nome) é pulado.',
  "-- Uso: cd backend && npx wrangler d1 execute casadodoce-db --remote --file=../scripts/natal_2026.sql"
];
const destino = join(dirname(fileURLToPath(import.meta.url)), 'natal_2026.sql');
writeFileSync(destino, [...cabecalho, ...linhas, ''].join('\n'));
console.log(`${linhas.length} produtos em ${destino}`);
