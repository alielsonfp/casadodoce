import { Carrinho, ItemCarrinho, OrderStatus, Pedido, Produto, Usuario, Cliente } from './types.js';
import { classificarPreco, gerarIdPedido, normalizeText, parsePreco } from './business.js';

// Utilitário para sanitização de strings
export function sanitize(val: any): string {
  if (val === null || val === undefined) return '';
  return String(val).trim();
}

// 1. USUÁRIOS & SESSÕES
export async function buscarUsuarioPorEmail(db: D1Database, email: string): Promise<Usuario | null> {
  const stmt = db.prepare('SELECT * FROM usuarios WHERE email = ? AND ativo = 1 LIMIT 1');
  const result = await stmt.bind(email.toLowerCase().trim()).first<Usuario>();
  return result || null;
}

export async function buscarUsuarioPorId(db: D1Database, id: string): Promise<Usuario | null> {
  const stmt = db.prepare('SELECT id, nome, email, perfil, ativo, criado_em, ultimo_login FROM usuarios WHERE id = ? LIMIT 1');
  const result = await stmt.bind(id).first<Usuario>();
  return result || null;
}

export async function atualizarUltimoLogin(db: D1Database, id: string): Promise<void> {
  await db.prepare("UPDATE usuarios SET ultimo_login = datetime('now', 'localtime') WHERE id = ?")
    .bind(id)
    .run();
}

export async function listarUsuarios(db: D1Database): Promise<Usuario[]> {
  const { results } = await db.prepare('SELECT id, nome, email, perfil, ativo, criado_em, ultimo_login FROM usuarios ORDER BY criado_em DESC')
    .all<Usuario>();
  return results || [];
}

export async function criarUsuario(
  db: D1Database,
  usuario: { id: string; nome: string; email: string; senha_hash: string; salt: string; perfil: string }
): Promise<void> {
  await db.prepare(
    'INSERT INTO usuarios (id, nome, email, senha_hash, salt, perfil, ativo) VALUES (?, ?, ?, ?, ?, ?, 1)'
  ).bind(
    usuario.id,
    usuario.nome,
    usuario.email.toLowerCase().trim(),
    usuario.senha_hash,
    usuario.salt,
    usuario.perfil
  ).run();
}

export async function atualizarUsuario(
  db: D1Database,
  id: string,
  dados: { nome?: string; perfil?: string; ativo?: number; senha_hash?: string; salt?: string }
): Promise<void> {
  const sets: string[] = [];
  const params: any[] = [];

  if (dados.nome !== undefined) {
    sets.push('nome = ?');
    params.push(dados.nome);
  }
  if (dados.perfil !== undefined) {
    sets.push('perfil = ?');
    params.push(dados.perfil);
  }
  if (dados.ativo !== undefined) {
    sets.push('ativo = ?');
    params.push(dados.ativo);
  }
  if (dados.senha_hash && dados.salt) {
    sets.push('senha_hash = ?');
    params.push(dados.senha_hash);
    sets.push('salt = ?');
    params.push(dados.salt);
  }

  if (sets.length === 0) return;
  params.push(id);

  await db.prepare(`UPDATE usuarios SET ${sets.join(', ')} WHERE id = ?`)
    .bind(...params)
    .run();
}

// Helpers de NLP e Sanitização para Busca Inteligente
export const STOP_WORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'e', 'em', 'para', 'c', 'ao', 'a', 'o']);

const SYNONYM_MAP: Record<string, string> = {
  'martha': 'marta',
  'banoffee': 'banoff',
  'banofe': 'banoff',
  'ovomaltine': 'ovo maltine',
  'estrogonofe': 'strogonoff',
  // no catálogo é "MACARRONS" (dois R)
  'macaron': 'macarrons',
  'macarons': 'macarrons',
  'macarron': 'macarrons',
  // no catálogo é "RAFAELO" (camuflado) e "FERRERO"
  'rafaello': 'rafaelo',
  'raffaello': 'rafaelo',
  'rafaelos': 'rafaelo',
  'rafaellos': 'rafaelo',
  'ferreiro': 'ferrero',
  'ferreros': 'ferrero',
  // "caju" é o CAJUZINHO (doce simples); o camuflado continua "caju camuflado"
  'cajuzinho': 'caju',
  'cajuzinhos': 'caju',
  // no catálogo é "CROSSANT"
  'croissant': 'crossant',
  'croissants': 'crossant',
  'croisant': 'crossant',
  'croassant': 'crossant',
  'crossants': 'crossant',
  // diminutivo de salgado é o mini do catálogo ("empadinha de palmito" = MINI EMPADAS (Palmito))
  'empadinha': 'mini empada',
  'empadinhas': 'mini empada',
  'pastelzinho': 'mini pastel',
  'pastelzinhos': 'mini pastel',
  'pasteizinhos': 'mini pastel',
  'quichinha': 'mini quiche',
  'quichinhas': 'mini quiche',
  'quichezinha': 'mini quiche',
  'quichezinhas': 'mini quiche',
  'quichezinho': 'mini quiche',
  'quichezinhos': 'mini quiche',
  'pizzinha': 'mini pizza',
  'pizzinhas': 'mini pizza',
  'sanduichinho': 'mini sanduiche',
  'sanduichinhos': 'mini sanduiche',
  // no catálogo é "FOLHADOS"
  'folheado': 'folhado',
  'folheados': 'folhado'
};

// Nomes comerciais que no catálogo são outro produto: "bolo para corte" é a
// torta vendida por kg ("bolo para corte quatro leites" = TORTA DE QUATRO LEITES...)
const FRASES_SINONIMAS: Array<[RegExp, string]> = [
  [/\bbolos?\s+(?:para|pra|de)\s+cortes?\b/g, 'torta'],
  // "morango camuflado" é o doce especial de morango (ao leite ou branco)
  [/\bmorangos?\s+camuflad[oa]s?\b/g, 'morango especial'],
  // "caju tradicional" é o doce simples de caju (Graciele, 18/11)
  [/\bcajus?\s+tradiciona(?:l|is)\b/g, 'cajuzinho'],
  // diminutivo de produto (26/11: "bolinho sem glúten" não achava os bolos). Só nomes que não
  // são produto do catálogo: cajuzinho, beijinho, casadinho, leitinho e coxinha ficam como estão
  [/\bbolinhos?\b/g, 'bolo'],
  // (MINI TORTINHA DE BANANA/MAÇÃ é o nome do produto: fica)
  [/(?<!\bmini\s)\btortinhas?\b/g, 'torta'],
  [/\bbrigadeirinhos?\b/g, 'brigadeiro'],
  [/\btrufinhas?\b/g, 'trufa'],
  [/\bbombonzinhos?\b/g, 'bombom'],
  [/\bpaezinhos?\b|\bpaozinhos?\b/g, 'pao'],
  // "bolo no pote" = BOLO DE POTE; cup cake grande/pequeno = CUP CAKE G/P (auditoria 26/11)
  [/\bbol(?:o|inho)s?\s+(?:no|em|de|do)\s+potes?\b/g, 'bolo de pote'],
  [/\bcup\s*cakes?\s+grandes?\b/g, 'cup cake g'],
  [/\bcup\s*cakes?\s+(?:pequenos?|mini)\b/g, 'cup cake p'],
  [/\bcupcakes?\b/g, 'cup cake'],
  // abreviações e diminutivo de pacote ("6 pacts de bolacha de natal")
  [/\b(?:pcts?|pctes?|pacts?|pacotinhos?)\b/g, 'pacote'],
  // "sem glúten" é como o catálogo chama "sem farinha de trigo"
  [/\bsem\s+gluten\b/g, 'sem farinha de trigo'],
  // "sem leite" = sem lactose
  [/\bsem\s+leite\b/g, 'sem lactose'],
  // "trufa branca" = trufa de chocolate branco; "mini maçã do amor" = mini maçã caramelizada
  [/\b(mini\s+)?trufas?\s+brancas?\b/g, '$1trufa chocolate branco'],
  [/\bmini\s+macas?\s+do\s+amor\b/g, 'mini maca caramelizada'],
  // Linha Presente 2027: cookie gourmet de avelã/brigadeiro/maracujá/red velvet é o COOKIES GOURMET
  // (o sabor vai na observação); cookie de chocolate saiu, o de gotas de chocolate é o COOKIES DA CASA
  [/\bcookies?\s+gourmets?\s+(?:de\s+|sabor\s+)?(?:avela|brigadeiro|maracuja|red(?:\s+velvet)?)\b/g, 'cookies gourmet'],
  [/\bcookies?\s+(?:de\s+|com\s+)?(?:gotas\s+de\s+)?chocolate\b/g, 'cookies da casa'],
  // "saquinho de amendoim" (nas cestas: "cone de amendoim salgado 100g") é o CONE DE AMENDOIM CROCANTE
  // (o sabor dito junto sai daqui e volta como "Sabor:" na observação, lido do nome original)
  [/\b(?:saquinhos?|pacotes?|cones?)\s+(?:de\s+)?amendoi(?:m|ns)(?:\s+(?:salgados?|crocantes?))?(?:\s+(?:sabor\s+)?(?:tradiciona(?:l|is)|pimenta|churrasco|cebola\s+e\s+salsa))?\b/g, 'cone de amendoim crocante'],
  // "cocadinha" é o doce simples COCO QUEIMADO (Graciele, 26/11)
  [/\bcocadinhas?\b/g, 'coco queimado'],
  // a torta está cadastrada sem "TORTA" no nome: "LEITE NINHO E CREME DE AVELÃ"
  [/\btortas?\s+(?:de\s+)?(?:leite\s+)?ninho(?:\s+(?:e|com|c)\s+(?:creme\s+de\s+)?(?:avela|nutella))?\b/g, 'leite ninho e creme de avela'],
  // "leite ninho com morango" é o doce especial NINHO COM MORANGO
  [/\bleite\s+ninho\s+(?:com|e|c)\s+morangos?\b/g, 'ninho com morango'],
  // doce simples "leite ninho" é o LEITINHO (25/11). Não mexe em torta/bolo de leite ninho
  // nem em "leite ninho com morango" (NINHO COM MORANGO) ou "leite ninho e creme de avelã" (torta)
  [/(?<!\b(?:tortas?|bolos?|pudins?|rocamboles?)\s+(?:de\s+)?)\bleite\s+ninho\b(?!\s+(?:com|e|c)\s+(?:morangos?|creme|avela|nutella))/g, 'leitinho'],
  // torta de chocolate branco e preto (ou ao leite) é a TORTA MESCLADA (Gabriela, 19/11)
  [/\btortas?\s+(?:de\s+)?(?:chocolates?\s+)?(?:(?:branco|preto|ao\s+leite)\s+(?:e\s+|com\s+)?(?:chocolate\s+)?(?:branco|preto|ao\s+leite)|dois\s+chocolates|mesclad[oa]s?)\b/g, 'torta mesclada'],
  // modelos dos doces finos (só fotos no catálogo; um produto para todos): "concha fechada branca"
  [/\bconchas?\b(?:\s+(?:fechad|abert)[oa]s?)?(?:\s+(?:branc|pret)[oa]s?)?(?:\s+(?:d[oa]s?\s+)?doces?\s+finos?)?/g, 'doce fino']
];

