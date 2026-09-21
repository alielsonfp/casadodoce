import { Carrinho, ItemCarrinho, OrderStatus, Pedido, Produto, Usuario } from './types.js';
import { normalizeText, parsePreco } from './business.js';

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
const STOP_WORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'com', 'e', 'em', 'para', 'c', 'ao', 'a', 'o']);

const SYNONYM_MAP: Record<string, string> = {
  'martha': 'marta',
  'banoffee': 'banoff',
  'banofe': 'banoff',
  'ovomaltine': 'ovo maltine',
  'estrogonofe': 'strogonoff'
};

function sanitizarTermoBusca(termo: string): string {
  let limpo = normalizeText(termo);

  for (const [chave, valor] of Object.entries(SYNONYM_MAP)) {
    const reg = new RegExp(`\\b${chave}\\b`, 'gi');
    limpo = limpo.replace(reg, valor);
  }

  return limpo;
}

function singularizarToken(token: string): string {
  if (token.endsWith('oes')) return token.slice(0, -3) + 'ao';
  if (token.endsWith('ns')) return token.slice(0, -2) + 'm';
  if (token.endsWith('es') && token.length > 4) return token.slice(0, -2);
  if (token.endsWith('s') && !token.endsWith('ss') && token.length > 3) return token.slice(0, -1);
  return token;
}

/**
 * Gera variantes cirúrgicas para busca em SQLite sem explodir em falsos positivos.
 * Evita substituir todas as vogais por wildcard '_' (o que causava falso positivo como 'camarao' -> 'maracuja').
 */
function gerarVariantesToken(token: string): string[] {
  const variantes = new Set<string>();
  const base = token.toLowerCase();
  variantes.add(base);

  const sing = singularizarToken(base);
  variantes.add(sing);

  // Equivalências numéricas pontuais
  if (base === '4' || sing === '4') variantes.add('quatro');
  if (base === 'quatro' || sing === 'quatro') variantes.add('4');
  if (base === '2' || sing === '2') variantes.add('dois');
  if (base === 'dois' || sing === 'dois') variantes.add('2');

  for (const t of [base, sing]) {
    // 1. Terminação 'ao' -> '_o' (ex: limao -> lim_o, camarao -> camar_o, requeijao -> requeij_o, empadao -> empad_o)
    if (t.endsWith('ao') && t.length > 2) {
      variantes.add(t.slice(0, -2) + '_o');
    }

    // 2. Cedilha: 'c' seguido de a/o/u -> '_a', '_o', '_u' (ex: pacoca -> pa_oca, acucar -> a_ucar)
    if (t.includes('c')) {
      const comCedilha = t.replace(/c(?=[aou])/g, '_');
      if (comCedilha !== t) {
        variantes.add(comCedilha);
      }
    }

    // 3. Casos de palavras curtas ou com múltiplos acentos
    if (t === 'maca') {
      variantes.add('ma_a');
      variantes.add('ma__');
    }

    // 4. Acento final: palavras que terminam em a, e, o (ex: alema -> alem_, cafe -> caf_, bento -> bent_, maracuja -> maracuj_)
    // Importante: palavras terminadas em 'ao' já são tratadas na Regra 1 (_o); não devem virar 'empada_' ou 'camara_'
    if (t.length >= 4 && !t.endsWith('ao') && (t.endsWith('a') || t.endsWith('e') || t.endsWith('o'))) {
      variantes.add(t.slice(0, -1) + '_');
    }

    // 5. Acento específico no meio de palavras conhecidas
    if (t === 'siria') variantes.add('s_ria');
    if (t === 'prestigio') variantes.add('prest_gio');
    if (t === 'delicia') variantes.add('del_cia');
    if (t === 'andre') variantes.add('andr_');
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
    whereClauses.push('LOWER(canal) = LOWER(?)');
    params.push(filtros.canal);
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
    const palavras = termoTratado
      .split(/\s+/)
      .map(p => p.trim())
      .filter(p => p.length > 0 && !STOP_WORDS.has(p));

    if (palavras.length === 0) {
      const limpo = normalizeText(filtros.termo);
      whereClauses.push('(LOWER(nome) LIKE ? OR LOWER(classe) LIKE ? OR LOWER(recheio) LIKE ?)');
      params.push(`%${limpo}%`, `%${limpo}%`, `%${limpo}%`);
    } else {
      for (const palavra of palavras) {
        const variantes = gerarVariantesToken(palavra);
        const orClauses: string[] = [];
        for (const v of variantes) {
          orClauses.push('LOWER(nome) LIKE ? OR LOWER(recheio) LIKE ? OR LOWER(classe) LIKE ?');
          params.push(`%${v}%`, `%${v}%`, `%${v}%`);
        }
        whereClauses.push(`(${orClauses.join(' OR ')})`);
      }

      // Relevância: priorizar itens cujo nome contém a busca ou palavras-chave com acentos/variantes
      const primeiroToken = palavras[0];
      const variantesPrimeiro = gerarVariantesToken(primeiroToken);
      const orPrimeiro = variantesPrimeiro.map(() => 'LOWER(nome) LIKE ?').join(' OR ');

      let condicaoComposta = orPrimeiro;
      let paramsComposta = variantesPrimeiro.map(v => `%${v}%`);

      if (palavras.length > 1) {
        const condicoesPalavras = palavras.map(p => {
          const vars = gerarVariantesToken(p);
          return `(${vars.map(() => 'LOWER(nome) LIKE ?').join(' OR ')})`;
        }).join(' AND ');

        const paramsPalavras: string[] = [];
        for (const p of palavras) {
          const vars = gerarVariantesToken(p);
          paramsPalavras.push(...vars.map(v => `%${v}%`));
        }

        condicaoComposta = `${condicoesPalavras} OR (${orPrimeiro})`;
        paramsComposta = [...paramsPalavras, ...variantesPrimeiro.map(v => `%${v}%`)];
      }

      orderByRelevance = `
        ORDER BY 
          (CASE 
            WHEN LOWER(nome) = ? THEN 0
            WHEN LOWER(nome) LIKE ? THEN 1
            WHEN (${condicaoComposta}) THEN 2
            WHEN LOWER(recheio) LIKE ? THEN 3
            ELSE 4 
          END) ASC,
          catalogo ASC, classe ASC, nome ASC, tamanho ASC
      `;
      orderParams.push(
        termoTratado.toLowerCase(),
        `%${termoTratado.toLowerCase()}%`,
        ...paramsComposta,
        `%${termoTratado.toLowerCase()}%`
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

export async function atualizarProduto(
  db: D1Database,
  id: number,
  dados: { preco?: string; preco_numerico?: number; ativo?: number; sob_consulta?: number }
): Promise<Produto | null> {
  const sets: string[] = ["atualizado_em = datetime('now', 'localtime')"];
  const params: any[] = [];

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

  params.push(id);
  await db.prepare(`UPDATE produtos SET ${sets.join(', ')} WHERE id = ?`)
    .bind(...params)
    .run();

  return await buscarProdutoPorId(db, id);
}

// 3. CARRINHOS (CHATBOT & ATENDIMENTO)
export async function obterCarrinho(db: D1Database, chave: string): Promise<Carrinho | null> {
  return await db.prepare('SELECT * FROM carrinhos WHERE chave = ? LIMIT 1')
    .bind(chave)
    .first<Carrinho>();
}

export async function salvarCarrinho(
  db: D1Database,
  carrinho: {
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
    status?: string;
  }
): Promise<void> {
  const sql = `
    INSERT INTO carrinhos (
      chave, conversation_id, telefone, cliente, endereco, itens_json, total_parcial,
      data_encomenda, retirada_ou_entrega, loja, status, ultima_atualizacao
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, 'aberto'), datetime('now', 'localtime'))
    ON CONFLICT(chave) DO UPDATE SET
      conversation_id = COALESCE(excluded.conversation_id, carrinhos.conversation_id),
      telefone = COALESCE(excluded.telefone, carrinhos.telefone),
      cliente = COALESCE(excluded.cliente, carrinhos.cliente),
      endereco = COALESCE(excluded.endereco, carrinhos.endereco),
      itens_json = excluded.itens_json,
      total_parcial = excluded.total_parcial,
      data_encomenda = COALESCE(excluded.data_encomenda, carrinhos.data_encomenda),
      retirada_ou_entrega = COALESCE(excluded.retirada_ou_entrega, carrinhos.retirada_ou_entrega),
      loja = COALESCE(excluded.loja, carrinhos.loja),
      status = COALESCE(excluded.status, carrinhos.status),
      ultima_atualizacao = datetime('now', 'localtime')
  `;

  await db.prepare(sql).bind(
    carrinho.chave,
    carrinho.conversation_id || null,
    carrinho.telefone || null,
    carrinho.cliente || null,
    carrinho.endereco || null,
    carrinho.itens_json,
    carrinho.total_parcial,
    carrinho.data_encomenda || null,
    carrinho.retirada_ou_entrega || null,
    carrinho.loja || null,
    carrinho.status || 'aberto'
  ).run();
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
    whereClauses.push('(DATE(data_hora) = ? OR DATE(data_encomenda) = ?)');
    params.push(filtros.data, filtros.data);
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

export async function criarPedido(db: D1Database, pedido: Pedido): Promise<void> {
  const sql = `
    INSERT INTO pedidos (
      id_pedido, conversation_id, telefone, cliente, endereco, itens_lista,
      total_final, data_hora, status, data_encomenda, retirada_ou_entrega,
      loja, observacoes, criado_por
    ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now', 'localtime'), ?, ?, ?, ?, ?, ?)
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
    pedido.retirada_ou_entrega || 'Retirada',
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

// 5. CONFIGURAÇÕES & HORÁRIOS
export async function obterConfiguracao(db: D1Database, chave: string): Promise<string | null> {
  const res = await db.prepare('SELECT valor FROM configuracoes WHERE chave = ? LIMIT 1')
    .bind(chave)
    .first<{ valor: string }>();
  return res ? res.valor : null;
}

export async function salvarConfiguracao(
  db: D1Database,
  chave: string,
  valor: string,
  descricao?: string
): Promise<void> {
  await db.prepare(`
    INSERT INTO configuracoes (chave, valor, descricao) VALUES (?, ?, ?)
    ON CONFLICT(chave) DO UPDATE SET valor = excluded.valor, descricao = COALESCE(excluded.descricao, configuracoes.descricao)
  `).bind(chave, valor, descricao || '').run();
}

export async function listarConfiguracoes(db: D1Database): Promise<Record<string, string>> {
  const { results } = await db.prepare('SELECT chave, valor FROM configuracoes').all<{ chave: string; valor: string }>();
  const map: Record<string, string> = {};
  if (results) {
    for (const r of results) {
      map[r.chave] = r.valor;
    }
  }
  return map;
}

// 6. CATÁLOGOS PDF (R2)
export async function listarCatalogosDB(db: D1Database): Promise<any[]> {
  const { results } = await db.prepare('SELECT * FROM catalogos_pdf ORDER BY canal ASC, titulo ASC').all();
  return results || [];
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
export async function buscarPrecoProduto(
  db: D1Database,
  nome: string,
  canal: string = 'Cliente',
  tamanho?: string
): Promise<{ preco: string; preco_numerico: number } | null> {
  const termoTratado = sanitizarTermoBusca(nome);
  const palavras = termoTratado
    .split(/\s+/)
    .map(p => p.trim())
    .filter(p => p.length > 0 && !STOP_WORDS.has(p));

  let whereClauses: string[] = ['LOWER(canal) = LOWER(?)'];
  let params: any[] = [canal];

  if (tamanho) {
    whereClauses.push('(tamanho IS NULL OR UPPER(tamanho) = UPPER(?))');
    params.push(tamanho);
  }

  if (palavras.length === 0) {
    const limpo = normalizeText(nome);
    whereClauses.push('(LOWER(nome) = LOWER(?) OR LOWER(nome) LIKE ?)');
    params.push(nome, `%${limpo}%`);
  } else {
    for (const palavra of palavras) {
      const variantes = gerarVariantesToken(palavra);
      const orClauses: string[] = [];
      for (const v of variantes) {
        orClauses.push('LOWER(nome) LIKE ?');
        params.push(`%${v}%`);
      }
      whereClauses.push(`(${orClauses.join(' OR ')})`);
    }
  }

  let orderBy = 'ORDER BY id ASC LIMIT 1';
  let orderParams: any[] = [];
  if (palavras.length > 0) {
    const varsPrimeiro = gerarVariantesToken(palavras[0]);
    const orVars = varsPrimeiro.map(() => 'LOWER(nome) LIKE ?').join(' OR ');
    orderBy = `
      ORDER BY 
        (CASE 
          WHEN LOWER(nome) = ? THEN 0
          WHEN LOWER(nome) LIKE ? THEN 1
          WHEN (${orVars}) THEN 2
          ELSE 3
        END) ASC,
        id ASC 
      LIMIT 1
    `;
    orderParams.push(
      nome.toLowerCase(),
      `%${termoTratado.toLowerCase()}%`,
      ...varsPrimeiro.map(v => `%${v}%`)
    );
  }

  const sql = `SELECT preco, preco_numerico FROM produtos WHERE ${whereClauses.join(' AND ')} ${orderBy}`;
  const prod = await db.prepare(sql).bind(...params, ...orderParams).first<{ preco: string; preco_numerico: number }>();
  return prod || null;
}

// 9. GESTÃO COMPLETA DE CLIENTES
export interface Cliente {
  id: number;
  nome: string;
  telefone: string;
  telefone_clean: string;
  telefone_sufixo8: string;
  endereco: string;
  criado_em?: string;
  atualizado_em?: string;
  total_pedidos?: number;
  tipo_match?: string;
}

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

  let cliente = await db.prepare(`
    SELECT * FROM clientes 
    WHERE telefone_sufixo8 = ? OR telefone_clean = ? OR telefone_clean LIKE ?
    ORDER BY id ASC LIMIT 1
  `).bind(sufixo8, limpo, `%${sufixo8}`).first<Cliente>();

  if (cliente) {
    cliente.tipo_match = 'telefone';
  }

  return cliente;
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

export async function listarClientes(
  db: D1Database,
  filtros: { termo?: string; limite?: number; offset?: number } = {}
): Promise<{ total: number; clientes: Cliente[] }> {
  let whereClauses: string[] = [];
  let params: any[] = [];

  if (filtros.termo) {
    const termoLimpo = normalizeText(filtros.termo);
    const telLimpo = limparTelefone(filtros.termo);
    const sufixo8 = extrairSufixo8(filtros.termo);

    if (sufixo8.length >= 6) {
      whereClauses.push('(telefone_sufixo8 LIKE ? OR telefone_clean LIKE ? OR LOWER(nome) LIKE ?)');
      params.push(`%${sufixo8}%`, `%${telLimpo}%`, `%${termoLimpo}%`);
    } else {
      whereClauses.push('(LOWER(nome) LIKE ? OR LOWER(endereco) LIKE ?)');
      params.push(`%${termoLimpo}%`, `%${termoLimpo}%`);
    }
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  const countRes = await db.prepare(`SELECT COUNT(*) as total FROM clientes ${whereSql}`)
    .bind(...params)
    .first<{ total: number }>();
  const total = countRes?.total || 0;

  const limite = filtros.limite || 50;
  const offset = filtros.offset || 0;
  params.push(limite, offset);

  const querySql = `
    SELECT c.*, 
      (SELECT COUNT(*) FROM pedidos p WHERE p.telefone LIKE '%' || c.telefone_sufixo8) as total_pedidos
    FROM clientes c
    ${whereSql}
    ORDER BY c.atualizado_em DESC, c.id DESC
    LIMIT ? OFFSET ?
  `;

  const { results } = await db.prepare(querySql).bind(...params).all<Cliente>();
  return { total, clientes: results || [] };
}

export async function buscarClientePorId(db: D1Database, id: number): Promise<Cliente | null> {
  return await db.prepare('SELECT * FROM clientes WHERE id = ? LIMIT 1').bind(id).first<Cliente>();
}

export async function salvarOuAtualizarCliente(
  db: D1Database,
  dados: {
    id?: number;
    nome: string;
    telefone: string;
    endereco?: string;
  }
): Promise<{ cliente: Cliente; criado: boolean; atualizado: boolean }> {
  const telLimpo = limparTelefone(dados.telefone);
  const sufixo8 = extrairSufixo8(dados.telefone);
  const endereco = dados.endereco || '';

  let existente: Cliente | null = null;
  if (dados.id) {
    existente = await db.prepare('SELECT * FROM clientes WHERE id = ? LIMIT 1').bind(dados.id).first<Cliente>();
  }
  if (!existente && sufixo8) {
    existente = await buscarClientePorTelefone(db, dados.telefone);
  }

  if (existente) {
    await db.prepare(`
      UPDATE clientes 
      SET nome = ?, telefone = ?, telefone_clean = ?, telefone_sufixo8 = ?, endereco = ?, atualizado_em = datetime('now', 'localtime')
      WHERE id = ?
    `).bind(dados.nome.trim(), dados.telefone.trim(), telLimpo, sufixo8, endereco.trim(), existente.id).run();

    const atualizado = await db.prepare('SELECT * FROM clientes WHERE id = ? LIMIT 1').bind(existente.id).first<Cliente>();
    return { cliente: atualizado!, criado: false, atualizado: true };
  } else {
    let novoId = dados.id;
    if (!novoId) {
      const maxRes = await db.prepare('SELECT MAX(id) as max_id FROM clientes').first<{ max_id: number }>();
      novoId = Math.max(17124, maxRes?.max_id || 0) + 1;
    }

    await db.prepare(`
      INSERT INTO clientes (id, nome, telefone, telefone_clean, telefone_sufixo8, endereco, criado_em, atualizado_em)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now', 'localtime'), datetime('now', 'localtime'))
    `).bind(novoId, dados.nome.trim(), dados.telefone.trim(), telLimpo, sufixo8, endereco.trim()).run();

    const criado = await db.prepare('SELECT * FROM clientes WHERE id = ? LIMIT 1').bind(novoId).first<Cliente>();
    return { cliente: criado!, criado: true, atualizado: false };
  }
}

export async function excluirCliente(db: D1Database, id: number): Promise<boolean> {
  const res = await db.prepare('DELETE FROM clientes WHERE id = ?').bind(id).run();
  return (res.meta?.changes || 0) > 0;
}