export function sanitizarTermoBusca(termo: string): string {
  // "alho-poró" no texto do cliente, "alho poró" no catálogo; "leitinho/brigadeiro"
  // e "leitinho c/ brigadeiro" viram palavras soltas ("c" é stop word)
  let limpo = normalizeText(termo).replace(/([a-z0-9])-(?=[a-z0-9])/g, '$1 ').replace(/\//g, ' ');

  for (const [frase, valor] of FRASES_SINONIMAS) {
    limpo = limpo.replace(frase, valor);
  }

  for (const [chave, valor] of Object.entries(SYNONYM_MAP)) {
    const reg = new RegExp(`\\b${chave}\\b`, 'gi');
    limpo = limpo.replace(reg, valor);
  }

  return limpo;
}

const COLUNAS_NOME = `(IFNULL(nome_normalizado, '') || ' ' || LOWER(IFNULL(nome, '')))`;
const COLUNAS_BUSCA = `(IFNULL(nome_normalizado, '') || ' ' || LOWER(IFNULL(nome, '')) || ' ' || IFNULL(recheio_normalizado, '') || ' ' || IFNULL(classe_normalizada, ''))`;

export function singularizarToken(token: string): string {
  if (token.endsWith('oes')) return token.slice(0, -3) + 'ao';
  if (token.endsWith('ns')) return token.slice(0, -2) + 'm';
  // "especiais" -> "especial", "pastéis" -> "pastel" (palavras de 4 letras como "mais" ficam)
  if (/[ae]is$/.test(token) && token.length > 4) return token.slice(0, -2) + 'l';
  // "-es" sai inteiro só depois de r/z/s (flores, nozes); quiches, doces, croquetes e mousses perdem só o "s"
  if (/[rzs]es$/.test(token) && !token.endsWith('sses') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && !token.endsWith('ss') && token.length > 3) return token.slice(0, -1);
  return token;
}

const ACENTOS_POR_VOGAL: Record<string, string[]> = {
  a: ['ã', 'á', 'à', 'â'],
  e: ['é', 'ê'],
  i: ['í'],
  o: ['ó', 'ô', 'õ'],
  u: ['ú']
};

export function gerarVariantesToken(token: string): string[] {
  const variantes = new Set<string>();
  const base = token.toLowerCase();
  variantes.add(base);

  const sing = singularizarToken(base);
  variantes.add(sing);

  if (base === '4' || sing === '4') variantes.add('quatro');
  if (base === 'quatro' || sing === 'quatro') variantes.add('4');
  if (base === '2' || sing === '2') variantes.add('dois');
  if (base === 'dois' || sing === 'dois') variantes.add('2');

  for (const t of [base, sing]) {
    // plural que não contém o singular: "pastel" -> "pasteis", "empadao" -> "empadoes"
    if (/[aeo]l$/.test(t) && t.length > 3) variantes.add(t.slice(0, -1) + 'is');
    if (t.endsWith('ao') && t.length > 3) variantes.add(t.slice(0, -2) + 'oes');
    // "ao" -> "ão" (ex: irmao -> irmão). Substituição literal de
    // caracteres, não usa "_" (coringa do SQL LIKE que casa com qualquer
    // caractere) - por isso é segura contra falso positivo.
    if (t.endsWith('ao') && t.length > 2) {
      variantes.add(t.slice(0, -2) + 'ão');
    }
    // cedilha: troca "c" antes de a/o/u pelo "ç" de verdade (ex: acucar
    // -> açucar), também substituição literal, sem coringa.
    if (t.includes('c')) {
      const comCedilha = t.replace(/c(?=[aou])/g, 'ç');
      if (comCedilha !== t) {
        variantes.add(comCedilha);
      }
    }
    // acento na última letra (ex: alema -> alemã/alemá/alemà/alemâ,
    // cafe -> café): cobre o caso mais comum de a palavra perder o acento
    // na normalização. Também literal, sem coringa - por isso não tem o
    // problema de "torta" virar "tort_" e casar com "tortelete".
    const ultima = t.charAt(t.length - 1);
    const alternativasAcento = ACENTOS_POR_VOGAL[ultima];
    if (alternativasAcento) {
      for (const alt of alternativasAcento) {
        variantes.add(t.slice(0, -1) + alt);
      }
    }
    // casos com acento fora da última letra, que a regra acima não cobre
    if (t === 'maca') {
      variantes.add('maça');
      variantes.add('maçã');
    }
    // "docinho simples" = linha DOCES SIMPLES (a palavra "docinho" segue valendo para o
    // Kit Natal "...e docinhos")
    if (t === 'docinho') variantes.add('doce');
    if (t === 'siria') variantes.add('síria');
    if (t === 'prestigio') variantes.add('prestígio');
    if (t === 'delicia') variantes.add('delícia');
  }

  return Array.from(variantes);
}

// 2. PRODUTOS (858 ITENS)
export async function buscarProdutos(
  db: D1Database,
  filtros: {
    termo?: string;
    canal?: string;
    catalogo?: string;
    classe?: string;
    tamanho?: string;
    ativo?: number;
    limite?: number;
    offset?: number;
  }
): Promise<{ total: number; produtos: Produto[] }> {
  let whereClauses: string[] = [];
  let params: any[] = [];

  if (filtros.ativo !== undefined) {
    whereClauses.push('ativo = ?');
    params.push(filtros.ativo);
  }

  if (filtros.canal) {
    whereClauses.push('canal = ?');
    params.push(canalGravado(filtros.canal));
  }

  if (filtros.catalogo && filtros.catalogo.toLowerCase() !== 'todos') {
    whereClauses.push('LOWER(catalogo) = LOWER(?)');
    params.push(filtros.catalogo);
  }

  if (filtros.classe) {
    whereClauses.push('LOWER(classe) LIKE ?');
    params.push(`%${filtros.classe.toLowerCase()}%`);
  }

  if (filtros.tamanho) {
    whereClauses.push('(tamanho IS NULL OR UPPER(tamanho) = UPPER(?))');
    params.push(filtros.tamanho);
  }

  let orderByRelevance = 'ORDER BY catalogo ASC, classe ASC, nome ASC, tamanho ASC';
  let orderParams: any[] = [];

  if (filtros.termo) {
    const termoTratado = sanitizarTermoBusca(filtros.termo);
    const termoNorm = normalizeText(filtros.termo);
    const palavras = termoTratado
      .split(/\s+/)
      .map(p => p.trim())
      .filter(p => p.length > 0 && !STOP_WORDS.has(p));

    if (palavras.length === 0) {
      whereClauses.push('(nome_normalizado LIKE ? OR LOWER(nome) LIKE ? OR classe_normalizada LIKE ? OR recheio_normalizado LIKE ?)');
      params.push(`%${termoNorm}%`, `%${termoNorm}%`, `%${termoNorm}%`, `%${termoNorm}%`);

      // instr em vez de LIKE com o termo inteiro: o D1 recusa padrão de LIKE com mais de 50 bytes
      orderByRelevance = `
        ORDER BY
          (CASE
            WHEN nome_normalizado = ? THEN 0
            WHEN instr(nome_normalizado, ?) = 1 THEN 1
            WHEN instr(nome_normalizado, ?) > 0 THEN 2
            WHEN instr(recheio_normalizado, ?) > 0 THEN 3
            ELSE 4 
          END) ASC,
          catalogo ASC, classe ASC, nome ASC, tamanho ASC
      `;
      orderParams.push(termoNorm, termoNorm, termoNorm, termoNorm);
    } else {
      // Um parâmetro por variante sobre as colunas concatenadas (o D1 aceita no
      // máximo 100 por consulta). A variante não tem espaço, então não casa
      // atravessando a emenda entre colunas.
      for (const palavra of palavras) {
        const variantes = gerarVariantesToken(palavra);
        whereClauses.push(`(${variantes.map(() => `${COLUNAS_BUSCA} LIKE ?`).join(' OR ')})`);
        params.push(...variantes.map(v => `%${v}%`));
      }

      // Relevância: priorizar exato > prefixo > frase contida > todas as palavras > recheio
      const condicoesPalavras = palavras.map(p => {
        const vars = gerarVariantesToken(p);
        return `(${vars.map(() => `${COLUNAS_NOME} LIKE ?`).join(' OR ')})`;
      }).join(' AND ');

      const paramsPalavras: string[] = [];
      for (const p of palavras) {
        paramsPalavras.push(...gerarVariantesToken(p).map(v => `%${v}%`));
      }

      orderByRelevance = `
        ORDER BY 
          (CASE 
            WHEN nome_normalizado = ? THEN 0
            WHEN instr(nome_normalizado, ?) = 1 THEN 1
            WHEN instr(nome_normalizado, ?) > 0 THEN 2
            WHEN (${condicoesPalavras}) THEN 3
            WHEN (instr(recheio_normalizado, ?) > 0 OR instr(classe_normalizada, ?) > 0) THEN 4
            ELSE 5 
          END) ASC,
          catalogo ASC, classe ASC, nome ASC, tamanho ASC
      `;
      orderParams.push(
        termoNorm,
        termoNorm,
        termoNorm,
        ...paramsPalavras,
        termoNorm,
        termoNorm
      );
    }
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  // Contar total
  const countStmt = db.prepare(`SELECT COUNT(*) as total FROM produtos ${whereSql}`);
  const countRes = await countStmt.bind(...params).first<{ total: number }>();
  const total = countRes?.total || 0;

  // Buscar itens paginados com ordenação de relevância
  const limite = filtros.limite || 50;
  const offset = filtros.offset || 0;
  const queryParams = [...params, ...orderParams, limite, offset];

  const queryStmt = db.prepare(`
    SELECT * FROM produtos 
    ${whereSql} 
    ${orderByRelevance}
    LIMIT ? OFFSET ?
  `);
  const { results } = await queryStmt.bind(...queryParams).all<Produto>();

  return { total, produtos: results || [] };
}

export async function buscarProdutoPorId(db: D1Database, id: number): Promise<Produto | null> {
  return await db.prepare('SELECT * FROM produtos WHERE id = ? LIMIT 1')
    .bind(id)
    .first<Produto>();
}

export async function reindexarProdutos(db: D1Database): Promise<{ total: number; atualizados: number }> {
  const { results } = await db.prepare('SELECT id, nome, classe, recheio FROM produtos').all<any>();
  const produtos = results || [];
  let atualizados = 0;

  const BATCH_SIZE = 50;
  for (let i = 0; i < produtos.length; i += BATCH_SIZE) {
    const lote = produtos.slice(i, i + BATCH_SIZE);
    const stmts = lote.map(p => {
      const nomeNorm = normalizeText(p.nome || '');
      const classeNorm = normalizeText(p.classe || '');
      const recheioNorm = normalizeText(p.recheio || '');
      return db.prepare(`
        UPDATE produtos 
        SET nome_normalizado = ?, classe_normalizada = ?, recheio_normalizado = ?
        WHERE id = ?
      `).bind(nomeNorm, classeNorm, recheioNorm, p.id);
    });
    await db.batch(stmts);
    atualizados += lote.length;
  }

  return { total: produtos.length, atualizados };
}

// Canal como gravado nos produtos ('Cliente' | 'Revenda'). As consultas comparam
// canal = ? para usar os índices (canal, ativo, nome_normalizado) e
// (canal, grupo_variacao); LOWER(canal) obrigava a ler o catálogo inteiro.
export function canalGravado(canal: any): string {
  const v = String(canal ?? '').trim();
  const n = v.toLowerCase();
  return n === 'revenda' ? 'Revenda' : n === 'cliente' ? 'Cliente' : v;
}

export async function criarProduto(
  db: D1Database,
  produto: {
    nome: string;
    preco: string;
    preco_numerico?: number;
    tamanho?: string;
    massa?: string;
    recheio?: string;
    cobertura?: string;
    unidade?: string;
    classe?: string;
    catalogo?: string;
    canal?: 'Cliente' | 'Revenda';
    sob_consulta?: number;
    ativo?: number;
  }
): Promise<Produto> {
  const nomeNorm = normalizeText(produto.nome);
  const classeNorm = normalizeText(produto.classe || '');
  const recheioNorm = normalizeText(produto.recheio || '');
  const precoNum = produto.preco_numerico !== undefined ? produto.preco_numerico : parsePreco(produto.preco);

  const res = await db.prepare(`
    INSERT INTO produtos (
      nome, nome_normalizado, tamanho, massa, recheio, recheio_normalizado,
      cobertura, preco, preco_numerico, unidade, classe, classe_normalizada,
      catalogo, canal, sob_consulta, ativo, atualizado_em
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
  `).bind(
    produto.nome.trim(),
    nomeNorm,
    produto.tamanho || null,
    produto.massa || null,
    produto.recheio || null,
    recheioNorm,
    produto.cobertura || null,
    produto.preco.trim(),
    precoNum,
    produto.unidade || null,
    produto.classe || null,
    classeNorm,
    produto.catalogo || null,
    canalGravado(produto.canal || 'Cliente'),
    produto.sob_consulta || 0,
    produto.ativo !== undefined ? produto.ativo : 1
  ).run();

  const id = res.meta?.last_row_id;
  const criado = await buscarProdutoPorId(db, id as number);
  return criado!;
}

export async function atualizarProduto(
  db: D1Database,
  id: number,
  dados: {
    nome?: string;
    classe?: string;
    recheio?: string;
    massa?: string;
    cobertura?: string;
    unidade?: string;
    preco?: string;
    preco_numerico?: number;
    ativo?: number;
    sob_consulta?: number;
    tamanho?: string;
    canal?: 'Cliente' | 'Revenda';
    catalogo?: string;
  }
): Promise<Produto | null> {
  const sets: string[] = ["atualizado_em = datetime('now', 'localtime')"];
  const params: any[] = [];

  if (dados.nome !== undefined) {
    sets.push('nome = ?', 'nome_normalizado = ?');
    params.push(dados.nome.trim(), normalizeText(dados.nome));
  }
  if (dados.classe !== undefined) {
    sets.push('classe = ?', 'classe_normalizada = ?');
    params.push(dados.classe.trim(), normalizeText(dados.classe));
  }
  if (dados.recheio !== undefined) {
    sets.push('recheio = ?', 'recheio_normalizado = ?');
    params.push(dados.recheio.trim(), normalizeText(dados.recheio));
  }
  if (dados.massa !== undefined) {
    sets.push('massa = ?');
    params.push(dados.massa.trim());
  }
  if (dados.cobertura !== undefined) {
    sets.push('cobertura = ?');
    params.push(dados.cobertura.trim());
  }
  if (dados.unidade !== undefined) {
    sets.push('unidade = ?');
    params.push(dados.unidade.trim());
  }
  if (dados.preco !== undefined) {
    sets.push('preco = ?');
    params.push(dados.preco);
  }
  if (dados.preco_numerico !== undefined) {
    sets.push('preco_numerico = ?');
    params.push(dados.preco_numerico);
  }
  if (dados.ativo !== undefined) {
    sets.push('ativo = ?');
    params.push(dados.ativo);
  }
  if (dados.sob_consulta !== undefined) {
    sets.push('sob_consulta = ?');
    params.push(dados.sob_consulta);
  }
  if (dados.tamanho !== undefined) {
    sets.push('tamanho = ?');
    params.push(dados.tamanho);
  }
  if (dados.canal !== undefined) {
    sets.push('canal = ?');
    params.push(canalGravado(dados.canal));
  }
  if (dados.catalogo !== undefined) {
    sets.push('catalogo = ?');
    params.push(dados.catalogo);
  }

  params.push(id);
  await db.prepare(`UPDATE produtos SET ${sets.join(', ')} WHERE id = ?`)
    .bind(...params)
    .run();

  return await buscarProdutoPorId(db, id);
}

export async function removerProduto(db: D1Database, id: number): Promise<void> {
  await db.prepare('DELETE FROM produtos WHERE id = ?').bind(id).run();
}

export const TIPOS_PERSONALIZADOS = [
  'bento_cake',
  'torta_decorada',
  'cesta_personalizada',
  'barra_com_mensagem',
  'linha_presente_personalizada'
];

export interface PendenciaItem {
  codigo: string;
  item: string;
  mensagem: string;
}

export type ValidacaoItensResultado =
  | { valido: true; pendencias: PendenciaItem[]; itens: any[] }
  | { valido: false; codigo: string; atendimento_humano: boolean; mensagem: string; item?: any };

// Checagem final antes de gravar um pedido. Reconsulta o produto no banco
// (o carrinho pode ter ficado velho). Só BLOQUEIA dado corrompido: quantidade
// inválida, item com preço definido mas subtotal zerado, produto que sumiu do
// catálogo. Personalizado, sob consulta e preço divergente NÃO bloqueiam: o
// pedido fecha e esses pontos voltam como pendências para a análise humana
// (sempre há um atendente acertando o pagamento).
export async function validarItensParaFechamento(
  db: D1Database,
  itens: any[]
): Promise<ValidacaoItensResultado> {
  const pendencias: PendenciaItem[] = [];
  const itensAnotados: any[] = [];

  for (const item of itens) {
    const nome = item.nome || 'Produto';

    if (!(Number(item.quantidade) > 0)) {
      return {
        valido: false,
        codigo: 'ITEM_CARRINHO_INVALIDO',
        atendimento_humano: false,
        mensagem: `O item "${nome}" está com quantidade zerada/inválida no carrinho. Remova e adicione esse item novamente antes de fechar o pedido.`,
        item
      };
    }

    let produto: Produto | null = null;
    if (item.produto_id) {
      produto = await buscarProdutoPorId(db, Number(item.produto_id));
      if (!produto) {
        return {
          valido: false,
          codigo: 'PRODUTO_NAO_ENCONTRADO',
          atendimento_humano: true,
          mensagem: `O produto "${nome}" não existe mais no catálogo. Encaminhe para atendimento humano.`,
          item
        };
      }
    }

    const precoTipo = classificarPreco(produto || item);
    const semPrecoDefinido = precoTipo === 'sob_consulta' || produto?.sob_consulta === 1;

    if (!semPrecoDefinido && !(Number(item.subtotal) > 0)) {
      return {
        valido: false,
        codigo: 'ITEM_CARRINHO_INVALIDO',
        atendimento_humano: false,
        mensagem: `O item "${nome}" está com valor zerado no carrinho. Remova e adicione esse item novamente antes de fechar o pedido.`,
        item
      };
    }

    if ((item.personalizado || produto?.personalizado === 1) && !item.aprovado) {
      pendencias.push({
        codigo: 'ITEM_PERSONALIZADO_PENDENTE',
        item: nome,
        mensagem: 'produto personalizado: a equipe comercial precisa revisar os detalhes da personalização.'
      });
    }

    if (semPrecoDefinido) {
      pendencias.push({
        codigo: 'PRODUTO_SOB_CONSULTA',
        item: nome,
        mensagem: 'sem preço definido: o valor será orçado pela equipe comercial.'
      });
    } else if (produto) {
      const precoSalvo = Number(item.preco_numerico);
      if (isNaN(precoSalvo) || Math.abs(Number(produto.preco_numerico) - precoSalvo) > 0.01) {
        pendencias.push({
          codigo: 'PRODUTO_PRECO_DIVERGENTE',
          item: nome,
          mensagem: `preço no carrinho (${precoSalvo}) diferente do catálogo atual (${produto.preco_numerico}): confirmar o valor.`
        });
      }
    }

    itensAnotados.push({
      ...item,
      preco_tipo: precoTipo,
      ...(produto?.unidade && !item.unidade ? { unidade: produto.unidade } : {})
    });
  }

  return { valido: true, pendencias, itens: itensAnotados };
}

// 3. CARRINHOS (CHATBOT & ATENDIMENTO)
export async function obterCarrinho(db: D1Database, chave: string): Promise<Carrinho | null> {
  return await db.prepare('SELECT * FROM carrinhos WHERE chave = ? LIMIT 1')
    .bind(chave)
    .first<Carrinho>();
}

export type DadosCarrinho = {
  chave: string;
  conversation_id?: string;
  telefone?: string;
  cliente?: string;
  endereco?: string;
  itens_json: string;
  total_parcial: number;
  data_encomenda?: string;
  retirada_ou_entrega?: string;
  loja?: string;
  periodo_entrega?: string;
  horario_entrega?: string;
  canal?: string;
  status?: string;
  fechado_pelo_consultor?: number;
};

// Statement do upsert, separado para poder entrar num db.batch() (transação)
export function stmtSalvarCarrinho(db: D1Database, carrinho: DadosCarrinho): D1PreparedStatement {
  const sql = `
    INSERT INTO carrinhos (
      chave, conversation_id, telefone, cliente, endereco, itens_json, total_parcial,
      data_encomenda, retirada_ou_entrega, loja, periodo_entrega, horario_entrega, canal,
      status, fechado_pelo_consultor, ultima_atualizacao
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, 'aberto'), ?, datetime('now', 'localtime'))
    ON CONFLICT(chave) DO UPDATE SET
      conversation_id = COALESCE(excluded.conversation_id, carrinhos.conversation_id),
      telefone = COALESCE(excluded.telefone, carrinhos.telefone),
      cliente = COALESCE(excluded.cliente, carrinhos.cliente),
      endereco = COALESCE(excluded.endereco, carrinhos.endereco),
      itens_json = excluded.itens_json,
      total_parcial = excluded.total_parcial,
      data_encomenda = CASE
        WHEN (carrinhos.status = 'convertido' OR carrinhos.fechado_pelo_consultor = 1) AND excluded.status = 'aberto' THEN excluded.data_encomenda
        ELSE COALESCE(excluded.data_encomenda, carrinhos.data_encomenda)
      END,
      retirada_ou_entrega = CASE
        WHEN (carrinhos.status = 'convertido' OR carrinhos.fechado_pelo_consultor = 1) AND excluded.status = 'aberto' THEN excluded.retirada_ou_entrega
        ELSE COALESCE(excluded.retirada_ou_entrega, carrinhos.retirada_ou_entrega)
      END,
      loja = CASE
        WHEN (carrinhos.status = 'convertido' OR carrinhos.fechado_pelo_consultor = 1) AND excluded.status = 'aberto' THEN excluded.loja
        ELSE COALESCE(excluded.loja, carrinhos.loja)
      END,
      periodo_entrega = CASE
        WHEN (carrinhos.status = 'convertido' OR carrinhos.fechado_pelo_consultor = 1) AND excluded.status = 'aberto' THEN excluded.periodo_entrega
        ELSE COALESCE(excluded.periodo_entrega, carrinhos.periodo_entrega)
      END,
      horario_entrega = CASE
        WHEN (carrinhos.status = 'convertido' OR carrinhos.fechado_pelo_consultor = 1) AND excluded.status = 'aberto' THEN excluded.horario_entrega
        ELSE COALESCE(excluded.horario_entrega, carrinhos.horario_entrega)
      END,
      canal = CASE
        WHEN (carrinhos.status = 'convertido' OR carrinhos.fechado_pelo_consultor = 1) AND excluded.status = 'aberto' THEN excluded.canal
        ELSE COALESCE(excluded.canal, carrinhos.canal)
      END,
      status = COALESCE(excluded.status, carrinhos.status),
      fechado_pelo_consultor = CASE
        WHEN excluded.fechado_pelo_consultor = 1 THEN 1
        WHEN excluded.status = 'aberto' THEN 0
        ELSE carrinhos.fechado_pelo_consultor
      END,
      ultima_atualizacao = datetime('now', 'localtime')
  `;

  return db.prepare(sql).bind(
    carrinho.chave,
    carrinho.conversation_id || null,
    carrinho.telefone || null,
    carrinho.cliente || null,
    carrinho.endereco || null,
    carrinho.itens_json,
    carrinho.total_parcial,
    carrinho.data_encomenda || null,
    formaDeEntrega(carrinho.retirada_ou_entrega),
    carrinho.loja || null,
    carrinho.periodo_entrega || null,
    carrinho.horario_entrega || null,
    carrinho.canal || null,
    carrinho.status || 'aberto',
    carrinho.fechado_pelo_consultor ? 1 : 0
  );
}

export async function salvarCarrinho(db: D1Database, carrinho: DadosCarrinho): Promise<void> {
  await stmtSalvarCarrinho(db, carrinho).run();
}

// Fecha automaticamente o carrinho via webhook do consultor (Chatvolt), mesmo que faltem dados/itens
export async function fecharCarrinhoPeloConsultor(
  db: D1Database,
  dados: {
    chave: string;
    conversation_id: string;
    cliente?: string;
    telefone?: string;
  }
): Promise<void> {
  await db.prepare(`
    INSERT INTO carrinhos (
      chave, conversation_id, telefone, cliente, itens_json, total_parcial,
      status, fechado_pelo_consultor, ultima_atualizacao
    ) VALUES (?, ?, ?, ?, '[]', 0.0, 'convertido', 1, datetime('now', 'localtime'))
    ON CONFLICT(chave) DO UPDATE SET
      conversation_id = COALESCE(excluded.conversation_id, carrinhos.conversation_id),
      telefone = COALESCE(NULLIF(carrinhos.telefone, ''), excluded.telefone),
      cliente = COALESCE(NULLIF(carrinhos.cliente, ''), excluded.cliente),
      status = 'convertido',
      fechado_pelo_consultor = 1,
      ultima_atualizacao = datetime('now', 'localtime')
  `).bind(
    dados.chave,
    dados.conversation_id,
    dados.telefone || null,
    dados.cliente || null
  ).run();
}

// Esvazia o carrinho e apaga os dados da encomenda e o canal. O upsert acima
// usa COALESCE (null mantém o valor antigo), por isso a limpeza tem SQL próprio.
export async function limparCarrinho(db: D1Database, chave: string): Promise<void> {
  await db.prepare(`
    UPDATE carrinhos SET
      itens_json = '[]', total_parcial = 0,
      data_encomenda = NULL, retirada_ou_entrega = NULL, loja = NULL,
      periodo_entrega = NULL, horario_entrega = NULL, canal = NULL,
      status = 'aberto', fechado_pelo_consultor = 0, ultima_atualizacao = datetime('now', 'localtime')
    WHERE chave = ?
  `).bind(chave).run();
}

export async function listarCarrinhos(
  db: D1Database,
  statusFiltro?: string
): Promise<Carrinho[]> {
  let sql = 'SELECT * FROM carrinhos ';
  const params: any[] = [];
  if (statusFiltro && statusFiltro !== 'todos') {
    sql += 'WHERE status = ? ';
    params.push(statusFiltro);
  }
  sql += 'ORDER BY ultima_atualizacao DESC LIMIT 100';

  const { results } = await db.prepare(sql).bind(...params).all<Carrinho>();
  return results || [];
}

export async function removerCarrinho(db: D1Database, chave: string): Promise<void> {
  await db.prepare('DELETE FROM carrinhos WHERE chave = ?').bind(chave).run();
}

// 4. PEDIDOS (KANBAN & FECHAMENTO)
export async function listarPedidos(
  db: D1Database,
  filtros: {
    status?: string;
    data?: string;
    loja?: string;
    tipo?: string;
    termo?: string;
  }
): Promise<Pedido[]> {
  let whereClauses: string[] = [];
  let params: any[] = [];

  if (filtros.status && filtros.status !== 'todos') {
    whereClauses.push('status = ?');
    params.push(filtros.status);
  }

  if (filtros.data) {
    const inicioDia = `${filtros.data} 00:00:00`;
    const fimDia = `${filtros.data} 23:59:59`;
    whereClauses.push('((data_hora BETWEEN ? AND ?) OR (data_encomenda BETWEEN ? AND ?))');
    params.push(inicioDia, fimDia, inicioDia, fimDia);
  }

  if (filtros.loja && filtros.loja !== 'todas') {
    whereClauses.push('loja = ?');
    params.push(filtros.loja);
  }

  if (filtros.tipo && filtros.tipo !== 'todos') {
    whereClauses.push('retirada_ou_entrega = ?');
    params.push(filtros.tipo);
  }

  if (filtros.termo) {
    whereClauses.push('(cliente LIKE ? OR telefone LIKE ? OR id_pedido LIKE ?)');
    params.push(`%${filtros.termo}%`, `%${filtros.termo}%`, `%${filtros.termo}%`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';
  const sql = `SELECT * FROM pedidos ${whereSql} ORDER BY data_hora DESC LIMIT 200`;

  const { results } = await db.prepare(sql).bind(...params).all<Pedido>();
  return results || [];
}

export async function buscarPedidoPorId(db: D1Database, id: string): Promise<Pedido | null> {
  return await db.prepare('SELECT * FROM pedidos WHERE id_pedido = ? LIMIT 1')
    .bind(id)
    .first<Pedido>();
}

// Forma única no banco: o chatbot manda "entrega"/"retirada" em minúsculo e o
// painel (Kanban, cupom, carrinhos) compara com "Entrega"/"Retirada"
export function formaDeEntrega(valor?: string | null): string | null {
  const v = normalizeText(String(valor || ''));
  if (v === 'entrega') return 'Entrega';
  if (v === 'retirada') return 'Retirada';
  return valor || null;
}

// O número tem só 4 dígitos por dia: sorteia de novo se já existe, senão o INSERT falha
export async function gerarIdPedidoLivre(db: D1Database): Promise<string> {
  for (let tentativa = 0; tentativa < 10; tentativa++) {
    const id = gerarIdPedido();
    if (!await db.prepare('SELECT 1 FROM pedidos WHERE id_pedido = ? LIMIT 1').bind(id).first()) return id;
  }
  throw new Error('Não foi possível gerar um número de pedido livre.');
}

export async function criarPedido(db: D1Database, pedido: Pedido): Promise<void> {
  const sql = `
    INSERT INTO pedidos (
      id_pedido, conversation_id, telefone, cliente, endereco, itens_lista,
      total_final, data_hora, status, data_encomenda, retirada_ou_entrega,
      periodo_entrega, horario_entrega, loja, observacoes, criado_por
    ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'), ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  await db.prepare(sql).bind(
    pedido.id_pedido,
    pedido.conversation_id || null,
    pedido.telefone,
    pedido.cliente,
    pedido.endereco || '',
    pedido.itens_lista,
    pedido.total_final,
    pedido.status || 'Aguardando Pagamento',
    pedido.data_encomenda || null,
    formaDeEntrega(pedido.retirada_ou_entrega) || 'Retirada',
    pedido.periodo_entrega || '',
    pedido.horario_entrega || '',
    pedido.loja || 'Loja Centro',
    pedido.observacoes || '',
    pedido.criado_por || 'Chatbot'
  ).run();
}

export async function atualizarStatusPedido(
  db: D1Database,
  id: string,
  novoStatus: OrderStatus
): Promise<void> {
  await db.prepare('UPDATE pedidos SET status = ? WHERE id_pedido = ?')
    .bind(novoStatus, id)
    .run();
}

export async function excluirPedido(db: D1Database, id: string): Promise<boolean> {
  const res = await db.prepare('DELETE FROM pedidos WHERE id_pedido = ?').bind(id).run();
  return (res.meta?.changes || 0) > 0;
}

// 5. CONFIGURAÇÕES & HORÁRIOS
let cacheConfiguracoesMemoria: { data: Record<string, string>; expiraEm: number } | null = null;

export function invalidarCacheConfiguracoes(): void {
  cacheConfiguracoesMemoria = null;
}

export async function obterConfiguracao(db: D1Database, chave: string): Promise<string | null> {
  const configs = await listarConfiguracoes(db);
  return configs[chave] || null;
}

export async function salvarConfiguracao(
  db: D1Database,
  chave: string,
  valor: string,
  descricao?: string
): Promise<void> {
  invalidarCacheConfiguracoes();
  await db.prepare(`
    INSERT INTO configuracoes (chave, valor, descricao) VALUES (?, ?, ?)
    ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, descricao = COALESCE(excluded.descricao, configuracoes.descricao)
  `).bind(chave, valor, descricao || '').run();
}

export async function listarConfiguracoes(db: D1Database): Promise<Record<string, string>> {
  const agora = Date.now();
  if (cacheConfiguracoesMemoria && cacheConfiguracoesMemoria.expiraEm > agora) {
    return cacheConfiguracoesMemoria.data;
  }

  const { results } = await db.prepare('SELECT chave, valor FROM configuracoes').all<{ chave: string; valor: string }>();
  const map: Record<string, string> = {};
  if (results) {
    for (const r of results) {
      map[r.chave] = r.valor;
    }
  }
  cacheConfiguracoesMemoria = { data: map, expiraEm: agora + 60000 }; // Cache em memória do Worker por 60 segundos
  return map;
}

// 6. CATÁLOGOS PDF (R2)
export async function listarCatalogosDB(db: D1Database): Promise<any[]> {
  const { results } = await db.prepare('SELECT * FROM catalogos_pdf ORDER BY canal ASC, titulo ASC').all();
  return results || [];
}

export async function criarCatalogoDB(
  db: D1Database,
  dados: {
    chave: string;
    titulo: string;
    canal: string;
    nome_arquivo?: string;
    google_drive_id?: string;
    link_download?: string;
    link_visualizacao?: string;
    r2_object_key?: string;
    url_publica: string;
    tamanho_bytes?: number;
    tamanho_formatado?: string;
  }
): Promise<void> {
  await db.prepare(`
    INSERT INTO catalogos_pdf (
      chave, titulo, canal, nome_arquivo, google_drive_id,
      link_download, link_visualizacao, r2_object_key,
      url_publica, tamanho_bytes, tamanho_formatado, atualizado_em
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'))
  `).bind(
    dados.chave,
    dados.titulo,
    dados.canal,
    dados.nome_arquivo || null,
    dados.google_drive_id || null,
    dados.link_download || dados.url_publica,
    dados.link_visualizacao || dados.url_publica,
    dados.r2_object_key || null,
    dados.url_publica,
    dados.tamanho_bytes || null,
    dados.tamanho_formatado || null
  ).run();
}

export async function editarCatalogoDB(
  db: D1Database,
  chave: string,
  dados: {
    titulo?: string;
    canal?: string;
    nome_arquivo?: string;
    google_drive_id?: string;
    link_download?: string;
    link_visualizacao?: string;
    r2_object_key?: string;
    url_publica?: string;
    tamanho_bytes?: number;
    tamanho_formatado?: string;
  }
): Promise<void> {
  await db.prepare(`
    UPDATE catalogos_pdf 
    SET titulo = COALESCE(?, titulo),
        canal = COALESCE(?, canal),
        nome_arquivo = COALESCE(?, nome_arquivo),
        google_drive_id = COALESCE(?, google_drive_id),
        link_download = COALESCE(?, link_download),
        link_visualizacao = COALESCE(?, link_visualizacao),
        r2_object_key = COALESCE(?, r2_object_key),
        url_publica = COALESCE(?, url_publica),
        tamanho_bytes = COALESCE(?, tamanho_bytes),
        tamanho_formatado = COALESCE(?, tamanho_formatado),
        atualizado_em = datetime('now', 'localtime')
    WHERE chave = ?
  `).bind(
    dados.titulo ?? null,
    dados.canal ?? null,
    dados.nome_arquivo ?? null,
    dados.google_drive_id ?? null,
    dados.link_download ?? null,
    dados.link_visualizacao ?? null,
    dados.r2_object_key ?? null,
    dados.url_publica ?? null,
    dados.tamanho_bytes ?? null,
    dados.tamanho_formatado ?? null,
    chave
  ).run();
}

export async function atualizarCatalogoArquivoDB(
  db: D1Database,
  chave: string,
  dados: {
    urlPublica: string;
    r2ObjectKey: string;
    tamanhoBytes: number;
    tamanhoFormatado: string;
    nomeArquivo: string;
  }
): Promise<void> {
  await db.prepare(`
    UPDATE catalogos_pdf 
    SET url_publica = ?,
        link_download = ?,
        link_visualizacao = CASE 
          WHEN link_visualizacao LIKE 'https://drive.google.com/%' THEN link_visualizacao 
          ELSE ? 
        END,
        r2_object_key = ?,
        nome_arquivo = ?,
        tamanho_bytes = ?,
        tamanho_formatado = ?,
        atualizado_em = datetime('now', 'localtime')
    WHERE chave = ?
  `).bind(
    dados.urlPublica,
    dados.urlPublica,
    dados.urlPublica,
    dados.r2ObjectKey,
    dados.nomeArquivo,
    dados.tamanhoBytes,
    dados.tamanhoFormatado,
    chave
  ).run();
}

export async function removerCatalogoDB(db: D1Database, chave: string): Promise<void> {
  await db.prepare('DELETE FROM catalogos_pdf WHERE chave = ?').bind(chave).run();
}

export async function atualizarCatalogoDB(
  db: D1Database,
  chave: string,
  urlPublica: string,
  r2ObjectKey: string,
  tamanhoBytes?: number
): Promise<void> {
  await db.prepare(`
    UPDATE catalogos_pdf 
    SET url_publica = ?, r2_object_key = ?, tamanho_bytes = COALESCE(?, tamanho_bytes), atualizado_em = datetime('now', 'localtime')
    WHERE chave = ?
  `).bind(urlPublica, r2ObjectKey, tamanhoBytes || null, chave).run();
}

export async function obterCatalogoPorChaveDB(db: D1Database, chave: string): Promise<any | null> {
  return await db.prepare('SELECT * FROM catalogos_pdf WHERE chave = ? LIMIT 1').bind(chave).first();
}

export async function buscarCatalogoFlexivelDB(db: D1Database, termo: string, canal?: string): Promise<any | null> {
  const t = termo.trim().toLowerCase();
  const c = (canal || 'Cliente').toLowerCase();

  // 1. Busca exata por chave
  let cat = await db.prepare('SELECT * FROM catalogos_pdf WHERE LOWER(chave) = ? LIMIT 1').bind(t).first();
  if (cat) return cat;

  // 2. Busca exata por nome de arquivo
  cat = await db.prepare('SELECT * FROM catalogos_pdf WHERE LOWER(nome_arquivo) = ? LIMIT 1').bind(t).first();
  if (cat) return cat;

  // 3. Busca combinando termo + canal
  const chaveComCanal = `${t}_${c}`;
  cat = await db.prepare('SELECT * FROM catalogos_pdf WHERE LOWER(chave) = ? LIMIT 1').bind(chaveComCanal).first();
  if (cat) return cat;

  // 4. Busca parcial no título ou nome do arquivo filtrando por canal
  cat = await db.prepare(`
    SELECT * FROM catalogos_pdf 
    WHERE LOWER(canal) = ? AND (LOWER(titulo) LIKE ? OR LOWER(nome_arquivo) LIKE ?)
    LIMIT 1
  `).bind(c, `%${t}%`, `%${t}%`).first();
  if (cat) return cat;

  // 5. Busca ampla sem canal
  cat = await db.prepare(`
    SELECT * FROM catalogos_pdf 
    WHERE LOWER(titulo) LIKE ? OR LOWER(nome_arquivo) LIKE ? OR LOWER(chave) LIKE ?
    LIMIT 1
  `).bind(`%${t}%`, `%${t}%`, `%${t}%`).first();

  return cat || null;
}

// 7. AUDITORIA
export async function registrarLogAuditoria(
  db: D1Database,
  usuarioId: string | null,
  acao: string,
  entidade: string,
  entidadeId: string | null,
  detalhes: string | null
): Promise<void> {
  try {
    await db.prepare(`
      INSERT INTO logs_auditoria (usuario_id, acao, entidade, entidade_id, detalhes, data_hora)
      VALUES (?, ?, ?, ?, ?, datetime('now', 'localtime'))
    `).bind(usuarioId, acao, entidade, entidadeId, detalhes).run();
  } catch (err) {
    console.error('Falha ao registrar log de auditoria:', err);
  }
}

// 8. BUSCA AUTOMÁTICA DE PREÇO DE PRODUTO
// Candidatos de produto para um nome digitado pelo cliente (ativos, do canal).
// Cada palavra precisa aparecer no nome (com variantes de plural/acento).
// NÃO escolhe o vencedor: quem chama decide e trata a ambiguidade.
export async function buscarCandidatosProduto(
  db: D1Database,
  nome: string,
  canal: string
): Promise<Produto[]> {
  const termoTratado = sanitizarTermoBusca(nome);
  const termoNorm = normalizeText(nome);
  const palavras = termoTratado
    .split(/\s+/)
    .map(p => p.trim())
    .filter(p => p.length > 0 && !STOP_WORDS.has(p));

  const whereClauses: string[] = ['canal = ?', 'ativo = 1'];
  const params: any[] = [canalGravado(canal)];

  if (palavras.length === 0) {
    whereClauses.push('(nome_normalizado LIKE ? OR LOWER(nome) LIKE ?)');
    params.push(`%${termoNorm}%`, `%${termoNorm}%`);
  } else {
    for (const palavra of palavras) {
      const variantes = gerarVariantesToken(palavra);
      whereClauses.push(`(${variantes.map(() => `${COLUNAS_NOME} LIKE ?`).join(' OR ')})`);
      params.push(...variantes.map(v => `%${v}%`));
    }
  }

  const { results } = await db.prepare(`
    SELECT * FROM produtos
    WHERE ${whereClauses.join(' AND ')}
    ORDER BY (CASE WHEN nome_normalizado = ? THEN 0 WHEN instr(nome_normalizado, ?) = 1 THEN 1 ELSE 2 END) ASC, id ASC
    LIMIT 40
  `).bind(...params, termoNorm, termoNorm).all<Produto>();
  return results || [];
}

// Cadastros ativos do canal cujo nome tem QUALQUER uma das palavras (para
// sugerir parecidos quando a busca por todas as palavras não acha nada)
export async function buscarProdutosPorAlgumaPalavra(db: D1Database, palavras: string[], canal: string): Promise<Produto[]> {
  if (palavras.length === 0) return [];
  const variantes = Array.from(new Set(palavras.flatMap(gerarVariantesToken)));
  const { results } = await db.prepare(`
    SELECT * FROM produtos
    WHERE canal = ? AND ativo = 1 AND (${variantes.map(() => `${COLUNAS_NOME} LIKE ?`).join(' OR ')})
    LIMIT 300
  `).bind(canalGravado(canal), ...variantes.map(v => `%${v}%`)).all<Produto>();
  return results || [];
}

// Todos os cadastros ativos do canal com um destes nomes normalizados
export async function listarProdutosPorNomes(db: D1Database, canal: string, nomesNormalizados: string[]): Promise<Produto[]> {
  if (nomesNormalizados.length === 0) return [];
  const { results } = await db.prepare(`
    SELECT * FROM produtos
    WHERE canal = ? AND ativo = 1 AND nome_normalizado IN (${nomesNormalizados.map(() => '?').join(', ')})
    ORDER BY id ASC
  `).bind(canalGravado(canal), ...nomesNormalizados).all<Produto>();
  return results || [];
}

// Cadastros ativos do canal num catálogo ("Salgados", "Doces"...): opções de uma categoria pedida
export async function listarProdutosDoCatalogo(db: D1Database, canal: string, catalogo: string): Promise<Produto[]> {
  const { results } = await db.prepare(`
    SELECT * FROM produtos
    WHERE canal = ? AND ativo = 1 AND LOWER(catalogo) = LOWER(?)
    ORDER BY classe ASC, nome ASC, id ASC
  `).bind(canalGravado(canal), catalogo).all<Produto>();
  return results || [];
}

// Produtos ativos do canal que pertencem a algum grupo_variacao (coluna da 0012)
export async function listarProdutosComGrupo(db: D1Database, canal: string): Promise<Produto[]> {
  const { results } = await db.prepare(`
    SELECT * FROM produtos
    WHERE canal = ? AND ativo = 1 AND grupo_variacao IS NOT NULL AND grupo_variacao != ''
    ORDER BY id ASC
  `).bind(canalGravado(canal)).all<Produto>();
  return results || [];
}

// 9. GESTÃO COMPLETA DE CLIENTES
export type { Cliente };


export function limparTelefone(tel: string): string {
  let limpo = (tel || '').replace(/\D/g, '');
  if (limpo.startsWith('55') && limpo.length >= 12) {
    limpo = limpo.slice(2);
  }
  return limpo;
}

export function extrairSufixo8(tel: string): string {
  const limpo = limparTelefone(tel);
  return limpo.slice(-8);
}

export async function buscarClientePorTelefone(db: D1Database, telefone: string): Promise<Cliente | null> {
  const sufixo8 = extrairSufixo8(telefone);
  const limpo = limparTelefone(telefone);

  if (!sufixo8) return null;

  // Só igualdades em colunas indexadas: um LIKE '%...' aqui lia a tabela inteira
  // a cada busca (o bot busca o cliente em quase toda chamada). telefone_sufixo8
  // já cobre "termina com os mesmos 8 dígitos".
  let cliente = await db.prepare(`
    SELECT * FROM clientes
    WHERE telefone_sufixo8 = ? OR telefone_clean = ?
    ORDER BY id ASC LIMIT 1
  `).bind(sufixo8, limpo).first<Cliente>();

  // Não achou no principal: procura nos telefones extras do cliente
  if (!cliente) {
    cliente = await db.prepare(`
      SELECT c.* FROM clientes_telefones t
      JOIN clientes c ON c.id = t.cliente_id
      WHERE t.telefone_sufixo8 = ?
      ORDER BY c.id ASC LIMIT 1
    `).bind(sufixo8).first<Cliente>();
  }

  if (cliente) {
    cliente.tipo_match = 'telefone';
  }

  return cliente;
}

export async function listarTelefonesExtras(db: D1Database, clienteIds: number[]): Promise<Record<number, string[]>> {
  const mapa: Record<number, string[]> = {};
  if (clienteIds.length === 0) return mapa;
  const placeholders = clienteIds.map(() => '?').join(',');
  const { results } = await db.prepare(`
    SELECT cliente_id, telefone FROM clientes_telefones
    WHERE cliente_id IN (${placeholders})
    ORDER BY id ASC
  `).bind(...clienteIds).all<{ cliente_id: number; telefone: string }>();
  for (const r of results || []) {
    (mapa[r.cliente_id] ||= []).push(r.telefone);
  }
  return mapa;
}

// Aceita array ou texto separado por vírgula, ponto e vírgula, barra ou quebra de linha
function paraListaTelefones(raw: any): string[] {
  const itens = Array.isArray(raw) ? raw : String(raw).split(/[,;\/|\n]+/);
  return itens.map(t => String(t || '').trim()).filter(Boolean);
}

export async function buscarClientePorNome(db: D1Database, termoNome: string): Promise<Cliente[]> {
  const norm = normalizeText(termoNome);
  const tokens = norm.split(/\s+/).filter(t => t.length > 1);
  if (tokens.length === 0) return [];

  const { results } = await db.prepare(`
    SELECT * FROM clientes WHERE LOWER(nome) LIKE ? LIMIT 50
  `).bind(`%${tokens[0]}%`).all<Cliente>();

  const matches = (results || []).filter(cli => {
    const nomeNorm = normalizeText(cli.nome);
    return tokens.every(tok => nomeNorm.includes(tok));
  });

  matches.forEach(cli => { cli.tipo_match = 'nome'; });
  return matches;
}

// Busca sem acento: o termo chega sem acento ("joao"), mas o cadastro tem ("JOÃO") e o LOWER
// do SQLite só mexe em A-Z. Tira os acentos da coluna na própria consulta (sem coluna nova).
const ACENTOS_SQL: Array<[string, string]> = [
  ['áàâãäÁÀÂÃÄ', 'a'], ['éèêëÉÈÊË', 'e'], ['íìîïÍÌÎÏ', 'i'], ['óòôõöÓÒÔÕÖ', 'o'],
  ['úùûüÚÙÛÜ', 'u'], ['çÇ', 'c'], ['ñÑ', 'n']
];
function semAcentoSql(coluna: string): string {
  let expr = `IFNULL(${coluna}, '')`;
  for (const [letras, base] of ACENTOS_SQL) {
    for (const letra of letras) expr = `REPLACE(${expr}, '${letra}', '${base}')`;
  }
  return `LOWER(${expr})`;
}

// PJ = tipo PJ, ou tipo vazio com CNPJ (mesma regra da tela: importados vieram sem tipo)
const CLIENTE_EH_PJ = `(UPPER(IFNULL(tipo_pessoa, '')) = 'PJ' OR (IFNULL(tipo_pessoa, '') = '' AND IFNULL(cnpj, '') != ''))`;
// cliente com pedido: telefone principal ou adicional igual (8 últimos dígitos) ao de algum pedido
const CLIENTE_COM_PEDIDO = `(telefone_sufixo8 IN (SELECT value FROM json_each(?)) OR id IN (SELECT cliente_id FROM clientes_telefones WHERE telefone_sufixo8 IN (SELECT value FROM json_each(?))))`;

async function sufixosComPedido(db: D1Database): Promise<string> {
  const { results } = await db.prepare(`SELECT telefone FROM pedidos WHERE telefone IS NOT NULL AND telefone != ''`)
    .all<{ telefone: string }>();
  return JSON.stringify(Array.from(new Set((results || []).map(p => extrairSufixo8(p.telefone)).filter(s => s.length === 8))));
}

export type FiltrosClientes = {
  termo?: string;
  limite?: number;
  offset?: number;
  tipo?: string;        // 'PF' | 'PJ'
  revenda?: string;     // 'sim' | 'nao'
  com_pedidos?: boolean;
};

export async function listarClientes(
  db: D1Database,
  filtros: FiltrosClientes = {},
  cache?: KVNamespace
): Promise<{ total: number; clientes: Cliente[] }> {
  let whereClauses: string[] = [];
  let params: any[] = [];

  if (filtros.termo) {
    const termoLimpo = normalizeText(filtros.termo);
    const telLimpo = limparTelefone(filtros.termo);
    const sufixo8 = extrairSufixo8(filtros.termo);
    const numLimpo = filtros.termo.replace(/\D/g, '');

    if (sufixo8.length >= 6) {
      whereClauses.push(`(telefone_sufixo8 LIKE ? OR telefone_clean LIKE ? OR ${semAcentoSql('nome')} LIKE ? OR cpf LIKE ? OR cnpj LIKE ? OR id IN (SELECT cliente_id FROM clientes_telefones WHERE telefone_sufixo8 LIKE ? OR telefone_clean LIKE ?))`);
      params.push(`%${sufixo8}%`, `%${telLimpo}%`, `%${termoLimpo}%`, `%${numLimpo}%`, `%${numLimpo}%`, `%${sufixo8}%`, `%${telLimpo}%`);
    } else {
      const doc = numLimpo ? ' OR cpf LIKE ? OR cnpj LIKE ?' : '';
      whereClauses.push(`(${['nome', 'endereco', 'cidade', 'razao_social', 'nome_fantasia'].map(c => `${semAcentoSql(c)} LIKE ?`).join(' OR ')}${doc})`);
      params.push(`%${termoLimpo}%`, `%${termoLimpo}%`, `%${termoLimpo}%`, `%${termoLimpo}%`, `%${termoLimpo}%`);
      if (numLimpo) params.push(`%${numLimpo}%`, `%${numLimpo}%`);
    }
  }

  const tipo = String(filtros.tipo || '').toUpperCase();
  if (tipo === 'PJ') whereClauses.push(CLIENTE_EH_PJ);
  if (tipo === 'PF') whereClauses.push(`NOT ${CLIENTE_EH_PJ}`);
  if (filtros.revenda === 'sim') whereClauses.push('revenda_aprovada = 1');
  if (filtros.revenda === 'nao') whereClauses.push('IFNULL(revenda_aprovada, 0) = 0');
  if (filtros.com_pedidos) {
    const sufixos = await sufixosComPedido(db);
    whereClauses.push(CLIENTE_COM_PEDIDO);
    params.push(sufixos, sufixos);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  // Sem filtro, o total (que lê a tabela inteira) vem do cache por 10 min
  const contar = async () => (await db.prepare(`SELECT COUNT(*) as total FROM clientes ${whereSql}`)
    .bind(...params)
    .first<{ total: number }>())?.total || 0;
  let total: number;
  const emCache = !whereSql && cache ? Number(await cache.get('clientes_total').catch(() => null)) : NaN;
  if (Number.isFinite(emCache) && emCache > 0) {
    total = emCache;
  } else {
    total = await contar();
    if (!whereSql && cache) await cache.put('clientes_total', String(total), { expirationTtl: 600 }).catch(() => {});
  }

  const limite = filtros.limite || 50;
  const offset = filtros.offset || 0;
  params.push(limite, offset);

  const querySql = `
    SELECT c.* FROM clientes c
    ${whereSql}
    ORDER BY c.atualizado_em DESC, c.id DESC
    LIMIT ? OFFSET ?
  `;

  const { results } = await db.prepare(querySql).bind(...params).all<Cliente>();
  const clientes = results || [];
  const extras = await listarTelefonesExtras(db, clientes.map(c => c.id));
  clientes.forEach(c => { c.telefones_extras = extras[c.id] || []; });
  await contarPedidosDosClientes(db, clientes);
  return { total, clientes };
}

// total_pedidos da página: uma leitura de pedidos para todos os clientes, pelos
// últimos 8 dígitos do telefone (principal e extras). Antes era uma subconsulta
// por cliente, que lia a tabela de pedidos inteira 100 vezes por página.
async function contarPedidosDosClientes(db: D1Database, clientes: Cliente[]): Promise<void> {
  if (clientes.length === 0) return;
  const donos = new Map<string, Set<number>>();
  for (const c of clientes) {
    c.total_pedidos = 0;
    const telefones = [c.telefone, ...(c.telefones_extras || [])];
    for (const sufixo of new Set(telefones.map(t => extrairSufixo8(t || '')).filter(s => s.length === 8))) {
      if (!donos.has(sufixo)) donos.set(sufixo, new Set());
      donos.get(sufixo)!.add(c.id);
    }
  }
  const { results } = await db.prepare(`SELECT telefone FROM pedidos WHERE telefone IS NOT NULL AND telefone != ''`)
    .all<{ telefone: string }>();
  const porId = new Map(clientes.map(c => [c.id, c]));
  for (const p of results || []) {
    for (const id of donos.get(extrairSufixo8(p.telefone)) || []) {
      porId.get(id)!.total_pedidos! += 1;
    }
  }
}

// Números dos cards da tela de clientes (todos os clientes, não só a página)
export async function resumoClientes(db: D1Database, cache?: KVNamespace): Promise<{ total: number; revendedores: number; compradores: number }> {
  let total = cache ? Number(await cache.get('clientes_total').catch(() => null)) : NaN;
  if (!Number.isFinite(total) || total <= 0) {
    total = (await db.prepare('SELECT COUNT(*) AS n FROM clientes').first<{ n: number }>())?.n || 0;
    if (cache) await cache.put('clientes_total', String(total), { expirationTtl: 600 }).catch(() => {});
  }
  const revendedores = (await db.prepare('SELECT COUNT(*) AS n FROM clientes WHERE revenda_aprovada = 1').first<{ n: number }>())?.n || 0;
  const sufixos = await sufixosComPedido(db);
  const compradores = (await db.prepare(`SELECT COUNT(*) AS n FROM clientes WHERE ${CLIENTE_COM_PEDIDO}`)
    .bind(sufixos, sufixos).first<{ n: number }>())?.n || 0;
  return { total, revendedores, compradores };
}

export type ConversaSemCadastro = {
  telefone: string;
  nome: string;
  canal: string;
  status: string;
  total: number;
  ultima_atualizacao: string;
  conversation_id: string | null;
};

// Quem montou carrinho ou fez pedido pelo WhatsApp nos últimos dias e não tem cadastro com
// esse número (nem como telefone adicional): foi atendido como Cliente mesmo se for revendedor.
export async function listarConversasSemCadastro(db: D1Database, dias = 30, limite = 100): Promise<ConversaSemCadastro[]> {
  const { results } = await db.prepare(`
    SELECT conversation_id, telefone, cliente, canal, status, total_parcial, ultima_atualizacao
    FROM carrinhos
    WHERE telefone IS NOT NULL AND telefone != ''
      AND ultima_atualizacao >= datetime('now', 'localtime', ?)
      AND (total_parcial > 0 OR status = 'convertido')
    ORDER BY ultima_atualizacao DESC
    LIMIT 2000
  `).bind(`-${Math.max(1, Math.min(dias, 365))} days`).all<any>();

  // um por número (o mais recente)
  const porSufixo = new Map<string, any>();
  for (const r of results || []) {
    const sufixo = extrairSufixo8(String(r.telefone));
    if (sufixo.length === 8 && !porSufixo.has(sufixo)) porSufixo.set(sufixo, r);
  }
  if (porSufixo.size === 0) return [];

  const lista = JSON.stringify(Array.from(porSufixo.keys()));
  const { results: cadastrados } = await db.prepare(`
    SELECT telefone_sufixo8 AS s FROM clientes WHERE telefone_sufixo8 IN (SELECT value FROM json_each(?))
    UNION
    SELECT telefone_sufixo8 AS s FROM clientes_telefones WHERE telefone_sufixo8 IN (SELECT value FROM json_each(?))
  `).bind(lista, lista).all<{ s: string }>();
  const comCadastro = new Set((cadastrados || []).map(r => r.s));

  return Array.from(porSufixo.entries())
    .filter(([sufixo]) => !comCadastro.has(sufixo))
    .slice(0, limite)
    .map(([, r]) => ({
      telefone: limparTelefone(String(r.telefone)),
      nome: String(r.cliente || '').trim(),
      canal: String(r.canal || 'Cliente'),
      status: String(r.status || ''),
      total: Number(r.total_parcial) || 0,
      ultima_atualizacao: String(r.ultima_atualizacao || ''),
      conversation_id: r.conversation_id || null
    }));
}

// --- cadastro com CEP: constantes e funções auxiliares ---
export const UF_PARA_ESTADO: Record<string, string> = {
  AC: 'Acre', AL: 'Alagoas', AP: 'Amapá', AM: 'Amazonas', BA: 'Bahia',
  CE: 'Ceará', DF: 'Distrito Federal', ES: 'Espírito Santo', GO: 'Goiás',
  MA: 'Maranhão', MT: 'Mato Grosso', MS: 'Mato Grosso do Sul', MG: 'Minas Gerais',
  PA: 'Pará', PB: 'Paraíba', PR: 'Paraná', PE: 'Pernambuco', PI: 'Piauí',
  RJ: 'Rio de Janeiro', RN: 'Rio Grande do Norte', RS: 'Rio Grande do Sul',
  RO: 'Rondônia', RR: 'Roraima', SC: 'Santa Catarina', SP: 'São Paulo',
  SE: 'Sergipe', TO: 'Tocantins'
};

export function validarDataNascimento(dataRaw: string): { valida: boolean; erro?: string } {
  if (!dataRaw) return { valida: false, erro: 'Data de nascimento é obrigatória para Pessoa Física.' };
  
  let y = 0, m = 0, d = 0;
  const limpo = dataRaw.trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(limpo)) {
    const partes = limpo.split('-').map(Number);
    y = partes[0]; m = partes[1]; d = partes[2];
  } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(limpo)) {
    const partes = limpo.split('/').map(Number);
    d = partes[0]; m = partes[1]; y = partes[2];
  } else {
    return { valida: false, erro: 'Data de nascimento em formato inválido. Use AAAA-MM-DD ou DD/MM/AAAA.' };
  }

  const data = new Date(y, m - 1, d);
  if (isNaN(data.getTime()) || data.getFullYear() !== y || data.getMonth() !== m - 1 || data.getDate() !== d) {
    return { valida: false, erro: 'Data de nascimento inexistente no calendário.' };
  }

  const hoje = new Date();
  if (data > hoje) {
    return { valida: false, erro: 'Data de nascimento não pode ser no futuro.' };
  }

  const idade = hoje.getFullYear() - y - (hoje < new Date(hoje.getFullYear(), m - 1, d) ? 1 : 0);
  if (idade > 125) {
    return { valida: false, erro: 'Idade informada inválida (superior a 125 anos).' };
  }

  return { valida: true };
}

export function validarTelefoneBR(telRaw: string): boolean {
  const limpo = limparTelefone(telRaw);
  if (limpo.length !== 10 && limpo.length !== 11) return false;
  const ddd = parseInt(limpo.substring(0, 2), 10);
  if (ddd < 11 || ddd > 99) return false;
  return true;
}

export function validarCPF(cpfRaw: string): boolean {
  const cpf = (cpfRaw || '').replace(/\D/g, '');
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  let soma = 0;
  for (let i = 0; i < 9; i++) soma += parseInt(cpf[i]) * (10 - i);
  let resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(cpf[9])) return false;
  soma = 0;
  for (let i = 0; i < 10; i++) soma += parseInt(cpf[i]) * (11 - i);
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(cpf[10])) return false;
  return true;
}

export function validarCNPJ(cnpjRaw: string): boolean {
  const cnpj = (cnpjRaw || '').replace(/\D/g, '');
  if (cnpj.length !== 14 || /^(\d)\1{13}$/.test(cnpj)) return false;
  let tamanho = cnpj.length - 2;
  let numeros = cnpj.substring(0, tamanho);
  const digitos = cnpj.substring(tamanho);
  let soma = 0;
  let pos = tamanho - 7;
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
    if (pos < 2) pos = 9;
  }
  let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  if (resultado !== parseInt(digitos.charAt(0))) return false;
  tamanho++;
  numeros = cnpj.substring(0, tamanho);
  soma = 0;
  pos = tamanho - 7;
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
    if (pos < 2) pos = 9;
  }
  resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  if (resultado !== parseInt(digitos.charAt(1))) return false;
  return true;
}

export function validarEmail(emailRaw: string): boolean {
  const email = (emailRaw || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function montarEnderecoCompleto(d: any): string {
  const partes: string[] = [];
  let linha1 = d.logradouro || '';
  if (d.numero) linha1 += (linha1 ? ', ' : '') + d.numero;
  if (linha1) partes.push(linha1);
  if (d.complemento) partes.push(d.complemento);
  if (d.edificio) partes.push(`Edifício ${d.edificio}`);
  if (d.apartamento) partes.push(`Apto ${d.apartamento}`);
  if (d.bloco) partes.push(`Bloco ${d.bloco}`);
  if (d.bairro) partes.push(d.bairro);
  const cidadeUf = [d.cidade, d.uf].filter(Boolean).join('/');
  if (cidadeUf) partes.push(cidadeUf);
  if (d.cep) partes.push(`CEP ${d.cep}`);
  return partes.join(' - ');
}

// Provedores de CEP consultados em ordem. O primeiro que responder decide (achou ou
// "não existe"); só passa pro próximo se ele falhar (fora do ar, bloqueio, timeout).
// O ViaCEP às vezes recusa requisições vindas da Cloudflare. Os outros não servem de
// "segunda opinião": eles devolvem endereço aproximado pra CEP que não existe.
const CEP_TIMEOUT_MS = 4000;
const PROVEDORES_CEP: Array<{
  url: (cep: string) => string;
  // HTTP 404 significa "CEP não existe" nesse provedor (no ViaCEP não: lá vem { erro: true })
  status404NaoExiste: boolean;
  // true = o provedor respondeu de forma explícita que o CEP não existe
  naoExiste: (d: any) => boolean;
  // null = resposta em formato inesperado (trata como falha do provedor)
  mapear: (d: any) => { logradouro: string; bairro: string; cidade: string; uf: string } | null;
}> = [
  {
    // ViaCEP
    url: cep => `https://viacep.com.br/ws/${cep}/json/`,
    status404NaoExiste: false,
    naoExiste: d => !!d?.erro,
    mapear: d => (d?.uf ? { logradouro: d.logradouro || '', bairro: d.bairro || '', cidade: d.localidade || '', uf: d.uf } : null)
  },
  {
    // BrasilAPI
    url: cep => `https://brasilapi.com.br/api/cep/v1/${cep}`,
    status404NaoExiste: true,
    naoExiste: () => false,
    mapear: d => (d?.state ? { logradouro: d.street || '', bairro: d.neighborhood || '', cidade: d.city || '', uf: d.state } : null)
  },
  {
    // OpenCEP
    url: cep => `https://opencep.com/v1/${cep}`,
    status404NaoExiste: true,
    naoExiste: d => !!d?.error,
    mapear: d => (d?.uf ? { logradouro: d.logradouro || '', bairro: d.bairro || '', cidade: d.localidade || '', uf: d.uf } : null)
  }
];

export async function buscarEnderecoPorCep(cepRaw: string): Promise<
  | { ok: true; endereco: { cep: string; logradouro: string; bairro: string; cidade: string; uf: string; estado: string } }
  | { ok: false; motivo: 'CEP_NAO_ENCONTRADO' | 'CEP_API_INDISPONIVEL' }
> {
  const cep = (cepRaw || '').replace(/\D/g, '');
  if (cep.length !== 8) {
    return { ok: false, motivo: 'CEP_NAO_ENCONTRADO' };
  }

  for (const provedor of PROVEDORES_CEP) {
    let resp: Response;
    try {
      resp = await fetch(provedor.url(cep), {
        headers: { 'Accept': 'application/json', 'User-Agent': 'CasaDoDoce/1.0' },
        signal: AbortSignal.timeout(CEP_TIMEOUT_MS)
      });
    } catch {
      continue;
    }

    if (resp.status === 404 && provedor.status404NaoExiste) {
      return { ok: false, motivo: 'CEP_NAO_ENCONTRADO' };
    }
    if (!resp.ok) continue;

    let data: any;
    try {
      data = await resp.json();
    } catch {
      continue;
    }

    if (provedor.naoExiste(data)) {
      return { ok: false, motivo: 'CEP_NAO_ENCONTRADO' };
    }
    const end = provedor.mapear(data);
    if (!end) continue;

    const uf = String(end.uf).toUpperCase();
    return {
      ok: true,
      endereco: {
        cep,
        logradouro: end.logradouro,
        bairro: end.bairro,
        cidade: end.cidade,
        uf,
        estado: UF_PARA_ESTADO[uf] || uf
      }
    };
  }

  // Nenhum provedor conseguiu responder
  return { ok: false, motivo: 'CEP_API_INDISPONIVEL' };
}
// --- fim das funções auxiliares novas ---

export async function buscarClientePorDocumento(db: D1Database, documentoLimpo: string): Promise<Cliente | null> {
  if (!documentoLimpo) return null;
  return await db.prepare(`
    SELECT * FROM clientes WHERE cpf = ? OR cnpj = ? OR documento = ? LIMIT 1
  `).bind(documentoLimpo, documentoLimpo, documentoLimpo).first<Cliente>();
}

export async function buscarClientePorId(db: D1Database, id: number): Promise<Cliente | null> {
  return await db.prepare('SELECT * FROM clientes WHERE id = ? LIMIT 1').bind(id).first<Cliente>();
}

// Aprovação comercial para o canal Revenda (independe de PF/PJ). Na revogação
// a data e o responsável passam a ser os da revogação.
export async function definirRevendaAprovada(
  db: D1Database,
  id: number,
  aprovada: boolean,
  usuarioId: string | null,
  observacao: string
): Promise<Cliente | null> {
  await db.prepare(`
    UPDATE clientes SET
      revenda_aprovada = ?, revenda_aprovada_em = datetime('now', 'localtime'),
      revenda_aprovada_por = ?, revenda_observacao = ?,
      atualizado_em = datetime('now', 'localtime')
    WHERE id = ?
  `).bind(aprovada ? 1 : 0, usuarioId, observacao || null, id).run();
  return await buscarClientePorId(db, id);
}

// Guarda a conversa do Chatvolt em que o cliente foi atendido por último
export async function registrarConversaCliente(db: D1Database, id: number, conversationId: string): Promise<void> {
  try {
    await db.prepare('UPDATE clientes SET ultima_conversa_id = ? WHERE id = ?').bind(conversationId, id).run();
  } catch (err) {
    console.error('Falha ao registrar a conversa do cliente:', err);
  }
}

export async function salvarOuAtualizarCliente(
  db: D1Database,
  dados: {
    id?: number;
    nome: string;
    telefone: string;
    endereco?: string;
    tipo_pessoa?: string;
    razao_social?: string;
    nome_fantasia?: string;
    documento?: string;
    cpf?: string;
    cnpj?: string;
    data_nascimento?: string;
    email?: string;
    cep?: string;
    logradouro?: string;
    numero?: string;
    complemento?: string;
    bairro?: string;
    cidade?: string;
    estado?: string;
    uf?: string;
    edificio?: string;
    apartamento?: string;
    bloco?: string;
    // Se vier (mesmo vazio), substitui a lista de telefones extras. Se não vier, mantém a atual.
    telefones_extras?: string[] | string | null;
    // true = cadastro feito sem validar o CEP, equipe precisa completar o endereço.
    // Se não vier: zera quando um logradouro é informado, senão mantém o atual.
    endereco_pendente?: boolean;
  }
): Promise<{ cliente: Cliente; criado: boolean; atualizado: boolean; telefone_vinculado?: boolean }> {
  // Ajuste de nome para PJ quando não fornecido explicitamente
  let nomeFinal = (dados.nome || '').trim();
  const razaoSocialFinal = (dados.razao_social || '').trim();
  const nomeFantasiaFinal = (dados.nome_fantasia || '').trim();
  if (!nomeFinal && (razaoSocialFinal || nomeFantasiaFinal)) {
    nomeFinal = razaoSocialFinal || nomeFantasiaFinal;
  }

  if (!nomeFinal) {
    throw new Error('Nome ou Razão Social é obrigatório.');
  }

  if (!dados.telefone || !dados.telefone.trim()) {
    throw new Error('Telefone é obrigatório.');
  }

  if (!validarTelefoneBR(dados.telefone)) {
    throw new Error('Telefone inválido. Informe um número com DDD válido (10 ou 11 dígitos).');
  }

  const telLimpo = limparTelefone(dados.telefone);
  const sufixo8 = extrairSufixo8(dados.telefone);
  const cpfLimpo = (dados.cpf || '').replace(/\D/g, '');
  const cnpjLimpo = (dados.cnpj || '').replace(/\D/g, '');
  const documentoLimpo = (dados.documento || '').replace(/\D/g, '') || cpfLimpo || cnpjLimpo;
  const cepLimpo = (dados.cep || '').replace(/\D/g, '');
  // tipo só vem do que foi informado agora (ou do CNPJ); senão o cadastro mantém o que tinha
  const tipoInformado = (dados.tipo_pessoa || (cnpjLimpo ? 'PJ' : '')).toUpperCase();
  const tipoPessoa = tipoInformado || 'PF';

  // Validação de PF
  if (tipoPessoa === 'PF') {
    if (cpfLimpo) {
      if (!validarCPF(cpfLimpo)) {
        throw new Error('CPF informado é inválido.');
      }
    }
    // Data de nascimento obrigatória para PF
    if (dados.data_nascimento) {
      const valData = validarDataNascimento(dados.data_nascimento);
      if (!valData.valida) {
        throw new Error(valData.erro);
      }
    }
  }

  // Validação de PJ
  if (tipoPessoa === 'PJ') {
    if (cnpjLimpo) {
      if (!validarCNPJ(cnpjLimpo)) {
        throw new Error('CNPJ informado é inválido.');
      }
    }
  }

  // Validação de E-mail se informado
  if (dados.email && dados.email.trim() && !validarEmail(dados.email)) {
    throw new Error('E-mail informado é inválido.');
  }

  const enderecoFinal = dados.endereco && dados.endereco.trim() ? dados.endereco.trim() : montarEnderecoCompleto({ ...dados, cep: cepLimpo });

  let existente: Cliente | null = null;
  if (dados.id) {
    existente = await db.prepare('SELECT * FROM clientes WHERE id = ? LIMIT 1').bind(dados.id).first<Cliente>();
  }
  if (!existente && sufixo8) {
    existente = await buscarClientePorTelefone(db, dados.telefone);
  }
  if (!existente && documentoLimpo) {
    existente = await buscarClientePorDocumento(db, documentoLimpo);
    // Cliente já cadastrado falando de outro número: o número novo vira telefone
    // extra dele e o cadastro fica como está (nome, telefone principal e dados)
    if (existente && sufixo8 && sufixo8 !== existente.telefone_sufixo8) {
      await db.prepare('INSERT INTO clientes_telefones (cliente_id, telefone, telefone_clean, telefone_sufixo8) VALUES (?, ?, ?, ?)')
        .bind(existente.id, dados.telefone.trim(), telLimpo, sufixo8).run();
      return { cliente: existente, criado: false, atualizado: false, telefone_vinculado: true };
    }
  }

  const currentId = existente ? existente.id : (dados.id || 0);

  const enderecoPendente = dados.endereco_pendente !== undefined
    ? (dados.endereco_pendente ? 1 : 0)
    : ((dados.logradouro || '').trim() ? 0 : (existente?.endereco_pendente ? 1 : 0));

  // Validação de duplicidade de CPF
  if (cpfLimpo) {
    const duplCpf = await db.prepare('SELECT id, nome FROM clientes WHERE cpf = ? AND id != ? LIMIT 1')
      .bind(cpfLimpo, currentId).first<any>();
    if (duplCpf) {
      throw new Error(`CPF já cadastrado para o cliente #${duplCpf.id} (${duplCpf.nome}).`);
    }
  }

  // Validação de duplicidade de CNPJ
  if (cnpjLimpo) {
    const duplCnpj = await db.prepare('SELECT id, nome, razao_social FROM clientes WHERE cnpj = ? AND id != ? LIMIT 1')
      .bind(cnpjLimpo, currentId).first<any>();
    if (duplCnpj) {
      throw new Error(`CNPJ já cadastrado para o cliente #${duplCnpj.id} (${duplCnpj.razao_social || duplCnpj.nome}).`);
    }
  }

  // Telefones extras: valida todos antes de gravar qualquer coisa
  let extras: { telefone: string; clean: string; sufixo8: string }[] | null = null;
  if (dados.telefones_extras !== undefined && dados.telefones_extras !== null) {
    extras = [];
    const vistos = new Set<string>([sufixo8]);
    for (const tel of paraListaTelefones(dados.telefones_extras)) {
      if (!validarTelefoneBR(tel)) {
        throw new Error(`Telefone extra inválido: ${tel}. Informe um número com DDD válido (10 ou 11 dígitos).`);
      }
      const suf = extrairSufixo8(tel);
      if (vistos.has(suf)) continue;
      vistos.add(suf);
      const dono = await buscarClientePorTelefone(db, tel);
      if (dono && dono.id !== currentId) {
        throw new Error(`Telefone ${tel} já pertence ao cliente #${dono.id} (${dono.nome}).`);
      }
      extras.push({ telefone: tel, clean: limparTelefone(tel), sufixo8: suf });
    }
  }

  const gravarExtras = async (clienteId: number) => {
    if (extras === null) return;
    await db.batch([
      db.prepare('DELETE FROM clientes_telefones WHERE cliente_id = ?').bind(clienteId),
      ...extras.map(e =>
        db.prepare('INSERT INTO clientes_telefones (cliente_id, telefone, telefone_clean, telefone_sufixo8) VALUES (?, ?, ?, ?)')
          .bind(clienteId, e.telefone, e.clean, e.sufixo8)
      )
    ]);
  };

  // Validação de obrigatoriedade de nascimento se PF novo ou existente sem data
  if ((tipoInformado || existente?.tipo_pessoa || 'PF').toUpperCase() === 'PF') {
    const nascimentoFinal = (dados.data_nascimento !== undefined && dados.data_nascimento !== null && String(dados.data_nascimento).trim() !== '')
      ? String(dados.data_nascimento).trim()
      : (existente?.data_nascimento || '');
    if (!nascimentoFinal) {
      throw new Error('Data de nascimento é obrigatória para Pessoa Física (PF).');
    }
  }

  const manter = (novo: any, atual: any) => {
    const n = novo === undefined || novo === null ? '' : String(novo).trim();
    return n !== '' ? n : (atual || '');
  };

  if (existente) {
    const campos = {
      nome: manter(nomeFinal, existente.nome),
      telefone: dados.telefone ? dados.telefone.trim() : existente.telefone,
      telefone_clean: telLimpo || existente.telefone_clean,
      telefone_sufixo8: sufixo8 || existente.telefone_sufixo8,
      endereco: manter(enderecoFinal, existente.endereco),
      tipo_pessoa: tipoInformado || existente.tipo_pessoa || 'PF',
      razao_social: manter(razaoSocialFinal, existente.razao_social),
      nome_fantasia: manter(nomeFantasiaFinal, existente.nome_fantasia),
      documento: manter(documentoLimpo, existente.documento),
      cpf: manter(cpfLimpo, existente.cpf),
      cnpj: manter(cnpjLimpo, existente.cnpj),
      data_nascimento: manter(dados.data_nascimento, existente.data_nascimento),
      email: manter(dados.email, existente.email),
      cep: manter(cepLimpo, existente.cep),
      logradouro: manter(dados.logradouro, existente.logradouro),
      numero: manter(dados.numero, existente.numero),
      complemento: manter(dados.complemento, existente.complemento),
      bairro: manter(dados.bairro, existente.bairro),
      cidade: manter(dados.cidade, existente.cidade),
      estado: manter(dados.estado, existente.estado),
      uf: manter(dados.uf, existente.uf),
      edificio: manter(dados.edificio, existente.edificio),
      apartamento: manter(dados.apartamento, existente.apartamento),
      bloco: manter(dados.bloco, existente.bloco)
    };

    await db.prepare(`
      UPDATE clientes SET
        nome = ?, telefone = ?, telefone_clean = ?, telefone_sufixo8 = ?, endereco = ?,
        tipo_pessoa = ?, razao_social = ?, nome_fantasia = ?, documento = ?, cpf = ?, cnpj = ?,
        data_nascimento = ?, email = ?, cep = ?, logradouro = ?, numero = ?, complemento = ?,
        bairro = ?, cidade = ?, estado = ?, uf = ?, edificio = ?, apartamento = ?, bloco = ?,
        endereco_pendente = ?,
        atualizado_em = datetime('now', 'localtime')
      WHERE id = ?
    `).bind(
      campos.nome, campos.telefone, campos.telefone_clean, campos.telefone_sufixo8, campos.endereco,
      campos.tipo_pessoa, campos.razao_social, campos.nome_fantasia, campos.documento, campos.cpf, campos.cnpj,
      campos.data_nascimento, campos.email, campos.cep, campos.logradouro, campos.numero, campos.complemento,
      campos.bairro, campos.cidade, campos.estado, campos.uf, campos.edificio, campos.apartamento, campos.bloco,
      enderecoPendente,
      existente.id
    ).run();
    await gravarExtras(existente.id);

    const atualizado = await db.prepare('SELECT * FROM clientes WHERE id = ? LIMIT 1').bind(existente.id).first<Cliente>();
    return { cliente: atualizado!, criado: false, atualizado: true };
  } else {
    let novoId = dados.id;
    if (!novoId) {
      const maxRes = await db.prepare('SELECT MAX(id) as max_id FROM clientes').first<{ max_id: number }>();
      novoId = Math.max(17124, maxRes?.max_id || 0) + 1;
    }

    await db.prepare(`
      INSERT INTO clientes (
        id, nome, telefone, telefone_clean, telefone_sufixo8, endereco,
        tipo_pessoa, razao_social, nome_fantasia, documento, cpf, cnpj,
        data_nascimento, email, cep, logradouro, numero, complemento,
        bairro, cidade, estado, uf, edificio, apartamento, bloco,
        endereco_pendente, criado_em, atualizado_em
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now','localtime'), datetime('now','localtime'))
    `).bind(
      novoId, nomeFinal, dados.telefone.trim(), telLimpo, sufixo8, enderecoFinal,
      tipoPessoa, razaoSocialFinal, nomeFantasiaFinal, documentoLimpo, cpfLimpo, cnpjLimpo,
      dados.data_nascimento || '', dados.email || '', cepLimpo, dados.logradouro || '', dados.numero || '', dados.complemento || '',
      dados.bairro || '', dados.cidade || '', dados.estado || '', dados.uf || '', dados.edificio || '', dados.apartamento || '', dados.bloco || '',
      enderecoPendente
    ).run();
    await gravarExtras(novoId);

    const criado = await db.prepare('SELECT * FROM clientes WHERE id = ? LIMIT 1').bind(novoId).first<Cliente>();
    return { cliente: criado!, criado: true, atualizado: false };
  }
}

export async function excluirCliente(db: D1Database, id: number): Promise<boolean> {
  await db.prepare('DELETE FROM clientes_telefones WHERE cliente_id = ?').bind(id).run();
  const res = await db.prepare('DELETE FROM clientes WHERE id = ?').bind(id).run();
  return (res.meta?.changes || 0) > 0;
}


