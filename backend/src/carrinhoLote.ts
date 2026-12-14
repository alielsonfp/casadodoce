// Itens do carrinho do chatbot: resolve o produto no catálogo (D1), valida
// tamanho/variação, quantidade/peso e preço, e monta o item com preço do banco.
// A API é a autoridade: preço, subtotal e total enviados pelo bot são ignorados,
// e nenhuma ambiguidade é resolvida escolhendo "o primeiro cadastro".
import { Carrinho, Produto } from './types.js';
import {
  AVISO_PRECO_SOB_CONSULTA,
  classificarPreco,
  normalizeText,
  parseQuantidadeItem,
  periodoDoHorario,
  validarDataHorarioPedido
} from './business.js';
import {
  STOP_WORDS,
  buscarCandidatosProduto,
  buscarProdutoPorId,
  buscarProdutosPorAlgumaPalavra,
  listarProdutosComGrupo,
  listarProdutosDoCatalogo,
  listarProdutosPorNomes,
  sanitizarTermoBusca,
  singularizarToken
} from './db.js';

export type Canal = 'Cliente' | 'Revenda';

export interface OpcaoProduto {
  produto_id: number;
  rotulo: string;
  nome: string;
  tamanho: string;
  preco: string;
  preco_numerico: number;
  unidade: string;
  catalogo: string;
}

export interface Pendencia {
  indice?: number; // posição do item na lista recebida (começa em 0)
  item?: string;
  quantidade?: number | null;
  campo: string;
  codigo: string;
  opcoes?: string[];
  opcoes_detalhe?: OpcaoProduto[];
  categoria?: string; // catálogo da categoria pedida (CATEGORIA_INCOMPLETA), para enviar o PDF
  classe?: string; // CATEGORIA_INCOMPLETA de uma linha do catálogo ("DOCES SIMPLES")
  termos_buscados?: string[];
  opcoes_todas?: string[]; // CATEGORIA_INCOMPLETA: lista completa (opcoes traz só as primeiras)
  mensagem: string; // vai direto ao cliente (o Worker de pedidos repassa)
  mensagem_agente?: string; // orientação só para o agente
  atendimento_humano?: boolean;
}

type PendenciaItem = Omit<Pendencia, 'indice' | 'quantidade'>;
type Resolucao = { ok: true; produto: Produto } | { ok: false; pendencia: PendenciaItem };

export interface EntradaItem {
  nome?: string;
  produto?: string;
  produto_id?: number | string;
  tamanho?: string;
  variacao?: string;
  quantidade?: number | string;
  unidade?: string;
  observacao?: string;
  descricao_personalizacao?: string;
  modo_atualizacao?: string;
  // uso interno: item de "X de cada" de uma linha, para não cair no sabor de mesmo nome de outra
  linha_classe?: string;
  linha_catalogo?: string;
}

const ORDEM_TAMANHO = ['P', 'M', 'G'];
// Tamanho de doce quando o cliente não diz: M no varejo; G na Revenda (o que as revendas
// pegam), e M nas linhas sem G (camuflados)
const TAMANHOS_PADRAO: Record<Canal, string[]> = { Cliente: ['M'], Revenda: ['G', 'M'] };
// conta os itens depois de abrir "X de cada" (uma lista de doces passa fácil de 50)
const LIMITE_ITENS_LOTE = 100;
const LIMITE_OPCOES_CATEGORIA = 10;

// --- normalizações de entrada ---

export function normalizarCanal(valor: any): Canal | null {
  const v = normalizeText(String(valor || ''));
  if (v === 'cliente') return 'Cliente';
  if (v === 'revenda') return 'Revenda';
  return null;
}

// '' = não informado; null = valor que não é tamanho (ex.: "2kg")
export function normalizarTamanho(valor: any): string | null {
  const v = normalizeText(String(valor || '')).replace(/^(tamanho|tam|de|do|da)\s+/, '').trim();
  if (!v) return '';
  // "tamanho festa" / "festinha" é como a loja chama o P (DSP = doce simples festinha)
  if (v === 'p' || v === 'pequeno' || v === 'pequena' || v === 'mini' || v === 'festa' || v === 'festinha') return 'P';
  if (v === 'm' || v === 'medio' || v === 'media') return 'M';
  if (v === 'g' || v === 'grande') return 'G';
  return null;
}

// '' = não informado; null = unidade desconhecida
export function normalizarUnidade(valor: any): 'kg' | 'g' | 'unidade' | '' | null {
  const v = normalizeText(String(valor || '')).replace(/\./g, '');
  if (!v) return '';
  if (['kg', 'kgs', 'quilo', 'quilos', 'kilo', 'kilos', 'quilograma', 'quilogramas'].includes(v)) return 'kg';
  if (['g', 'gr', 'grs', 'grama', 'gramas'].includes(v)) return 'g';
  if (['un', 'und', 'unid', 'unidade', 'unidades', 'u'].includes(v)) return 'unidade';
  return null;
}

// Palavras que descrevem o pedido mas não fazem parte do nome no catálogo:
// "Doce (Tamanho Mini): Prestigio Branco", "Macarrons sabores variados".
// Só são retiradas quando o nome inteiro não acha nada (ver resolverPeloNucleo).
const DESCRITORES = new Set([
  'doce', 'doces', 'docinho', 'docinhos', 'tamanho', 'tamanhos', 'sabor', 'sabores',
  'variado', 'variados', 'variada', 'variadas', 'sortido', 'sortidos', 'sortida', 'sortidas',
  'unidade', 'unidades', 'un', 'und', 'unid', 'kg', 'kgs', 'quilo', 'quilos', 'kilo', 'kilos'
]);
const TAMANHO_DESCRITOR: Record<string, string> = {
  mini: 'P', pequeno: 'P', pequena: 'P', pequenos: 'P', pequenas: 'P',
  medio: 'M', media: 'M', medios: 'M', medias: 'M',
  grande: 'G', grandes: 'G'
};

// Nome sem descritores e números; o tamanho escrito no texto vira tamanho
export function nucleoDoNome(nome: string): { nome: string; tamanho: string; alterado: boolean } {
  const tokens = normalizeText(nome).replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const tamanhos = new Set<string>();
  const mantidos = tokens.filter(t => {
    if (TAMANHO_DESCRITOR[t]) {
      tamanhos.add(TAMANHO_DESCRITOR[t]);
      return false;
    }
    return !DESCRITORES.has(t) && !/^\d+$/.test(t);
  });
  return {
    nome: mantidos.join(' '),
    tamanho: tamanhos.size === 1 ? Array.from(tamanhos)[0] : '',
    alterado: mantidos.length < tokens.length
  };
}

// Forma comparável de um nome: sem acento, pontuação, stop words e plural.
// "Bolo de laranja" e "bolos laranja" viram "bolo laranja".
export function chaveNome(texto: string): string {
  return sanitizarTermoBusca(texto || '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(t => t && !STOP_WORDS.has(t))
    .map(singularizarToken)
    .join(' ');
}

function contemTokens(chaveMaior: string, chaveMenor: string): boolean {
  const tokens = new Set(chaveMaior.split(' '));
  return chaveMenor.split(' ').filter(Boolean).every(t => tokens.has(t));
}

function pontuar(produto: Produto, chaveTermo: string): number {
  const ch = chaveNome(produto.nome);
  if (ch === chaveTermo) return 0;
  if (ch.startsWith(chaveTermo + ' ')) return 1;
  if (ch.includes(chaveTermo)) return 2;
  return 3;
}

export function tituloProduto(nome: string): string {
  return (nome || '')
    .toLowerCase()
    .split(/\s+/)
    .map((p, i) => (i > 0 && STOP_WORDS.has(normalizeText(p)) ? p : p.replace(/^(\(?)(.)/, (_, abre, letra) => abre + letra.toUpperCase())))
    .join(' ');
}

function listaOu(opcoes: string[]): string {
  if (opcoes.length <= 1) return opcoes.join('');
  return `${opcoes.slice(0, -1).join(', ')} ou ${opcoes[opcoes.length - 1]}`;
}

function arred(valor: number, casas = 2): number {
  const f = 10 ** casas;
  return Math.round(valor * f) / f;
}

function tamanhoDoProduto(p: Produto): string {
  if (p.tamanho) return p.tamanho.toUpperCase();
  if (normalizeText(p.tipo_variacao || '') === 'tamanho') return (p.valor_variacao || '').toUpperCase();
  return '';
}

// --- variações ---

const CAMPOS_DISTINTIVOS = ['classe', 'recheio', 'massa', 'cobertura', 'catalogo'] as const;

// Rótulo de cada cadastro da família, para o cliente escolher: tamanho, valor
// da variação, o campo que diferencia os cadastros (ex.: "Caixa com 6 doces")
// ou, em último caso, o preço.
function rotularMembros(membros: Produto[], porNome: boolean): Map<number, string> {
  const rotulos = new Map<number, string>();
  if (porNome) {
    // nomes que só diferem no plural ("QUICHES (Frango)" x "QUICHE (Frango)") ganham preço e unidade
    const chaves = membros.map(p => chaveNome(p.nome));
    for (const p of membros) {
      const repetido = chaves.filter(c => c === chaveNome(p.nome)).length > 1;
      rotulos.set(p.id, repetido ? `${p.nome} - ${p.preco}${p.unidade === 'kg' ? '/kg' : ' a unidade'}` : p.nome);
    }
    return rotulos;
  }
  const semTamanho = membros.filter(p => !p.tamanho && !p.valor_variacao);
  const valores = (campo: typeof CAMPOS_DISTINTIVOS[number]) => semTamanho.map(p => String(p[campo] || '').trim());
  const campo =
    CAMPOS_DISTINTIVOS.find(c => new Set(valores(c)).size === semTamanho.length && valores(c).every(Boolean)) ||
    CAMPOS_DISTINTIVOS.find(c => new Set(valores(c)).size > 1);

  for (const p of membros) {
    let rotulo = p.valor_variacao || p.tamanho || '';
    if (!rotulo && semTamanho.length > 1 && campo) rotulo = String(p[campo] || '').trim();
    if (!rotulo && semTamanho.length === 1) rotulo = String(p.classe || p.recheio || '').trim();
    rotulos.set(p.id, rotulo || p.preco);
  }
  // rótulos repetidos (cadastros iguais no texto) ganham o preço para diferenciar
  const contagem = new Map<string, number>();
  for (const r of rotulos.values()) contagem.set(r, (contagem.get(r) || 0) + 1);
  for (const p of membros) {
    const r = rotulos.get(p.id)!;
    if ((contagem.get(r) || 0) > 1) rotulos.set(p.id, `${r} - ${p.preco}`);
  }
  return rotulos;
}

function ordenarMembros(membros: Produto[]): Produto[] {
  return [...membros].sort((a, b) => {
    const ta = ORDEM_TAMANHO.indexOf(tamanhoDoProduto(a));
    const tb = ORDEM_TAMANHO.indexOf(tamanhoDoProduto(b));
    if (ta !== tb) return (ta < 0 ? 99 : ta) - (tb < 0 ? 99 : tb);
    const pa = Number(a.preco_numerico) || 0;
    const pb = Number(b.preco_numerico) || 0;
    return pa !== pb ? pa - pb : a.id - b.id;
  });
}

function opcoesDetalhe(membros: Produto[], rotulos: Map<number, string>): OpcaoProduto[] {
  return membros.map(p => ({
    produto_id: p.id,
    rotulo: rotulos.get(p.id) || p.nome,
    nome: p.nome,
    tamanho: p.tamanho || '',
    preco: p.preco,
    preco_numerico: Number(p.preco_numerico) || 0,
    unidade: p.unidade || '',
    catalogo: p.catalogo || ''
  }));
}

function unicos(lista: string[]): string[] {
  return Array.from(new Set(lista.filter(Boolean)));
}

function tamanhosOrdenados(membros: Produto[]): string[] {
  return unicos(membros.map(tamanhoDoProduto)).sort((a, b) => ORDEM_TAMANHO.indexOf(a) - ORDEM_TAMANHO.indexOf(b));
}

// Produto sem tamanho: o tamanho pedido ("todos G") não muda nada, entra sem ele
function conferirTamanhoUnico(p: Produto, tamanho: string, nomeExibicao: string): Resolucao {
  const tam = tamanhoDoProduto(p);
  if (!tamanho || !tam || tam === tamanho) return { ok: true, produto: p };
  return {
    ok: false,
    pendencia: {
      item: nomeExibicao,
      campo: 'tamanho',
      codigo: 'TAMANHO_INVALIDO',
      opcoes: [tam],
      mensagem: `O ${nomeExibicao} só existe no tamanho ${tam}.`
    }
  };
}

// A variação que não serviu para escolher o cadastro precisa existir nele:
// "torta quatro leites" + "bombom" não vira a TORTA QUATRO LEITES sem o bombom.
// Tamanho, número e "tradicional" não pedem nada do cadastro.
const VARIACAO_NEUTRA = new Set(['tradicional', 'normal', 'comum', 'p', 'm', 'g', ...Object.keys(TAMANHO_DESCRITOR)]);

function variacaoNoProduto(p: Produto, variacao: string): boolean {
  const pedidos = tokensComparaveis(variacao).filter(t => !VARIACAO_NEUTRA.has(t) && !/^\d+$/.test(t));
  if (!pedidos.length) return true;
  const campos = [p.nome, p.classe, p.recheio, p.massa, p.cobertura, p.valor_variacao].filter(Boolean).join(' ');
  const doProduto = new Set(tokensComparaveis(campos));
  return pedidos.every(t => doProduto.has(t));
}

function conferirVariacao(r: Resolucao, variacao: string): Resolucao {
  if (!r.ok || !variacao || variacaoNoProduto(r.produto, variacao)) return r;
  const p = r.produto;
  return {
    ok: false,
    pendencia: {
      item: p.nome,
      campo: 'variacao',
      codigo: 'VARIACAO_INVALIDA',
      opcoes: [p.nome],
      opcoes_detalhe: opcoesDetalhe([p], new Map([[p.id, p.nome]])),
      mensagem: `Não temos ${p.nome} com "${variacao}". Deseja ${p.nome} sem "${variacao}" ou prefere outro produto?`,
      mensagem_agente: `"${variacao}" não existe no cadastro de ${p.nome}: não adicione sem o cliente confirmar. Se for um pedido personalizado, encaminhe para atendimento humano. Tema/decoração/frase vai em observacao, não em variacao.`
    }
  };
}

// Escolhe um cadastro dentro da família (mesmo nome, mesmo grupo ou nomes
// parecidos). Sem informação suficiente devolve a pendência com as opções.
function escolherNaFamilia(
  membrosBrutos: Produto[],
  tamanho: string,
  variacao: string,
  nomeExibicao: string,
  origem: 'nome' | 'grupo' | 'nomes_parecidos'
): Resolucao {
  let membros = ordenarMembros(membrosBrutos);
  // doce sem tamanho dito: vale o padrão do canal (TAMANHOS_PADRAO), para uma lista não
  // virar uma lista de perguntas (o tamanho aparece na confirmação e o cliente pode
  // trocar). Cesta, torta decorada e presente continuam perguntando.
  if (!tamanho && membros.length) {
    const doces = membros.filter(p => normalizeText(p.catalogo || '') === 'doces');
    for (const padrao of TAMANHOS_PADRAO[normalizarCanal(membros[0].canal) || 'Cliente']) {
      const doPadrao = doces.filter(p => tamanhoDoProduto(p) === padrao);
      if (doPadrao.length) {
        membros = doPadrao;
        break;
      }
    }
  }
  // nomes parecidos que se reduziram a um único nome: vira família normal
  if (origem === 'nomes_parecidos' && unicos(membros.map(p => p.nome_normalizado || normalizeText(p.nome))).length === 1) {
    origem = 'nome';
    nomeExibicao = membros[0].nome;
  }
  const porNome = origem === 'nomes_parecidos';

  if (membros.length === 1) return conferirVariacao(conferirTamanhoUnico(membros[0], tamanho, nomeExibicao), variacao);

  // cadastros repetidos idênticos (mesmo tamanho, preço e unidade): tanto faz qual
  const primeiro = membros[0];
  const identicos = !porNome && membros.every(p =>
    tamanhoDoProduto(p) === tamanhoDoProduto(primeiro) &&
    Number(p.preco_numerico) === Number(primeiro.preco_numerico) &&
    (p.unidade || '') === (primeiro.unidade || '') &&
    (p.classe || '') === (primeiro.classe || '') &&
    (p.recheio || '') === (primeiro.recheio || '')
  );
  if (identicos) return conferirVariacao(conferirTamanhoUnico([...membros].sort((a, b) => a.id - b.id)[0], tamanho, nomeExibicao), variacao);

  const rotulos = rotularMembros(membros, porNome);
  const rotulosLista = unicos(membros.map(p => rotulos.get(p.id)!));
  const tamanhos = tamanhosOrdenados(membros);
  const todosComTamanho = membros.every(p => tamanhoDoProduto(p));
  const codigoVariacao = origem === 'nome' && todosComTamanho ? 'TAMANHO' : 'VARIACAO';
  const campoVariacao = porNome ? 'produto' : origem === 'grupo' ? (primeiro.tipo_variacao || 'variacao') : 'variacao';

  if (tamanho) {
    const comTamanho = membros.filter(p => tamanhoDoProduto(p) === tamanho);
    if (comTamanho.length === 1) return conferirVariacao({ ok: true, produto: comTamanho[0] }, variacao);
    if (comTamanho.length > 1) return escolherNaFamilia(comTamanho, '', variacao, nomeExibicao, origem);
    if (tamanhos.length) {
      return {
        ok: false,
        pendencia: {
          item: nomeExibicao,
          campo: 'tamanho',
          codigo: codigoVariacao === 'TAMANHO' || porNome ? 'TAMANHO_INVALIDO' : 'VARIACAO_INVALIDA',
          opcoes: codigoVariacao === 'TAMANHO' || porNome ? tamanhos : rotulosLista,
          opcoes_detalhe: opcoesDetalhe(membros, rotulos),
          mensagem: `O ${nomeExibicao} não tem o tamanho ${tamanho}. Opções: ${listaOu(codigoVariacao === 'TAMANHO' || porNome ? tamanhos : rotulosLista)}.`
        }
      };
    }
    // nenhum cadastro tem tamanho: o tamanho pedido não diz nada, pergunta só a opção
    return escolherNaFamilia(membros, '', variacao, nomeExibicao, origem);
  }

  if (variacao) {
    const chaveVar = chaveNome(variacao);
    const exatos = membros.filter(p => chaveNome(rotulos.get(p.id)!) === chaveVar);
    const parciais = chaveVar ? membros.filter(p => contemTokens(chaveNome(rotulos.get(p.id)!), chaveVar)) : [];
    const escolhidos = exatos.length ? exatos : parciais;
    if (escolhidos.length === 1) return { ok: true, produto: escolhidos[0] };
    if (escolhidos.length > 1) return escolherNaFamilia(escolhidos, '', '', nomeExibicao, origem);
    return {
      ok: false,
      pendencia: {
        item: nomeExibicao,
        campo: campoVariacao,
        codigo: 'VARIACAO_INVALIDA',
        opcoes: rotulosLista,
        opcoes_detalhe: opcoesDetalhe(membros, rotulos),
        mensagem: `A opção "${variacao}" não existe para ${nomeExibicao}. Opções: ${listaOu(rotulosLista)}.`
      }
    };
  }

  if (codigoVariacao === 'TAMANHO' && tamanhos.length === membros.length) {
    return {
      ok: false,
      pendencia: {
        item: nomeExibicao,
        campo: 'tamanho',
        codigo: 'TAMANHO_OBRIGATORIO',
        opcoes: tamanhos,
        opcoes_detalhe: opcoesDetalhe(membros, rotulos),
        mensagem: `Informe o tamanho do ${nomeExibicao}: ${listaOu(tamanhos)}.`
      }
    };
  }

  return {
    ok: false,
    pendencia: {
      item: nomeExibicao,
      campo: campoVariacao,
      codigo: 'VARIACAO_OBRIGATORIA',
      opcoes: rotulosLista,
      opcoes_detalhe: opcoesDetalhe(membros, rotulos),
      mensagem: porNome
        ? `Encontramos mais de um produto para "${nomeExibicao}". Qual deles? ${listaOu(rotulosLista)}.`
        : `Qual opção de ${nomeExibicao}? ${listaOu(rotulosLista)}.`
    }
  };
}

// Cache por requisição dos produtos com grupo_variacao (uma consulta por canal)
// e dos catálogos lidos inteiros (um por canal e catálogo)
export type ContextoCatalogo = { grupos: Map<string, Produto[]>; catalogos: Map<string, Produto[]> };
export const novoContextoCatalogo = (): ContextoCatalogo => ({ grupos: new Map(), catalogos: new Map() });

async function produtosDoCatalogo(db: D1Database, canal: Canal, catalogo: string, ctx: ContextoCatalogo): Promise<Produto[]> {
  const chave = `${canal}|${catalogo}`;
  if (!ctx.catalogos.has(chave)) ctx.catalogos.set(chave, await listarProdutosDoCatalogo(db, canal, catalogo));
  return ctx.catalogos.get(chave)!;
}

// "Cesta Doce Natal" (14/12, Paula): no cadastro a cesta é só "Doce Natal", e a busca levava
// para "Cesta Dia do Natal" pelo "cesta" (R$ 205 no lugar de R$ 293). Várias cestas de Natal
// não têm "cesta" no nome (Feliz Natal, Boas Lembranças, Sacola 01...) e davam não encontrado.
// Pedido que começa com cesta/kit/caixa/cesto e cujo resto é o nome exato de uma cesta ou kit
// (catálogos Natal e Cestas) vai direto para ela. "Kit Puro Afeto" acha a "Cesta Puro Afeto";
// se o mesmo nome existe como cesta e como kit, vale o tipo que o cliente disse.
const PREFIXO_CESTA = /^(?:cesta|kit|caixa|cesto)\s+/;
async function cestaPeloNome(db: D1Database, canal: Canal, nome: string, ctx: ContextoCatalogo): Promise<string | null> {
  const chave = chaveNome(nome);
  if (!PREFIXO_CESTA.test(chave)) return null;
  const resto = chave.replace(PREFIXO_CESTA, '');
  if (!resto) return null;
  const candidatos: Produto[] = [];
  for (const catalogo of ['Natal', 'Cestas']) {
    for (const p of await produtosDoCatalogo(db, canal, catalogo, ctx)) {
      if (!/\b(?:cestas?|kits?)\b/.test(normalizeText(p.classe || ''))) continue;
      const k = chaveNome(p.nome);
      if (k === chave || k === resto || k.replace(PREFIXO_CESTA, '') === resto) candidatos.push(p);
    }
  }
  const mesmoTipo = candidatos.filter(p => chaveNome(p.nome) === chave);
  const nomes = unicos((mesmoTipo.length ? mesmoTipo : candidatos).map(p => p.nome));
  return nomes.length === 1 ? nomes[0] : null;
}

async function gruposDoCanal(db: D1Database, canal: Canal, ctx: ContextoCatalogo): Promise<Produto[]> {
  if (!ctx.grupos.has(canal)) {
    // banco sem a migration 0012 ainda: segue sem grupos
    ctx.grupos.set(canal, await listarProdutosComGrupo(db, canal).catch(() => []));
  }
  return ctx.grupos.get(canal)!;
}

// Versão "sem lactose / sem trigo" só quando o pedido fala nisso: sem isso vale a
// tradicional. Se só existe a versão com restrição, ela continua valendo.
const RESTRICOES = ['lactose', 'trigo', 'gluten'];
function temRestricao(texto: string): boolean {
  const tokens = chaveNome(texto).split(' ');
  return RESTRICOES.some(r => tokens.includes(r));
}
function preferirSemRestricao(candidatos: Produto[], pedido: string): Produto[] {
  if (temRestricao(pedido)) return candidatos;
  const tradicionais = candidatos.filter(p => !temRestricao(p.nome));
  return tradicionais.length ? tradicionais : candidatos;
}

// Último recurso: produtos que têm a maior parte das palavras pedidas (nome +
// variação, ex.: "bolo para corte" + "quatro leites e morango"). Só sugere,
// nunca escolhe: "bolo" e "torta" podem ser produtos diferentes.
const NUMERO_POR_EXTENSO: Record<string, string> = { '2': 'dois', '4': 'quatro' };
const tokensComparaveis = (texto: string) =>
  chaveNome(texto).split(' ').filter(t => t && !DESCRITORES.has(t)).map(t => NUMERO_POR_EXTENSO[t] || t);

const PALAVRAS_SEM_SABOR = new Set(['bolo', 'torta', 'doce', 'mini', 'sem', 'lactose', 'trigo', 'farinha', 'gluten', 'diet', 'zero']);
async function sugerirParecidos(db: D1Database, canal: Canal, texto: string): Promise<Produto[]> {
  const pedidos = unicos(tokensComparaveis(texto));
  if (pedidos.length < 2) return [];
  const pontos = (p: Produto) => {
    const doProduto = new Set(tokensComparaveis(p.nome));
    return pedidos.filter(t => doProduto.has(t)).length;
  };
  // parecido tem que ter o sabor: "bolo pamonha sem lactose" não sugere bolo de cenoura sem lactose
  const sabores = pedidos.filter(t => !PALAVRAS_SEM_SABOR.has(t));
  const temSabor = (p: Produto) => tokensComparaveis(p.nome).some(t => sabores.includes(t));
  // pediu torta (ou bolo): parecido tem que ser torta (ou bolo), nunca chocolate de Natal
  // com o mesmo sabor; bolo sem parecido ainda ganha as tortas em sugerirTortas
  const tipo = ['torta', 'bolo'].includes(pedidos[0]) ? pedidos[0] : '';
  const achados = (await buscarProdutosPorAlgumaPalavra(db, pedidos, canal))
    .filter(temSabor)
    .filter(p => !tipo || tokensComparaveis(p.nome)[0] === tipo);
  // a primeira palavra é o tipo do produto quando algum cadastro começa com ela ("fudge de
  // chocolate ao leite" não sugere Papai Noel de chocolate ao leite: só fudges)
  const doMesmoTipo = achados.filter(p => tokensComparaveis(p.nome)[0] === pedidos[0]);
  const candidatos = (doMesmoTipo.length ? doMesmoTipo : achados).map(p => ({ p, n: pontos(p) }));
  const melhor = Math.max(0, ...candidatos.map(c => c.n));
  if (melhor < 2) return [];
  const escolhidos = candidatos.filter(c => c.n === melhor).map(c => c.p);
  return preferirSemRestricao(escolhidos, texto).slice(0, 5);
}

function naoEncontrado(nome: string): Resolucao {
  return {
    ok: false,
    pendencia: {
      item: nome,
      campo: 'produto',
      codigo: 'PRODUTO_NAO_ENCONTRADO',
      mensagem: 'O produto não foi encontrado no catálogo.'
    }
  };
}

export async function resolverProduto(
  db: D1Database,
  canal: Canal,
  entrada: { nome: string; produto_id?: number | null; tamanho: string; variacao: string },
  ctx: ContextoCatalogo,
  permitirTamanhoNoNome = true
): Promise<Resolucao> {
  const nome = (entrada.nome || '').trim();
  const { tamanho } = entrada;
  let { variacao } = entrada;

  // produto_id: exato, mas precisa bater com canal, nome e tamanho pedidos
  if (entrada.produto_id) {
    const p = await buscarProdutoPorId(db, entrada.produto_id);
    if (!p || p.ativo !== 1) {
      return {
        ok: false,
        pendencia: {
          item: nome || `produto_id ${entrada.produto_id}`,
          campo: 'produto_id',
          codigo: 'PRODUTO_NAO_ENCONTRADO',
          mensagem: 'O produto não foi encontrado no catálogo.'
        }
      };
    }
    const divergente = (campo: string, mensagem: string): Resolucao => ({
      ok: false,
      pendencia: { item: nome || p.nome, campo, codigo: 'PRODUTO_DIVERGENTE', mensagem }
    });
    if (normalizarCanal(p.canal) !== canal) {
      return divergente('canal', `O produto_id ${p.id} (${p.nome}) é do canal ${p.canal}, mas o pedido é do canal ${canal}.`);
    }
    if (nome) {
      const chaveP = chaveNome(p.nome);
      const chaveG = chaveNome(p.grupo_variacao || '');
      const chaveT = chaveNome(nome);
      if (!contemTokens(chaveP, chaveT) && !(chaveG && contemTokens(chaveG, chaveT))) {
        return divergente('produto_id', `O produto_id ${p.id} é "${p.nome}", que não corresponde a "${nome}".`);
      }
    }
    if (tamanho && tamanhoDoProduto(p) && tamanhoDoProduto(p) !== tamanho) {
      return divergente('tamanho', `O produto_id ${p.id} (${p.nome}) é do tamanho ${tamanhoDoProduto(p)}, mas foi pedido o tamanho ${tamanho}.`);
    }
    return { ok: true, produto: p };
  }

  if (!nome) {
    return { ok: false, pendencia: { campo: 'produto', codigo: 'PRODUTO_OBRIGATORIO', mensagem: 'Informe o nome do produto.' } };
  }
  const chaveTermo = chaveNome(nome);
  if (!chaveTermo) return naoEncontrado(nome);

  // grupo de variação configurado no catálogo (ex.: "TORTA DECORADA")
  const grupo = (await gruposDoCanal(db, canal, ctx)).filter(p => chaveNome(p.grupo_variacao || '') === chaveTermo);
  if (grupo.length) return escolherNaFamilia(grupo, tamanho, variacao, grupo[0].grupo_variacao!.toUpperCase(), 'grupo');

  let candidatos = preferirSemRestricao(await buscarCandidatosProduto(db, nome, canal), `${nome} ${variacao}`);
  // bolo de pote só quando o cliente diz "pote": "bolo de morango" é a TORTA MORANGO (o sistema
  // sugere), não o BOLO DE POTE MORANGO (auditoria do catálogo, 26/11)
  // (só a classe BOLOS DE POTE sai; "pote de bolacha" e outros continuam)
  const ehBoloDePote = (p: Produto) => /\bbolos? de pote\b/.test(normalizeText(p.classe || ''));
  if (!/\bpotes?\b/.test(normalizeText(`${nome} ${variacao}`))) {
    candidatos = candidatos.filter(p => !ehBoloDePote(p));
  }
  // Prioridade: "NOME (variação)" igual ao catálogo ("QUICHES" + "Frango" = QUICHES (Frango),
  // não a QUICHE (Frango) por kg) > variação contida no nome do cadastro ("FUDGES (a unidade)")
  // > nome igual ao catálogo. Variação já usada para escolher o cadastro não é conferida de novo.
  const nomeNorm = (p: Produto) => p.nome_normalizado || normalizeText(p.nome);
  const comParenteses = variacao ? candidatos.filter(p => nomeNorm(p) === normalizeText(`${nome} (${variacao})`)) : [];
  if (comParenteses.length) {
    candidatos = comParenteses;
    variacao = '';
  } else {
    if (variacao) {
      const chaveCompleta = chaveNome(`${nome} ${variacao}`);
      const comVariacao = candidatos.filter(p => contemTokens(chaveNome(p.nome), chaveCompleta));
      if (comVariacao.length) {
        // "Frango" é o "(Frango)", não também o "(Frango com palmito)"
        const doSabor = comVariacao.filter(p => chaveNome((/\(([^)]*)\)/.exec(p.nome) || [])[1] || '') === chaveNome(variacao));
        candidatos = doSabor.length ? doSabor : comVariacao;
        variacao = '';
      }
    }
    const literais = candidatos.filter(p => nomeNorm(p) === normalizeText(nome));
    if (literais.length) candidatos = literais;
  }
  const exatos = candidatos.filter(p => pontuar(p, chaveTermo) === 0);

  // "beijinho m": tamanho escrito junto do nome
  const comTamanho = /^(.*\S)\s+(p|m|g)$/i.exec(nome);
  if (!exatos.length && comTamanho && permitirTamanhoNoNome) {
    const tamanhoNome = comTamanho[2].toUpperCase();
    if (!tamanho || tamanho === tamanhoNome) {
      const r = await resolverProduto(db, canal, { nome: comTamanho[1], tamanho: tamanhoNome, variacao }, ctx, false);
      if (r.ok || r.pendencia.codigo !== 'PRODUTO_NAO_ENCONTRADO') return r;
    }
  }

  if (!candidatos.length) return naoEncontrado(nome);

  const melhor = Math.min(...candidatos.map(p => pontuar(p, chaveTermo)));
  const faixa = candidatos.filter(p => pontuar(p, chaveTermo) === melhor);

  // todos do mesmo grupo configurado
  const gruposFaixa = unicos(faixa.map(p => normalizeText(p.grupo_variacao || '')));
  if (gruposFaixa.length === 1 && gruposFaixa[0] && faixa.every(p => p.grupo_variacao)) {
    const membros = (await gruposDoCanal(db, canal, ctx)).filter(p => normalizeText(p.grupo_variacao || '') === gruposFaixa[0]);
    return escolherNaFamilia(membros, tamanho, variacao, faixa[0].grupo_variacao!.toUpperCase(), 'grupo');
  }

  const nomes = unicos(faixa.map(p => p.nome_normalizado || normalizeText(p.nome)));
  const membros = await listarProdutosPorNomes(db, canal, nomes);
  if (!membros.length) return naoEncontrado(nome);
  // Uma palavra só que acha um único produto de nome maior ("coxinha" -> COXINHA DE
  // MORANGO, um doce): pergunta antes de gravar. Sabor entre parênteses e "mini" não
  // mudam o produto ("barquetes" -> BARQUETES (Frango e picles), "sanduiche" -> MINI
  // SANDUICHE (Frango)) e seguem direto.
  const umaPalavra = chaveTermo.split(' ').length === 1;
  const familia = chaveNome(familiaDoNome(membros[0].nome)).split(' ').filter(t => t !== 'mini').join(' ');
  if (nomes.length === 1 && umaPalavra && !entrada.variacao && familia !== chaveTermo) {
    return pendenciaParecidos(nome, membros);
  }
  return nomes.length === 1
    ? escolherNaFamilia(membros, tamanho, variacao, membros[0].nome, 'nome')
    : escolherNaFamilia(membros, tamanho, variacao, nome.toUpperCase(), 'nomes_parecidos');
}

// --- quantidade, peso e unidade ---

type ResultadoQuantidade = { ok: true; quantidade: number; unidade: 'kg' | 'unidade' } | { ok: false; pendencia: PendenciaItem };

export function resolverQuantidade(p: Produto, entrada: EntradaItem, exigirQuantidade: boolean): ResultadoQuantidade {
  const porKg = (p.unidade || '').toLowerCase() === 'kg';
  const titulo = tituloProduto(p.nome);
  const unidade = normalizarUnidade(entrada.unidade);
  const qtd = parseQuantidadeItem(entrada.quantidade);
  const falha = (campo: string, codigo: string, mensagem: string, opcoes?: string[]): ResultadoQuantidade =>
    ({ ok: false, pendencia: { item: p.nome, campo, codigo, mensagem, ...(opcoes ? { opcoes } : {}) } });

  if (unidade === null) {
    return falha('unidade', 'UNIDADE_INVALIDA', `Unidade "${entrada.unidade}" não reconhecida. Use ${porKg ? '"kg"' : '"unidade"'}.`, [porKg ? 'kg' : 'unidade']);
  }
  if (!qtd.valida) {
    return falha('quantidade', 'QUANTIDADE_INVALIDA', 'Quantidade inválida. Informe um valor maior que zero (ex: 1, 0.5, 2.5).');
  }

  if (porKg) {
    // nunca assumir 1 kg: o peso tem que vir explícito
    if (!qtd.informada || (unidade !== 'kg' && unidade !== 'g')) {
      return falha('peso', 'PESO_OBRIGATORIO', `Você deseja quantos kg de ${titulo}?`, ['kg']);
    }
    return { ok: true, quantidade: arred(unidade === 'g' ? qtd.valor / 1000 : qtd.valor, 3), unidade: 'kg' };
  }

  if (unidade === 'kg' || unidade === 'g') {
    return falha('unidade', 'UNIDADE_INVALIDA', `${titulo} é vendido por unidade, não por peso. Informe a quantidade de unidades.`, ['unidade']);
  }
  if (!qtd.informada && exigirQuantidade) {
    return falha('quantidade', 'QUANTIDADE_OBRIGATORIA', `Quantas unidades de ${titulo}?`);
  }
  if ((p.unidade || '').toLowerCase() === 'unidade' && !Number.isInteger(qtd.valor)) {
    return falha('quantidade', 'QUANTIDADE_INVALIDA', `${titulo} é vendido por unidade: informe um número inteiro.`);
  }
  return { ok: true, quantidade: qtd.valor, unidade: 'unidade' };
}

// --- item ---

export function montarItem(p: Produto, quantidade: number, unidade: 'kg' | 'unidade', observacao?: string) {
  const precoNumerico = Number(p.preco_numerico) || 0;
  return {
    produto_id: p.id,
    nome: p.nome,
    tamanho: p.tamanho || '',
    preco: p.preco,
    preco_numerico: precoNumerico,
    quantidade,
    unidade,
    subtotal: arred(quantidade * precoNumerico),
    preco_tipo: classificarPreco(p),
    ...(observacao ? { observacao } : {}),
    ...(p.personalizado === 1 ? { personalizado: true, tipo_personalizado: p.tipo_personalizado || null, aprovado: false } : {})
  };
}

export type ItemMontado = ReturnType<typeof montarItem>;

function semPrecoDefinido(p: Produto): boolean {
  return classificarPreco(p) === 'sob_consulta' || p.sob_consulta === 1;
}

// Segunda tentativa quando o nome inteiro não achou nada: busca só o núcleo
// ("Doce mini prestigio branco" -> "prestigio branco", tamanho P). Sem
// resultado, devolve PRODUTO_NAO_ENCONTRADO com parecidos para confirmar.
async function resolverPeloNucleo(
  db: D1Database,
  canal: Canal,
  nome: string,
  tamanho: string,
  variacao: string,
  ctx: ContextoCatalogo
): Promise<Resolucao> {
  const nucleo = nucleoDoNome(nome);
  const termos = [nome];
  if (nucleo.alterado && nucleo.nome) {
    termos.push(nucleo.nome);
    const tamanhoTexto = tamanho ? '' : nucleo.tamanho;
    let r = await resolverProduto(db, canal, { nome: nucleo.nome, tamanho: tamanho || tamanhoTexto, variacao }, ctx);
    // tamanho deduzido do texto ("mini") que o produto não tem: tenta sem ele
    if (!r.ok && tamanhoTexto && r.pendencia.campo === 'tamanho') {
      r = await resolverProduto(db, canal, { nome: nucleo.nome, tamanho: '', variacao }, ctx);
    }
    // "mini empada sem lactose" (não existe) não vira a EMPADA SEM LACTOSE de tamanho normal,
    // com outro preço, sem o cliente confirmar. "Doce mini prestígio" = PRESTÍGIO P continua.
    const pediuMini = chaveNome(nome).split(' ').includes('mini');
    if (r.ok && pediuMini && !tamanhoDoProduto(r.produto) && !chaveNome(r.produto.nome).split(' ').includes('mini')) {
      const p = r.produto;
      const rotulo = `${p.nome} - ${p.preco}${p.unidade === 'kg' ? '/kg' : ' a unidade'}`;
      return {
        ok: false,
        pendencia: {
          item: nome,
          campo: 'produto',
          codigo: 'PRODUTO_NAO_ENCONTRADO',
          termos_buscados: termos,
          opcoes: [rotulo],
          opcoes_detalhe: opcoesDetalhe([p], new Map([[p.id, rotulo]])),
          mensagem: `Não temos "${nome}" no tamanho mini. Temos ${rotulo}, no tamanho normal. Pode ser esse?`,
          mensagem_agente: 'O item mini não existe nessa versão; o encontrado é o de tamanho normal, com outro preço. Só adicione se o cliente confirmar (reenvie com o produto_id).'
        }
      };
    }
    if (r.ok || r.pendencia.codigo !== 'PRODUTO_NAO_ENCONTRADO') return r;
  }

  const parecidos = await sugerirParecidos(db, canal, `${nome} ${variacao}`);
  if (!parecidos.length) {
    const base = naoEncontrado(nome) as { ok: false; pendencia: PendenciaItem };
    return { ok: false, pendencia: { ...base.pendencia, termos_buscados: termos } };
  }
  return pendenciaParecidos(nome, parecidos, termos);
}

// "Não encontramos X. Seria A ou B?": nada entra sem o cliente escolher
function pendenciaParecidos(nome: string, parecidos: Produto[], termos?: string[]): Resolucao {
  const base = (p: Produto) => `${p.nome}${p.tamanho ? ` (${p.tamanho})` : ''}`;
  // cadastros com o mesmo nome (preços diferentes) ganham o preço para o cliente escolher
  const repetido = (p: Produto) => parecidos.filter(o => base(o) === base(p)).length > 1;
  const rotulos = new Map(parecidos.map(p => [p.id, repetido(p) ? `${base(p)} - ${p.preco}` : base(p)]));
  const opcoes = unicos(parecidos.map(p => rotulos.get(p.id)!));
  return {
    ok: false,
    pendencia: {
      item: nome,
      campo: 'produto',
      codigo: 'PRODUTO_NAO_ENCONTRADO',
      ...(termos ? { termos_buscados: termos } : {}),
      opcoes,
      opcoes_detalhe: opcoesDetalhe(parecidos, rotulos),
      mensagem: `Não encontramos "${nome}" no catálogo. Seria ${listaOu(opcoes)}?`,
      mensagem_agente: 'Produtos parecidos: confirme com o cliente antes de adicionar e reenvie com o produto_id escolhido.'
    }
  };
}

// --- categorias genéricas ---

// Palavras que nomeiam uma categoria, não um produto ("20 salgadinhos", "doces
// variados", "uma torta"): sozinhas nunca escolhem cadastro, a API pergunta o
// tipo com as opções do catálogo. parteDoNome: a palavra está no nome dos
// produtos ("TORTA BOMBOM"), então "torta" + variação segue a busca normal; nas
// outras a variação é o produto ("salgadinho" + "quiche de queijo").
interface Categoria {
  catalogo: string;
  palavra: string;
  parteDoNome: boolean;
  agruparPor: 'familia' | 'classe';
  mini?: boolean;
}
const CATEGORIAS: Record<string, Categoria> = {
  salgado: { catalogo: 'Salgados', palavra: 'salgado', parteDoNome: false, agruparPor: 'familia' },
  salgadinho: { catalogo: 'Salgados', palavra: 'salgadinho', parteDoNome: false, agruparPor: 'familia', mini: true },
  doce: { catalogo: 'Doces', palavra: 'doce', parteDoNome: false, agruparPor: 'classe' },
  docinho: { catalogo: 'Doces', palavra: 'docinho', parteDoNome: false, agruparPor: 'classe' },
  bolo: { catalogo: 'Bolos', palavra: 'bolo', parteDoNome: true, agruparPor: 'familia' },
  torta: { catalogo: 'Tortas', palavra: 'torta', parteDoNome: true, agruparPor: 'familia' }
};
// acompanham a categoria sem dizer qual produto ("salgados variados para festa")
const ACOMPANHAM_CATEGORIA = new Set([
  'variado', 'variada', 'sortido', 'sortida', 'diverso', 'diversa', 'misto', 'mista', 'sabor', 'tamanho',
  'unidade', 'un', 'und', 'unid', 'kg', 'g', 'quilo', 'kilo', 'festa', 'tradicional', ...Object.keys(TAMANHO_DESCRITOR)
]);

type PedidoCategoria = { categorias: Categoria[]; mini: boolean; parteDoNome: boolean };

const semAcompanhantes = (texto: string) =>
  chaveNome(texto).split(' ').filter(t => t && !ACOMPANHAM_CATEGORIA.has(t) && !/^\d+(kg|g)?$/.test(t));

// Categoria do nome pedido, ou null quando o nome diz qual produto é. Um
// cadastro com o nome exato ("DOCES" no catálogo, se existir) tem prioridade.
async function categoriaDoPedido(db: D1Database, canal: Canal, nome: string): Promise<PedidoCategoria | null> {
  const resto = semAcompanhantes(nome);
  if (!resto.length || !resto.every(t => CATEGORIAS[t])) return null;
  if ((await listarProdutosPorNomes(db, canal, [normalizeText(nome)])).length) return null;
  const categorias = Array.from(new Map(resto.map(t => [CATEGORIAS[t].catalogo, CATEGORIAS[t]])).values());
  return {
    categorias,
    mini: chaveNome(nome).split(' ').includes('mini') || categorias.some(c => c.mini),
    parteDoNome: categorias.every(c => c.parteDoNome)
  };
}

// "MINI QUICHES (Alho poró)", "QUICHE ... - kg" e "TORTA DECORADA P" viram a família
const familiaDoNome = (nome: string) =>
  nome.replace(/\s*\(.*$/, '').replace(/\s+-\s+.*$/, '').replace(/\s+[PMG]$/i, '').trim().toUpperCase();

async function opcoesDaCategoria(db: D1Database, canal: Canal, pedido: PedidoCategoria, texto: string): Promise<string[]> {
  const opcoes: string[] = [];
  for (const cat of pedido.categorias) {
    // palavra do nome: busca em todos os catálogos ("BOLO DE POTE" está no de Tortas)
    const brutos = cat.parteDoNome
      ? await buscarProdutosPorAlgumaPalavra(db, [cat.palavra], canal)
      : await listarProdutosDoCatalogo(db, canal, cat.catalogo);
    const produtos = brutos.filter(p =>
      // linha de cabeçalho da classe cadastrada como produto ("DOCES ESPECIAIS", sob consulta);
      // BENTÔ CAKE e MINI MAÇÃ CARAMELIZADA têm o nome da classe e preço: são produtos
      !(normalizeText(p.nome) === normalizeText(p.classe || '') && semPrecoDefinido(p)) &&
      (!cat.parteDoNome || chaveNome(p.nome).split(' ').includes(cat.palavra))
    );
    let nomes = unicos(preferirSemRestricao(produtos, texto).map(p =>
      cat.agruparPor === 'classe'
        ? String(p.classe || '').trim().toUpperCase()
        : (p.grupo_variacao || familiaDoNome(p.nome)).toUpperCase()
    ));
    if (pedido.mini && nomes.some(n => n.startsWith('MINI '))) nomes = nomes.filter(n => n.startsWith('MINI '));
    opcoes.push(...nomes.sort((a, b) => a.localeCompare(b, 'pt-BR')));
  }
  return unicos(opcoes);
}

// A mensagem vai direto ao cliente (o Worker repassa): poucas opções, escritas
// igual em opcoes e no texto para não serem repetidas entre parênteses
function limitarOpcoes(todas: string[]) {
  const opcoes = todas.slice(0, LIMITE_OPCOES_CATEGORIA);
  const cortou = todas.length > opcoes.length;
  return {
    opcoes,
    lista: cortou ? `${opcoes.join(', ')}, entre outras opções` : listaOu(opcoes),
    extra: cortou ? { opcoes_todas: todas } : {}
  };
}

async function pendenciaCategoria(
  db: D1Database,
  canal: Canal,
  pedido: PedidoCategoria,
  nome: string,
  variacao: string
): Promise<PendenciaItem> {
  const { opcoes, lista, extra } = limitarOpcoes((await opcoesDaCategoria(db, canal, pedido, `${nome} ${variacao}`)).map(tituloProduto));
  const catalogos = listaOu(pedido.categorias.map(c => c.catalogo.toLowerCase()));
  const naoAchou = variacao ? `Não encontramos "${variacao}" entre os ${catalogos}. ` : '';
  const temos = opcoes.length ? ` Temos ${lista}.` : '';
  return {
    item: nome,
    campo: 'produto',
    codigo: 'CATEGORIA_INCOMPLETA',
    categoria: pedido.categorias.map(c => c.catalogo).join(', '),
    opcoes,
    ...extra,
    mensagem: `${naoAchou}Qual tipo você deseja para ${nome.toLowerCase()}?${temos}`,
    mensagem_agente: `"${nome}" é uma categoria, não um produto: pergunte o tipo e mantenha a quantidade pedida. Nada foi adicionado. Lista completa em opcoes_todas; o catálogo em PDF é o de ${pedido.categorias.map(c => c.catalogo).join(', ')}.`
  };
}

const semCategoria = (texto: string) => chaveNome(texto).split(' ').filter(t => t && !CATEGORIAS[t]).join(' ');
const CATALOGOS_POR_CLASSE = unicos(Object.values(CATEGORIAS).filter(c => c.agruparPor === 'classe').map(c => c.catalogo));
// "2 de cada sabor", "todos os sabores": a linha inteira
const PEDE_TODOS = /\b(tod[oa]s|cada)\b/;

// Linha do catálogo agrupada por classe ("Doces Simples", "camuflados", "mini trufas")
// com esse nome, ou null. Um produto da linha com esse mesmo nome e preço ("MINI MAÇÃ
// CARAMELIZADA") faz o texto valer como produto, não como linha.
async function linhaDoCatalogo(db: D1Database, canal: Canal, texto: string, ctx: ContextoCatalogo) {
  const pedido = semCategoria(texto);
  if (!pedido) return null;
  const cabecalho = (p: Produto) => normalizeText(p.nome) === normalizeText(p.classe || '') && semPrecoDefinido(p);
  for (const catalogo of CATALOGOS_POR_CLASSE) {
    const produtos = (await produtosDoCatalogo(db, canal, catalogo, ctx)).filter(p => semCategoria(p.classe || '') === pedido && !cabecalho(p));
    if (!produtos.length || produtos.some(p => semCategoria(p.nome) === pedido)) continue;
    // nome inteiro do cadastro ("Paçoca (Camuflada)"): reenviado, cai neste produto e não no de outra linha
    const nomes = unicos(preferirSemRestricao(produtos, pedido).map(p => (p.grupo_variacao || p.nome).toUpperCase()));
    return { catalogo, classe: String(produtos[0].classe).trim(), nomes };
  }
  return null;
}

// Linha pedida sem dizer os itens: pergunta quais itens dela e quantos de cada
async function pendenciaClasse(db: D1Database, canal: Canal, nome: string, variacao: string, ctx: ContextoCatalogo): Promise<PendenciaItem | null> {
  const linha = await linhaDoCatalogo(db, canal, `${nome} ${variacao}`, ctx);
  if (!linha) return null;
  const { catalogo, classe } = linha;
  const { opcoes, lista, extra } = limitarOpcoes(linha.nomes.map(tituloProduto));
  return {
    item: nome,
    campo: 'produto',
    codigo: 'CATEGORIA_INCOMPLETA',
    categoria: catalogo,
    classe,
    opcoes,
    ...extra,
    mensagem: `Quais ${classe.toLowerCase()} você deseja e quantos de cada? Temos ${lista}.`,
    mensagem_agente: `"${nome}" é a linha ${classe} do catálogo, não um produto. Nada foi adicionado: pergunte quais itens e quantos de cada. Para "X de cada", o item vai com variacao "todos os sabores".`
  };
}

// Siglas do espelho do sistema da loja, que revendedoras colam no pedido (tabela da
// Graciele, 16/11): DS = doce simples do tamanho da loja (M), DSG = o "tamanhão" da
// revenda (G), DSP = o festinha (P); DC = camuflado da loja (M), DCP = festinha (P).
// Camuflado não tem G. DC não diz a linha: "DC MORANGO AO LEITE" é doce especial.
const SIGLAS_DOCE = new Map<string, { tamanho?: string; linha?: string }>([
  ['ds', { tamanho: 'M', linha: 'Doces simples' }],
  ['dsp', { tamanho: 'P', linha: 'Doces simples' }],
  ['dsm', { tamanho: 'M', linha: 'Doces simples' }],
  ['dsg', { tamanho: 'G', linha: 'Doces simples' }],
  ['dc', { tamanho: 'M' }],
  ['dcp', { tamanho: 'P' }]
]);
function expandirSigla(entrada: EntradaItem): EntradaItem {
  const partes = /^(\S+)\s+(.+)$/.exec(String(entrada.nome || entrada.produto || '').trim());
  const sigla = partes && SIGLAS_DOCE.get(normalizeText(partes[1]).replace(/[^a-z]/g, ''));
  if (!partes || !sigla) return entrada;
  return {
    ...entrada,
    nome: partes[2],
    produto: undefined,
    tamanho: entrada.tamanho || sigla.tamanho,
    variacao: entrada.variacao || sigla.linha
  };
}

// "Morango camuflado" é o doce especial de morango (Graciele, 16/11): cobertura branca =
// MORANGO BRANCO (DOCE ESPECIAL), ao leite/preta = MORANGO AO LEITE. Sem dizer a
// cobertura, pergunta só entre os dois. Não há morango na linha dos camuflados.
const MORANGO_CAMUFLADO = /\bmorangos?\b.*\bcamuflad[oa]s?\b|\bcamuflad[oa]s?\b.*\bmorangos?\b/;
function morangoCamuflado(entrada: EntradaItem): EntradaItem | PendenciaItem | null {
  const nomeOriginal = String(entrada.nome || entrada.produto || '').trim();
  const texto = normalizeText(`${nomeOriginal} ${entrada.variacao || ''}`);
  if (!MORANGO_CAMUFLADO.test(texto)) return null;
  // morango cravejado é outro doce (R$ 8,00), mesmo listado embaixo de "Doces camuflados" (25/11)
  if (/\bcravejad[oa]s?\b/.test(texto)) return { ...entrada, nome: 'MORANGO CRAVEJADO', produto: undefined, variacao: '' };
  const nome = /\bbranc[oa]s?\b/.test(texto) ? 'MORANGO BRANCO (DOCE ESPECIAL)'
    : /\b(ao leite|leite|pret[oa]s?|escur[oa]s?|chocolate)\b/.test(texto) ? 'MORANGO AO LEITE'
    : '';
  if (nome) return { ...entrada, nome, produto: undefined, variacao: '' };
  const opcoes = ['MORANGO AO LEITE', 'MORANGO BRANCO (DOCE ESPECIAL)'];
  return {
    item: nomeOriginal,
    campo: 'variacao',
    codigo: 'VARIACAO_OBRIGATORIA',
    opcoes,
    mensagem: `Qual morango você deseja? ${listaOu(opcoes.map(tituloProduto))}.`
  };
}

// Linhas com sabores de mesmo nome em outras linhas: "castanha", "rosado", "uva branco" e
// "caju" existem no camuflado, no copinho trufado e/ou no doce simples. "Uva camuflada",
// "copinho trufado de cereja preto", ou o item com a linha na variação ("Camuflados: 4
// caju"), procura só naquela linha. Um sabor = esse produto, no tamanho pedido (ou o padrão
// do canal); vários ("uva": ao leite ou branco) = pergunta entre eles. Nada na linha ou só
// o nome da linha ("camuflados"): segue o fluxo normal.
const LINHAS_POR_PALAVRA: Array<{ classe: string; catalogo: string; palavras: RegExp }> = [
  { classe: 'doces camuflados', catalogo: 'Doces', palavras: /\bcamuflad[oa]s?\b/ },
  { classe: 'copinho trufado', catalogo: 'Doces', palavras: /\bcopinhos?\s+trufad[oa]s?\b/ },
  // "brigadeiro ao leite gourmet": a linha Doces gourmet; "torta brigadeiro gourmet" e
  // "brownie gourmet" não têm par na linha e seguem o fluxo normal
  { classe: 'doces gourmet', catalogo: 'Doces', palavras: /\bgourmets?\b/ }
];
const PALAVRAS_DE_LINHA = new Set(['camuflado', 'camuflada', 'copinho', 'trufado', 'trufada', 'gourmet']);
const semLinha = (texto: string) =>
  chaveNome(texto).split(' ').filter(t => t && !PALAVRAS_DE_LINHA.has(t) && !DESCRITORES.has(t)).join(' ');

function produtoNoTamanho(entrada: EntradaItem, produtos: Produto[], canal: Canal): EntradaItem | PendenciaItem {
  const pedido = normalizarTamanho(entrada.tamanho);
  // tamanho que não é P/M/G: o fluxo normal devolve o erro de sempre
  if (pedido === null) return { ...entrada, nome: produtos[0].nome, produto: undefined, variacao: '' };
  const tamanhos = ORDEM_TAMANHO.filter(t => produtos.some(p => tamanhoDoProduto(p) === t));
  let escolhido: Produto | undefined;
  if (!tamanhos.length) escolhido = produtos[0];
  else if (pedido) escolhido = produtos.find(p => tamanhoDoProduto(p) === pedido);
  else escolhido = TAMANHOS_PADRAO[canal].map(t => produtos.find(p => tamanhoDoProduto(p) === t)).find(Boolean)
    ?? (produtos.length === 1 ? produtos[0] : undefined);
  const nome = produtos[0].nome;
  if (!escolhido && pedido) {
    return { item: nome, campo: 'tamanho', codigo: 'TAMANHO_INVALIDO', opcoes: tamanhos,
      mensagem: `O ${nome} não tem o tamanho ${pedido}. Opções: ${listaOu(tamanhos)}.` };
  }
  if (!escolhido) {
    return { item: nome, campo: 'tamanho', codigo: 'TAMANHO_OBRIGATORIO', opcoes: tamanhos,
      mensagem: `Informe o tamanho do ${nome}: ${listaOu(tamanhos)}.` };
  }
  return { ...entrada, nome: escolhido.nome, produto: undefined, produto_id: escolhido.id, tamanho: tamanhoDoProduto(escolhido), variacao: '' };
}

async function itemDaLinha(db: D1Database, canal: Canal, entrada: EntradaItem, ctx: ContextoCatalogo): Promise<EntradaItem | PendenciaItem | null> {
  const nomeOriginal = String(entrada.nome || entrada.produto || '').trim();
  const textoPedido = `${nomeOriginal} ${entrada.variacao || ''}`;
  const daExpansao = !!entrada.linha_classe;
  const linhaPedida = daExpansao
    ? { classe: normalizeText(entrada.linha_classe!), catalogo: entrada.linha_catalogo || 'Doces' }
    : LINHAS_POR_PALAVRA.find(l => l.palavras.test(normalizeText(textoPedido)));
  if (!linhaPedida) return null;
  const pedido = semLinha(textoPedido);
  if (!pedido) return null;
  const linha = (await produtosDoCatalogo(db, canal, linhaPedida.catalogo, ctx))
    .filter(p => normalizeText(p.classe || '') === linhaPedida.classe);
  const exatos = linha.filter(p => semLinha(p.nome) === pedido);
  const candidatos = exatos.length || daExpansao ? exatos : linha.filter(p => contemTokens(semLinha(p.nome), pedido));
  const nomes = unicos(candidatos.map(p => p.nome));
  if (!nomes.length || (daExpansao && nomes.length > 1)) return null;
  if (nomes.length === 1) return produtoNoTamanho(entrada, candidatos, canal);
  return {
    item: nomeOriginal,
    campo: 'variacao',
    codigo: 'VARIACAO_OBRIGATORIA',
    opcoes: nomes,
    mensagem: `Qual ${tituloProduto(nomeOriginal).toLowerCase()} você deseja? ${listaOu(nomes.map(tituloProduto))}.`
  };
}

// "Quiche tamanho lanche", "empadão individual": é a versão unitária (QUICHES (Frango) e
// EMPADAS (Frango); sem lactose, a quiche "- porção"), não a vendida por kg
const PEDE_LANCHE = /\b(lanche|individua(l|is)|unitari[oa]s?)\b/;
const limparLanche = (texto: string) =>
  texto.replace(/\b(tamanho|lanche|individua(l|is)|unitari[oa]s?)\b/g, ' ').replace(/\s+/g, ' ').trim();
function versaoLanche(entrada: EntradaItem): EntradaItem | null {
  const [nomeNorm, tamanhoNorm, variacaoNorm] = [entrada.nome || entrada.produto, entrada.tamanho, entrada.variacao]
    .map(v => normalizeText(String(v || '')));
  if (!/\b(quiches?|empad(a|as|ao|oes))\b/.test(nomeNorm)) return null;
  if (![nomeNorm, tamanhoNorm, variacaoNorm].some(t => PEDE_LANCHE.test(t))) return null;
  const restricao = temRestricao(nomeNorm);
  let nome = limparLanche(nomeNorm).replace(/\bempad(a|as|ao|oes)\b/, restricao ? 'empada' : 'empadas');
  let variacao = PEDE_LANCHE.test(variacaoNorm) ? limparLanche(variacaoNorm) : String(entrada.variacao || '');
  if (/\bquiches?\b/.test(nome)) {
    if (restricao) variacao = `${variacao} porcao`.trim();
    else nome = nome.replace(/\bquiches?\b/, 'quiches');
  }
  return {
    ...entrada,
    nome: nome.toUpperCase(),
    produto: undefined,
    tamanho: PEDE_LANCHE.test(tamanhoNorm) ? '' : entrada.tamanho,
    variacao
  };
}
// lanche sem sabor dito: a pergunta mostra só as opções unitárias
function soUnitarias(p: PendenciaItem): PendenciaItem {
  const detalhe = (p.opcoes_detalhe || []).filter(o => o.unidade !== 'kg');
  if (!detalhe.length || detalhe.length === p.opcoes_detalhe!.length) return p;
  const opcoes = unicos(detalhe.map(o => o.rotulo));
  return { ...p, opcoes, opcoes_detalhe: detalhe, mensagem: `Qual opção de ${p.item}? ${listaOu(opcoes)}.` };
}

// "Mini assado" sem "sem lactose": o cliente chama assim os mini salgados assados em geral
// (linha Mini porções: pastel de forno, empada, quiche, folhado, trouxinha, delícia) ou só o
// pastel de forno. O único cadastro com esse nome é o MINI ASSADO SEM LACTOSE E SEM TRIGO,
// então a API pergunta qual, com as opções do sabor pedido (o sem lactose entra como opção).
const CLASSE_MINI_ASSADOS = 'mini porcoes';
const PRODUTO_MINI_ASSADO = /\b(pastel|pasteis|empadas?|quiches?|folhados?|trouxinhas?|delicias?|lactose)\b/;
const ehMiniAssado = (nome: string) => {
  const tokens = chaveNome(nome).split(' ');
  return tokens.includes('mini') && tokens.includes('assado') && !temRestricao(nome);
};
async function pendenciaMiniAssado(db: D1Database, canal: Canal, nome: string, sabor: string, ctx: ContextoCatalogo): Promise<PendenciaItem> {
  // sem lactose só se o cliente pediu (regra da casa: sem isso vale o tradicional)
  const linha = preferirSemRestricao((await produtosDoCatalogo(db, canal, 'Salgados', ctx))
    .filter(p => normalizeText(p.classe || '') === CLASSE_MINI_ASSADOS || chaveNome(p.nome).startsWith('mini assado ')), sabor)
    .sort((a, b) => a.id - b.id);
  const chaveSabor = chaveNome(sabor);
  // cadastro repetido com o mesmo nome aparece uma vez só
  const doSabor = chaveSabor
    ? linha.filter((p, i) => contemTokens(chaveNome(p.nome), chaveSabor) && linha.findIndex(o => normalizeText(o.nome) === normalizeText(p.nome)) === i)
    : [];
  // com o sabor: cada cadastro; sem ele (ou sabor que nenhum tem): as famílias
  const nomes = doSabor.length
    ? doSabor.map(p => tituloProduto(p.nome))
    : unicos(linha.map(p => tituloProduto(familiaDoNome(p.nome))));
  const { opcoes, lista, extra } = limitarOpcoes(nomes);
  const rotulos = new Map(doSabor.map(p => [p.id, tituloProduto(p.nome)]));
  const deSabor = doSabor.length ? ` de ${sabor.trim().toLowerCase()}` : '';
  const semSabor = chaveSabor && !doSabor.length ? `Não temos mini assado de ${sabor.trim().toLowerCase()}. ` : '';
  return {
    item: nome,
    campo: 'produto',
    codigo: 'CATEGORIA_INCOMPLETA',
    categoria: 'Salgados',
    opcoes,
    ...(doSabor.length ? { opcoes_detalhe: opcoesDetalhe(doSabor, rotulos) } : {}),
    ...extra,
    mensagem: `${semSabor}Qual mini assado${deSabor} você deseja? Temos ${lista}.`,
    mensagem_agente: '"Mini assado" pode ser qualquer mini salgado assado ou só o mini pastel de forno: pergunte qual e mantenha a quantidade. Nada foi adicionado.'
  };
}

// Cliente chama torta de bolo ("bolo de morango sem lactose" = TORTA MORANGO SEM LACTOSE):
// bolo que não existe ganha as tortas com o mesmo sabor como sugestão, nunca escolhida sozinha
// "bolo" entra aqui porque "bolinho" vira "bolo" nos sinônimos e não é sabor
const SO_RESTRICAO = new Set(['torta', 'bolo', 'sem', 'lactose', 'trigo', 'farinha', 'gluten']);
async function sugerirTortas(db: D1Database, canal: Canal, nome: string, variacao: string, p: PendenciaItem): Promise<PendenciaItem> {
  const texto = `${nome} ${variacao}`;
  if (!chaveNome(texto).split(' ').includes('bolo')) return p;
  const pedidos = unicos(tokensComparaveis(texto.replace(/\bbolos?\b/gi, 'torta')));
  // o sabor não vem do que é restrição: "sem leite" não é sabor (achava TORTA QUATRO LEITES)
  const sabores = unicos(tokensComparaveis(texto.replace(/\bbolos?\b/gi, 'torta').replace(/\bsem\s+(?:farinha\s+de\s+)?\S+/gi, ' ')))
    .filter(t => !SO_RESTRICAO.has(t));
  if (!sabores.length) return p;
  const pontos = (prod: Produto) => {
    const doProduto = new Set(tokensComparaveis(prod.nome));
    return { total: pedidos.filter(t => t !== 'torta' && doProduto.has(t)).length, sabor: sabores.some(t => doProduto.has(t)) };
  };
  const tortas = (await buscarProdutosPorAlgumaPalavra(db, pedidos, canal))
    .filter(prod => tokensComparaveis(prod.nome)[0] === 'torta')
    .map(prod => ({ prod, ...pontos(prod) }))
    .filter(c => c.sabor);
  if (!tortas.length) return p;
  const melhor = Math.max(...tortas.map(c => c.total));
  // nome mais curto primeiro: "bolo de morango" mostra a TORTA MORANGO antes das combinações
  const ordenadas = preferirSemRestricao(tortas.filter(c => c.total === melhor).map(c => c.prod), texto)
    .sort((a, b) => tokensComparaveis(a.nome).length - tokensComparaveis(b.nome).length);
  // torta com exatamente o sabor pedido ("bolo de morango" = TORTA MORANGO): pergunta só por ela,
  // sem lista de combinações (Graciele, 26/11)
  const saborDaTorta = (prod: Produto) => unicos(tokensComparaveis(prod.nome).filter(t => t !== 'torta' && !SO_RESTRICAO.has(t)));
  const mesmaTorta = ordenadas.find(prod => {
    const doProduto = saborDaTorta(prod);
    return doProduto.length === sabores.length && sabores.every(t => doProduto.includes(t));
  });
  const escolhidas = mesmaTorta ? [mesmaTorta] : ordenadas.slice(0, 3);
  const rotulos = new Map(escolhidas.map(t => [t.id, `${t.nome} - ${t.preco}${t.unidade === 'kg' ? '/kg' : ' a unidade'}`]));
  const lista = listaOu(escolhidas.map(t => rotulos.get(t.id)!));
  // o mesmo bolo sem o sabor pedido continua como opção; parecidos de outros sabores, não
  const mesmoBolo = p.codigo === 'VARIACAO_INVALIDA' ? p : { opcoes: [], opcoes_detalhe: [] };
  const temosEmBolo = mesmoBolo.opcoes?.length ? ` Em bolo temos ${listaOu(mesmoBolo.opcoes)}, sem ${variacao.toLowerCase()}.` : '';
  const pedido = `${nome}${variacao ? ` com ${variacao}` : ''}`.toLowerCase();
  return {
    ...p,
    codigo: 'PRODUTO_NAO_ENCONTRADO',
    opcoes: [...(mesmoBolo.opcoes || []), ...escolhidas.map(t => rotulos.get(t.id)!)],
    opcoes_detalhe: [...(mesmoBolo.opcoes_detalhe || []), ...opcoesDetalhe(escolhidas, rotulos)],
    mensagem: escolhidas.length === 1 && !temosEmBolo
      ? `Não temos "${pedido}", mas temos a ${tituloProduto(escolhidas[0].nome)} (${escolhidas[0].preco}${escolhidas[0].unidade === 'kg' ? '/kg' : ''}). Seria ela?`
      : `Em bolo não temos "${pedido}", mas em torta temos ${lista}.${temosEmBolo} Alguma dessas serve?`,
    mensagem_agente: 'Sugestões de torta (o cliente costuma chamar torta de bolo): só adicione a que o cliente escolher, reenviando com o produto_id.'
  };
}

// Quantidade mínima de venda por produto (Graciele, 26/11: vale o catálogo novo, fudges só acima
// de 20 unidades). Pelo começo do nome, para valer também nos dois canais.
const QUANTIDADES_MINIMAS: Array<[RegExp, number]> = [[/^fudges?\b/, 20]];
function quantidadeMinima(p: Produto): number {
  const nome = normalizeText(p.nome || '');
  return QUANTIDADES_MINIMAS.find(([regra]) => regra.test(nome))?.[1] || 0;
}

// Resolve produto + quantidade e monta o item. Falha = pendência (nada gravado).
export async function resolverItem(
  db: D1Database,
  canal: Canal,
  entrada: EntradaItem,
  ctx: ContextoCatalogo,
  exigirQuantidade: boolean,
  linhaConferida = false
): Promise<{ ok: true; item: ItemMontado; produto: Produto } | { ok: false; pendencia: PendenciaItem }> {
  if (!entrada.produto_id) entrada = expandirSigla(entrada);
  if (!entrada.produto_id) {
    const cesta = await cestaPeloNome(db, canal, String(entrada.nome || entrada.produto || ''), ctx);
    if (cesta) entrada = { ...entrada, nome: cesta, produto: undefined };
  }
  // doce "preto" é o ao leite (30/11: "6 doces de morango preto e 6 branco" virou copinho trufado no
  // preto e doce especial no branco). Só o copinho trufado tem PRETO no nome: ele continua quando o
  // cliente diz "copinho" (no nome ou na linha)
  // (a linha da expansão "2 de cada" também conta: os sabores da linha do copinho ficam no copinho)
  const textoDoPreto = normalizeText(`${entrada.nome || entrada.produto || ''} ${entrada.variacao || ''} ${entrada.linha_classe || ''}`);
  if (!entrada.produto_id && /\b(?:morangos?|uvas?)\s+pret[oa]s?\b/.test(textoDoPreto) && !/\bcopinhos?\b/.test(textoDoPreto)) {
    entrada = { ...entrada, nome: String(entrada.nome || entrada.produto || '').replace(/\bpret[oa]s?\b/gi, 'ao leite'), produto: undefined };
  }
  const camuflado = entrada.produto_id ? null : (morangoCamuflado(entrada) || await itemDaLinha(db, canal, entrada, ctx));
  if (camuflado && 'codigo' in camuflado) return { ok: false, pendencia: { ...camuflado, quantidade: entrada.quantidade } as PendenciaItem };
  if (camuflado) entrada = camuflado as EntradaItem;
  const lanche = entrada.produto_id ? null : versaoLanche(entrada);
  if (lanche) entrada = lanche;
  // gramas no tamanho ("80G" do MINI CHOCOTONE (Sem decoração 80g)) é a versão do produto,
  // não tamanho P/M/G nem peso em kg: vai para a variação (26/11)
  if (/^\s*\d+([.,]\d+)?\s*(g|gr|gramas?)\s*$/i.test(String(entrada.tamanho || ''))) {
    entrada = { ...entrada, tamanho: '', variacao: [entrada.variacao, String(entrada.tamanho).trim()].filter(Boolean).join(' ') };
  }
  const nome = String(entrada.nome || entrada.produto || '').trim();
  const tamanho = normalizarTamanho(entrada.tamanho);
  if (tamanho === null) {
    const pareceKg = /\d/.test(String(entrada.tamanho)) || normalizarUnidade(String(entrada.tamanho).replace(/[\d.,\s]/g, '')) !== null;
    return {
      ok: false,
      pendencia: {
        item: nome,
        campo: 'tamanho',
        codigo: 'TAMANHO_INVALIDO',
        opcoes: ORDEM_TAMANHO,
        mensagem: pareceKg
          ? `"${entrada.tamanho}" não é tamanho. Peso vai em quantidade com unidade "kg" (ex.: quantidade 2, unidade "kg"); tamanho aceita só P, M ou G.`
          : `Tamanho "${entrada.tamanho}" inválido. Use P, M ou G.`
      }
    };
  }

  const produtoIdBruto = entrada.produto_id ? parseInt(String(entrada.produto_id), 10) : null;
  const produtoId = produtoIdBruto && !isNaN(produtoIdBruto) ? produtoIdBruto : null;
  const variacao = String(entrada.variacao || '').trim();

  if (!produtoId && nome && ehMiniAssado(nome)) {
    // resposta à pergunta: a variação diz qual ("Mini pastéis de forno (Carne)", "o de empada")
    const v = normalizeText(variacao);
    if (PRODUTO_MINI_ASSADO.test(v)) {
      // "sem lactose frango" na variação: é o mini assado sem lactose, e o resto é o sabor
      const escolha = /\bmini\b/.test(v) ? { nome: variacao, variacao: '' }
        : temRestricao(v) ? { nome: 'MINI ASSADO SEM LACTOSE', variacao: v.replace(/\b(sem|lactose|trigo|gluten|e)\b/g, ' ').replace(/\s+/g, ' ').trim() }
        : { nome: `mini ${variacao}`, variacao: '' };
      return resolverItem(db, canal, { ...entrada, ...escolha }, ctx, exigirQuantidade);
    }
    const saborNoNome = chaveNome(nome).split(' ').filter(t => t !== 'mini' && t !== 'assado' && !DESCRITORES.has(t)).join(' ');
    return { ok: false, pendencia: await pendenciaMiniAssado(db, canal, nome, `${saborNoNome} ${variacao}`.trim(), ctx) };
  }
  if (!produtoId && nome) {
    const classe = await pendenciaClasse(db, canal, nome, variacao, ctx);
    if (classe) return { ok: false, pendencia: classe };
    // linha no nome e o item na variação ("DOCES ESPECIAIS" + "morango ao leite"): o item é a
    // variação, e a linha só escolhe entre cadastros de linhas diferentes (morango branco)
    const linha = variacao ? await linhaDoCatalogo(db, canal, nome, ctx) : null;
    const linhaNaVariacao = variacao ? await linhaDoCatalogo(db, canal, variacao, ctx) : null;
    if (linha && !linhaNaVariacao) {
      return resolverItem(db, canal, { ...entrada, nome: variacao, variacao: linha.classe }, ctx, exigirQuantidade);
    }
    // título de linha na variação ("FERRERO" + "Doces especiais", item escrito embaixo do
    // título errado): a linha só ajuda a escolher; se ela não servir, vale o item sem ela
    if (linhaNaVariacao && !linhaConferida) {
      const comLinha = await resolverItem(db, canal, entrada, ctx, exigirQuantidade, true);
      if (comLinha.ok || comLinha.pendencia.codigo !== 'VARIACAO_INVALIDA') return comLinha;
      return resolverItem(db, canal, { ...entrada, variacao: '' }, ctx, exigirQuantidade, true);
    }
  }

  // nome que é só categoria: sem variação pergunta o tipo; com ela, a variação diz o produto
  let nomeBusca = nome;
  let variacaoBusca = variacao;
  const categoria = !produtoId && nome ? await categoriaDoPedido(db, canal, nome) : null;
  if (categoria) {
    if (!semAcompanhantes(variacao).length) {
      return { ok: false, pendencia: await pendenciaCategoria(db, canal, categoria, nome, '') };
    }
    if (!categoria.parteDoNome) {
      nomeBusca = `${categoria.mini ? 'mini ' : ''}${variacao}`;
      variacaoBusca = '';
    }
  }

  let resolucao = await resolverProduto(db, canal, { nome: nomeBusca, produto_id: produtoId, tamanho, variacao: variacaoBusca }, ctx);
  // a opção escolhida veio na observação ("sem decoração 80g" para MINI CHOCOTONE): com ela
  // como variação acha o produto, em vez de repetir a mesma pergunta (26/11, conversa da Patrícia)
  const observacaoComoOpcao = String(entrada.observacao || '').trim();
  if (!resolucao.ok && resolucao.pendencia.codigo === 'VARIACAO_OBRIGATORIA' && !produtoId && !variacaoBusca && observacaoComoOpcao) {
    const pelaObservacao = await resolverProduto(db, canal, { nome: nomeBusca, produto_id: null, tamanho, variacao: observacaoComoOpcao }, ctx);
    if (pelaObservacao.ok) resolucao = pelaObservacao;
  }
  // não encontrado sem sugestão: tenta o núcleo do nome (com sugestão, ela já é a pergunta)
  if (!resolucao.ok && resolucao.pendencia.codigo === 'PRODUTO_NAO_ENCONTRADO' && !resolucao.pendencia.opcoes?.length && !produtoId && nomeBusca) {
    resolucao = await resolverPeloNucleo(db, canal, nomeBusca, tamanho, variacaoBusca, ctx);
  }
  // a variação levou a produto(s) de outra categoria ("salgadinho" + "coxinha" = só
  // coxinhas doces) ou a nenhum: pergunta de novo dentro da categoria
  if (categoria && !categoria.parteDoNome) {
    const naCategoria = (catalogo?: string) =>
      categoria.categorias.some(c => normalizeText(c.catalogo) === normalizeText(catalogo || ''));
    const fora = resolucao.ok
      ? !naCategoria(resolucao.produto.catalogo)
      : resolucao.pendencia.codigo === 'PRODUTO_NAO_ENCONTRADO' ||
        (!!resolucao.pendencia.opcoes_detalhe?.length && !resolucao.pendencia.opcoes_detalhe.some(o => naCategoria(o.catalogo)));
    if (fora) return { ok: false, pendencia: await pendenciaCategoria(db, canal, categoria, nome, variacao) };
  }
  // nome solto de torta ("macron", "alemã": a revenda escreve só o nome): se "torta X" acha o
  // produto, entra direto em vez de perguntar "Seria TORTA MACRON?" (Graciele, 26/11). Só para
  // pedido em kg ou poucas unidades sem tamanho de doce: "10 ferrero" continua sendo o doce
  const qtdPedida = Number(String(entrada.quantidade ?? '').replace(',', '.'));
  const pedidoEmKg = normalizarUnidade(String(entrada.unidade || '')) === 'kg';
  const pedidoDeTorta = pedidoEmKg || (!tamanho && (!qtdPedida || qtdPedida <= 3));
  // pedido em kg com nome de doce ("1kg de brigadeiro", "prestígio 2kg", "nozes 1kg"): doce não é
  // vendido por kg, então é a torta do sabor (antes: "vendido por unidade" ou pergunta entre doces)
  const kgEmProdutoDeUnidade = pedidoEmKg && (resolucao.ok
    ? normalizeText(String(resolucao.produto.unidade || '')) !== 'kg'
    : ['VARIACAO_OBRIGATORIA', 'UNIDADE_INVALIDA'].includes(resolucao.pendencia.codigo));
  if (!produtoId && nomeBusca && pedidoDeTorta && (kgEmProdutoDeUnidade || (!resolucao.ok && resolucao.pendencia.codigo === 'PRODUTO_NAO_ENCONTRADO'))
    && !/\b(?:tortas?|bolos?|doces?|salgad\w*|mini)\b/.test(normalizeText(nomeBusca))) {
    const comoTorta = await resolverProduto(db, canal, { nome: `torta ${nomeBusca}`, produto_id: null, tamanho, variacao: variacaoBusca }, ctx);
    if (comoTorta.ok && normalizeText(comoTorta.produto.catalogo || '') === 'tortas') resolucao = comoTorta;
  }
  // sabor no nome ("fudge de chocolate ao leite e castanhas", "cone de amendoim de pimenta"): o
  // começo é o produto e o resto, o sabor; vale só se assim achar o produto
  const partes = /^(.+?)\s+(?:de|com|sabor)\s+(.+)$/.exec(nomeBusca || '');
  // o produto escolhido não começa com o tipo pedido ("brigadeiro de chocolate" achava a BARRA DE
  // CHOCOLATE DE NATAL RECHEADA COM BRIGADEIRO, auditoria 26/11): o tipo pedido vem primeiro
  const tipoPedido = partes ? tokensComparaveis(partes[1]) : [];
  const comecaComTipo = (prod: Produto) => {
    const doProduto = tokensComparaveis(prod.nome);
    return tipoPedido.length > 0 && tipoPedido.every((t, i) => doProduto[i] === t);
  };
  const tipoErrado = resolucao.ok && partes && !comecaComTipo(resolucao.produto);
  const naoAchado = !resolucao.ok && resolucao.pendencia.codigo === 'PRODUTO_NAO_ENCONTRADO';
  if (partes && !produtoId && !variacaoBusca && (naoAchado || tipoErrado)) {
    // 1. o resto é o sabor do produto ("fudge de chocolate ao leite e castanhas" = FUDGES); o sabor
    //    vai para a observação pelo nome original do pedido, mais abaixo. Também cortando no último
    //    "de" ("cone de amendoim" + "pimenta"), desde que o produto comece com o tipo pedido
    const pelaParte = await resolverProduto(db, canal, { nome: partes[1], produto_id: null, tamanho, variacao: partes[2] }, ctx);
    const noUltimo = /^(.+)\s+(?:de|com|sabor)\s+(.+)$/.exec(nomeBusca || '');
    const pelaUltima = !(pelaParte.ok && comecaComTipo(pelaParte.produto)) && noUltimo && noUltimo[1] !== partes[1]
      ? await resolverProduto(db, canal, { nome: noUltimo[1], produto_id: null, tamanho, variacao: noUltimo[2] }, ctx)
      : null;
    if (pelaParte.ok && comecaComTipo(pelaParte.produto)) {
      resolucao = pelaParte;
    } else if (pelaUltima?.ok && comecaComTipo(pelaUltima.produto)) {
      resolucao = pelaUltima;
    } else if (/^(?:chocolate|coco|leite|leite condensado|leite ninho)$/.test(normalizeText(partes[2]))) {
      // 2. sabor que já é o do próprio doce ("brigadeiro de chocolate", "beijinho de coco"): o doce
      const soTipo = await resolverProduto(db, canal, { nome: partes[1], produto_id: null, tamanho, variacao: '' }, ctx);
      if (soTipo.ok && comecaComTipo(soTipo.produto)) resolucao = soTipo;
    }
  }
  if (!resolucao.ok && !produtoId && ['PRODUTO_NAO_ENCONTRADO', 'VARIACAO_INVALIDA'].includes(resolucao.pendencia.codigo)) {
    resolucao = { ok: false, pendencia: await sugerirTortas(db, canal, nome, variacao, resolucao.pendencia) };
  }
  if (!resolucao.ok) return lanche ? { ok: false, pendencia: soUnitarias(resolucao.pendencia) } : resolucao;
  const p = resolucao.produto;

  // doce com tamanho P/M/G não vira torta ou bolo por kg: "leite ninho" embaixo de "Doce simples
  // tamanho P" achava a torta LEITE NINHO E CREME DE AVELÃ (25/11). Sem "torta"/"bolo" no pedido,
  // não é esse produto: o sistema pergunta em vez de pedir os kg de uma torta
  // (só produto vendido por kg e sem tamanho: o QUINDIM, do catálogo de bolos, tem P e G)
  if (!produtoId && /^[PMG]$/i.test(String(tamanho || '').trim()) && ['tortas', 'bolos'].includes(normalizeText(p.catalogo || ''))
    && !p.tamanho && normalizeText(String(p.unidade || '')) === 'kg'
    && !/\b(?:tortas?|bolos?|rocamboles?|pudins?)\b/.test(normalizeText(`${nome} ${variacao}`))) {
    return {
      ok: false,
      pendencia: {
        item: nome,
        campo: 'produto',
        codigo: 'PRODUTO_NAO_ENCONTRADO',
        mensagem: `Não encontramos o doce "${nome}" no catálogo. Pode conferir o nome?`,
        mensagem_agente: `"${nome}" com tamanho de doce achou só ${p.nome} (${p.catalogo}, por kg), que não é doce: não adicione. Pergunte o nome ou ofereça o catálogo de doces.`
      }
    };
  }

  // preço sempre do banco; zero só é aceito em produto sob consulta
  if (!semPrecoDefinido(p) && !(Number(p.preco_numerico) > 0)) {
    return {
      ok: false,
      pendencia: {
        item: p.nome,
        campo: 'preco',
        codigo: 'PRECO_INDISPONIVEL',
        atendimento_humano: true,
        mensagem: `O ${p.nome} está sem preço no catálogo. Encaminhe para um atendente.`
      }
    };
  }

  const qtd = resolverQuantidade(p, entrada, exigirQuantidade);
  if (!qtd.ok) return qtd;
  // quantidade mínima de venda (catálogo da Linha Presente 2027: fudges "acima de 20 unidades")
  const minimo = quantidadeMinima(p);
  if (minimo && qtd.quantidade < minimo) {
    return {
      ok: false,
      pendencia: {
        item: nome,
        campo: 'quantidade',
        codigo: 'QUANTIDADE_MINIMA',
        quantidade_minima: minimo,
        mensagem: `${tituloProduto(p.nome)} é vendido a partir de ${minimo} unidades. Quantos você deseja (mínimo ${minimo})?`
      } as PendenciaItem
    };
  }
  // descricao_personalizacao (tema, decoração, frase) entra na observação: não pode se perder
  // doce fino é um produto só para todos os modelos: o modelo que o cliente pediu
  // ("concha fechada branca") vai na observação para a produção saber qual fazer
  const modeloDoceFino = normalizeText(p.classe || '') === 'doces finos' && !/^(doces?\s+finos?|dfs?)$/.test(normalizeText(nome))
    ? `Modelo: ${nome}` : '';
  // cookies gourmet: um produto para avelã, brigadeiro, maracujá e red velvet; o sabor vai na observação
  const saborCookie = p.nome === 'COOKIES GOURMET'
    ? (/\b(avela|brigadeiro|maracuja|red(?:\s+velvet)?)\b/.exec(normalizeText(`${nome} ${variacao}`))?.[1] || '') : '';
  const SABORES_COOKIE: Record<string, string> = { avela: 'avelã', maracuja: 'maracujá', red: 'red velvet' };
  const observacaoCookie = saborCookie ? `Sabor: ${SABORES_COOKIE[saborCookie] || saborCookie}` : '';
  // produto com os sabores na lista do recheio ("Cebola e salsa; Churrasco; Pimenta; Tradicional"):
  // o sabor pedido não escolhe outro produto, então vai na observação para não se perder
  // (vale o sabor dito na variação ou no nome; a opção mais longa ganha: "ao leite com amendoim" antes de "ao leite")
  const opcoesSabor = String(p.recheio || '').split(';').map(o => o.trim())
    .filter(o => o && !/^(grande|pequeno|medio|opcao\b)/.test(normalizeText(o)));
  const textoPedido = ` ${normalizeText(`${nome} ${variacao || ''}`)} `;
  const saborDaLista = opcoesSabor.length > 1
    ? opcoesSabor.filter(o => textoPedido.includes(` ${normalizeText(o)} `))
      .sort((a, b) => b.length - a.length)[0]
    : undefined;
  const observacaoSabor = saborDaLista ? `Sabor: ${saborDaLista}` : '';
  const observacao = unicos([modeloDoceFino, observacaoCookie, observacaoSabor, entrada.observacao, entrada.descricao_personalizacao].map(v => String(v || '').trim())).join('; ');
  return { ok: true, item: montarItem(p, qtd.quantidade, qtd.unidade, observacao), produto: p };
}

// Orientação para o agente quando o produto entra mas precisa de revisão humana
export function avisoProduto(p: Produto) {
  if (p.personalizado === 1) {
    return {
      item: p.nome,
      codigo: 'PRODUTO_PERSONALIZADO',
      tipo_personalizado: p.tipo_personalizado || null,
      precisa_atendimento_humano: true,
      mensagem_agente: classificarPreco(p) === 'fixo'
        ? 'Produto personalizado com preço fixo: colete os detalhes da personalização (tema, decoração, frase/mensagem) e registre em observacao. Pode seguir e fechar o pedido normalmente; a equipe comercial revisa os detalhes antes da produção.'
        : 'Produto personalizado sem preço fechado: colete os detalhes da personalização e registre em observacao. Não informe nem calcule preço: o valor será confirmado pela equipe comercial. Pode seguir e fechar o pedido normalmente; a equipe comercial revisa antes da produção.'
    };
  }
  if (semPrecoDefinido(p)) {
    return {
      item: p.nome,
      codigo: 'PRODUTO_SOB_CONSULTA',
      precisa_atendimento_humano: true,
      mensagem_agente: `${AVISO_PRECO_SOB_CONSULTA} Não informe nem calcule preço para este item.`
    };
  }
  return null;
}

// --- carrinho ---

function mesmoItem(a: any, b: any): boolean {
  if (a.produto_id && b.produto_id) return Number(a.produto_id) === Number(b.produto_id);
  return normalizeText(a.nome) === normalizeText(b.nome) && (a.tamanho || '').toUpperCase() === (b.tamanho || '').toUpperCase();
}

// Junta itens novos ao carrinho. "somar" acumula a quantidade de itens iguais;
// "substituir" troca a quantidade (só o endpoint antigo de item usa).
export function mesclarItens(itensAtuais: any[], novos: ItemMontado[], modo: 'somar' | 'substituir' = 'somar'): any[] {
  const itens = itensAtuais.map(i => ({ ...i }));
  for (const novo of novos) {
    const idx = itens.findIndex(i => mesmoItem(i, novo));
    if (idx < 0) {
      itens.push({ ...novo });
      continue;
    }
    const atual = itens[idx];
    const quantidade = modo === 'substituir' ? novo.quantidade : arred(Number(atual.quantidade || 0) + novo.quantidade, 3);
    const observacao = modo === 'substituir' || !atual.observacao
      ? (novo.observacao || atual.observacao)
      : (novo.observacao && novo.observacao !== atual.observacao ? `${atual.observacao}; ${novo.observacao}` : atual.observacao);
    itens[idx] = {
      ...atual,
      ...novo,
      quantidade,
      subtotal: arred(quantidade * novo.preco_numerico),
      ...(observacao ? { observacao } : {}),
      ...(novo.personalizado ? { aprovado: atual.aprovado === true } : {})
    };
  }
  return itens;
}

export type ModoAtualizacao = 'somar' | 'substituir';
export type OperacaoItem = 'adicionado' | 'somado' | 'substituido';

// "somar" (padrão) acumula com o item igual do carrinho; "substituir" troca a
// quantidade/peso dele ("a torta queria de 1,5 kg"). null = valor desconhecido.
export function normalizarModo(valor: any): ModoAtualizacao | null {
  const v = normalizeText(String(valor || ''));
  if (!v || v === 'somar' || v === 'adicionar') return 'somar';
  if (v === 'substituir' || v === 'alterar' || v === 'atualizar') return 'substituir';
  return null;
}

// Aplica os itens na ordem, cada um com o seu modo, e diz o que houve com cada um
export function aplicarItens(itensAtuais: any[], novos: ItemMontado[], modos: ModoAtualizacao[]) {
  let itens = itensAtuais;
  const operacoes: OperacaoItem[] = novos.map((novo, i) => {
    const existia = itens.some(item => mesmoItem(item, novo));
    const modo = modos[i] || 'somar';
    itens = mesclarItens(itens, [novo], modo);
    return !existia ? 'adicionado' : modo === 'substituir' ? 'substituido' : 'somado';
  });
  return { itens, operacoes };
}

export function totalItens(itens: any[]): number {
  return arred(itens.reduce((soma, i) => soma + (Number(i.subtotal) || 0), 0));
}

// Itens atuais do carrinho. Carrinho de pedido já fechado não é reaproveitado.
export function itensDoCarrinho(carrinho: Carrinho | null): any[] {
  if (!carrinho || carrinho.status === 'convertido' || Number(carrinho.fechado_pelo_consultor) === 1 || !carrinho.itens_json) return [];
  try {
    const itens = JSON.parse(carrinho.itens_json);
    return Array.isArray(itens) ? itens : [];
  } catch {
    return [];
  }
}

// Canal da requisição contra o do carrinho: não mistura preço de Cliente e Revenda
export function conferirCanal(valor: any, carrinho: Carrinho | null) {
  if (!valor) {
    return {
      sucesso: false,
      codigo: 'CANAL_OBRIGATORIO',
      campo: 'canal',
      opcoes: ['Cliente', 'Revenda'],
      mensagem: 'Informe o canal: Cliente ou Revenda. Revenda só para cliente com revenda aprovada no cadastro; nos demais casos, Cliente.'
    };
  }
  const canal = normalizarCanal(valor);
  if (!canal) {
    return { sucesso: false, codigo: 'CANAL_INVALIDO', campo: 'canal', opcoes: ['Cliente', 'Revenda'], mensagem: `Canal "${valor}" inválido. Use Cliente ou Revenda.` };
  }
  const canalCarrinho = normalizarCanal(carrinho?.canal);
  if (canalCarrinho && canalCarrinho !== canal && itensDoCarrinho(carrinho).length > 0) {
    return {
      sucesso: false,
      codigo: 'CANAL_DIVERGENTE',
      campo: 'canal',
      mensagem: `O carrinho já tem itens do canal ${canalCarrinho}. Para trocar para ${canal}, limpe o carrinho antes.`
    };
  }
  return canal;
}

// --- lote ---

export interface DadosEncomenda {
  data_encomenda?: string;
  retirada_ou_entrega?: string;
  loja?: string;
  periodo_entrega?: string;
  horario_entrega?: string;
}

function campoDoCodigoHorario(codigo?: string): string {
  if (!codigo) return 'horario_entrega';
  if (codigo.startsWith('DATA_') || codigo === 'ATENDIMENTO_HUMANO_NECESSARIO' || codigo === 'ENTREGA_DOMINGO' || codigo === 'DOMINGO_SEM_ENCOMENDA' || codigo === 'PEDIDO_DOMINGO_FORA_PRAZO') return 'data_encomenda';
  if (codigo.startsWith('PERIODO_')) return 'periodo_entrega';
  return 'horario_entrega';
}

export function dadosEncomendaDoCorpo(body: any): DadosEncomenda {
  const texto = (v: any) => (v === undefined || v === null ? '' : String(v).trim());
  const horario = texto(body.horario_entrega);
  return {
    data_encomenda: texto(body.data_encomenda),
    retirada_ou_entrega: texto(body.retirada_ou_entrega),
    loja: texto(body.loja),
    // só o horário ("às 14h"): o período sai dele
    periodo_entrega: texto(body.periodo_entrega) || periodoDoHorario(horario),
    horario_entrega: horario
  };
}

// Pendências de data/horário/forma de entrega. Só valida o que veio: se nenhum
// dos três (data, período, horário) veio, a validação fica para o fechamento.
export function validarDadosEncomenda(dados: DadosEncomenda): Pendencia[] {
  const pendencias: Pendencia[] = [];
  const forma = normalizeText(dados.retirada_ou_entrega || '');
  if (forma && forma !== 'retirada' && forma !== 'entrega') {
    pendencias.push({
      campo: 'retirada_ou_entrega',
      codigo: 'RETIRADA_OU_ENTREGA_INVALIDO',
      opcoes: ['retirada', 'entrega'],
      mensagem: 'retirada_ou_entrega deve ser "retirada" ou "entrega".'
    });
  }
  if (dados.data_encomenda || dados.periodo_entrega || dados.horario_entrega) {
    const v = validarDataHorarioPedido({
      data_encomenda: dados.data_encomenda,
      retirada_ou_entrega: dados.retirada_ou_entrega,
      periodo_entrega: dados.periodo_entrega,
      horario_entrega: dados.horario_entrega
    });
    if (!v.valido) {
      pendencias.push({
        campo: campoDoCodigoHorario(v.codigo),
        codigo: v.codigo || 'HORARIO_INVALIDO',
        mensagem: v.mensagem || v.erro || 'Data/horário inválido.',
        ...(v.atendimento_humano ? { atendimento_humano: true } : {})
      });
    }
  }
  return pendencias;
}

export type ResultadoLote =
  | { ok: false; resposta: Record<string, any> }
  | { ok: true; canal: Canal; itens: ItemMontado[]; modos: ModoAtualizacao[]; avisos: any[]; dados: DadosEncomenda };

const OPCOES_MODO = ['somar', 'substituir'];

// Valida a lista inteira. Não grava nada. Devolve TODAS as pendências de uma vez.
export async function validarLote(db: D1Database, body: any, carrinho: Carrinho | null): Promise<ResultadoLote> {
  const canal = conferirCanal(body.canal, carrinho);
  if (typeof canal !== 'string') return { ok: false, resposta: canal };

  const recebidas: EntradaItem[] = Array.isArray(body.itens) ? body.itens : [];
  const ctx = novoContextoCatalogo();
  // "camuflados 2 de cada sabor": um item por sabor da linha, com a quantidade e o tamanho
  // pedidos; a pendência de um deles aponta para o item recebido (origem)
  const entradas: EntradaItem[] = [];
  const origens: number[] = [];
  for (const [origem, entrada] of recebidas.entries()) {
    const linha = !entrada?.produto_id && PEDE_TODOS.test(normalizeText(String(entrada?.variacao || '')))
      ? await linhaDoCatalogo(db, canal, String(entrada.nome || entrada.produto || ''), ctx)
      : null;
    for (const nome of linha ? linha.nomes : [null]) {
      entradas.push(nome && linha ? { ...entrada, nome, produto: undefined, variacao: '', linha_classe: linha.classe, linha_catalogo: linha.catalogo } : entrada);
      origens.push(origem);
    }
  }
  if (entradas.length === 0) {
    return { ok: false, resposta: { sucesso: false, codigo: 'ITENS_OBRIGATORIOS', mensagem: 'Envie a lista de itens em "itens".' } };
  }
  if (entradas.length > LIMITE_ITENS_LOTE) {
    return { ok: false, resposta: { sucesso: false, codigo: 'LOTE_MUITO_GRANDE', mensagem: `Envie no máximo ${LIMITE_ITENS_LOTE} itens por lote.` } };
  }

  // modo do lote inteiro; cada item pode ter o seu
  const modoLote = normalizarModo(body.modo_atualizacao);
  if (!modoLote) {
    return {
      ok: false,
      resposta: {
        sucesso: false,
        codigo: 'MODO_ATUALIZACAO_INVALIDO',
        campo: 'modo_atualizacao',
        opcoes: OPCOES_MODO,
        mensagem: 'modo_atualizacao deve ser "somar" (padrão) ou "substituir".'
      }
    };
  }

  const dados = dadosEncomendaDoCorpo(body);
  const pendencias: Pendencia[] = validarDadosEncomenda(dados);
  const itens: ItemMontado[] = [];
  const modos: ModoAtualizacao[] = [];
  const avisos: any[] = [];

  for (let i = 0; i < entradas.length; i++) {
    const entrada = entradas[i] || {};
    const indice = origens[i];
    const modo = String(entrada.modo_atualizacao ?? '').trim() ? normalizarModo(entrada.modo_atualizacao) : modoLote;
    if (!modo) {
      pendencias.push({
        indice,
        item: String(entrada.nome || entrada.produto || ''),
        campo: 'modo_atualizacao',
        codigo: 'MODO_ATUALIZACAO_INVALIDO',
        opcoes: OPCOES_MODO,
        mensagem: 'modo_atualizacao deve ser "somar" (padrão) ou "substituir".'
      });
      continue;
    }
    const r = await resolverItem(db, canal, entrada, ctx, true);
    if (!r.ok) {
      const qtd = parseQuantidadeItem(entrada.quantidade);
      pendencias.push({
        indice,
        ...r.pendencia,
        item: r.pendencia.item || String(entrada.nome || entrada.produto || ''),
        quantidade: qtd.valida && qtd.informada ? qtd.valor : null
      });
      continue;
    }
    itens.push(r.item);
    modos.push(modo);
    const aviso = avisoProduto(r.produto);
    if (aviso) avisos.push({ indice, ...aviso });
  }

  if (pendencias.length) {
    return {
      ok: false,
      resposta: {
        sucesso: false,
        codigo: 'ITENS_PENDENTES',
        mensagem: 'Nenhum item foi adicionado. Resolva as pendências e envie a lista completa novamente.',
        pendencias,
        itens_validos: itens.length,
        itens_recebidos: recebidas.length
      }
    };
  }
  return { ok: true, canal, itens, modos, avisos, dados };
}

// --- idempotência ---

async function sha256(texto: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return Array.from(new Uint8Array(hash)).map(b => b.toString(16).padStart(2, '0')).join('');
}

// sourceMessageId direto, ou o hash dos IDs humanos do lote (ordem não importa)
export async function idMensagemOrigem(body: any): Promise<string> {
  const direto = String(body.sourceMessageId || body.source_message_id || '').trim();
  if (direto) return direto;
  const lista = body.sourceMessageIds || body.source_message_ids;
  if (Array.isArray(lista) && lista.length) {
    const ids = lista.map((x: any) => String(x).trim()).filter(Boolean).sort();
    if (ids.length) return `sha256:${await sha256(ids.join('|'))}`;
  }
  return '';
}

export async function obterOperacao(db: D1Database, conversationId: string, sourceMessageId: string, tipo: string): Promise<any | null> {
  const row = await db.prepare(`
    SELECT resposta_json FROM chatbot_operacoes
    WHERE conversation_id = ? AND source_message_id = ? AND tipo_operacao = ?
  `).bind(conversationId, sourceMessageId, tipo).first<{ resposta_json: string }>();
  if (!row) return null;
  try { return JSON.parse(row.resposta_json); } catch { return {}; }
}

// INSERT sem OR IGNORE: na corrida de duas chamadas iguais, a segunda falha
// na chave primária e o batch inteiro (incluindo o carrinho) é desfeito.
export function stmtRegistrarOperacao(
  db: D1Database,
  conversationId: string,
  sourceMessageId: string,
  tipo: string,
  requestId: string,
  resposta: any
): D1PreparedStatement {
  return db.prepare(`
    INSERT INTO chatbot_operacoes (conversation_id, source_message_id, tipo_operacao, request_id, resposta_json)
    VALUES (?, ?, ?, ?, ?)
  `).bind(conversationId, sourceMessageId, tipo, requestId || null, JSON.stringify(resposta));
}

export function respostaDuplicada(anterior: any) {
  return { ...anterior, sucesso: true, duplicado: true, mensagem: 'Esta operação já foi processada.' };
}

export function ehViolacaoUnica(erro: any): boolean {
  return /UNIQUE constraint failed|PRIMARY KEY/i.test(String(erro?.message || erro));
}

// --- relatório de cadastros conflitantes (revisão comercial) ---

export function relatorioConflitosCatalogo(produtos: Produto[]) {
  const ativos = produtos.filter(p => p.ativo === 1);
  const resumo = (p: Produto) => ({
    id: p.id, nome: p.nome, tamanho: p.tamanho || '', preco: p.preco,
    unidade: p.unidade || '', classe: p.classe || '', recheio: p.recheio || '', grupo_variacao: p.grupo_variacao || ''
  });
  const conflitos: any[] = [];

  const porNome = new Map<string, Produto[]>();
  for (const p of ativos) {
    const k = `${p.canal}|${p.nome_normalizado || normalizeText(p.nome)}`;
    porNome.set(k, [...(porNome.get(k) || []), p]);
  }
  for (const membros of porNome.values()) {
    if (membros.length < 2) continue;
    const comTam = membros.filter(p => p.tamanho);
    const semTam = membros.filter(p => !p.tamanho);
    const base = { canal: membros[0].canal, nome: membros[0].nome, produtos: membros.map(resumo) };
    if (comTam.length && semTam.length) {
      conflitos.push({ tipo: 'TAMANHO_MISTO', ...base, descricao: 'Mesmo nome com cadastros com e sem tamanho: o pedido sem tamanho é ambíguo.' });
    } else if (semTam.length > 1) {
      const precos = new Set(semTam.map(p => Number(p.preco_numerico)));
      conflitos.push(precos.size > 1
        ? { tipo: 'VARIACAO_SEM_COLUNA', ...base, descricao: 'Mesmo nome, sem tamanho e com preços diferentes: a variação não está numa coluna própria.' }
        : { tipo: 'DUPLICADO', ...base, descricao: 'Mesmo nome e mesmo preço, sem tamanho: possível cadastro repetido.' });
    } else {
      const tams = comTam.map(p => p.tamanho.toUpperCase());
      if (new Set(tams).size < tams.length) {
        conflitos.push({ tipo: 'TAMANHO_REPETIDO', ...base, descricao: 'Mais de um cadastro com o mesmo nome e tamanho.' });
      }
    }
  }

  // tamanho escrito no nome ("TORTA DECORADA P") sem grupo_variacao
  const tamanhoNoNome = new Map<string, Produto[]>();
  for (const p of ativos) {
    const m = /^(.*\S)\s+([PMG])$/i.exec(p.nome.trim());
    if (!m || p.grupo_variacao) continue;
    const k = `${p.canal}|${normalizeText(m[1])}`;
    tamanhoNoNome.set(k, [...(tamanhoNoNome.get(k) || []), p]);
  }
  for (const membros of tamanhoNoNome.values()) {
    if (membros.length < 2) continue;
    conflitos.push({
      tipo: 'TAMANHO_NO_NOME',
      canal: membros[0].canal,
      nome: membros[0].nome.replace(/\s+[PMG]$/i, ''),
      produtos: membros.map(resumo),
      descricao: 'Tamanho escrito no nome e sem grupo_variacao: pedido pelo nome base fica ambíguo.'
    });
  }

  // mesmo produto com tamanhos diferentes entre Cliente e Revenda
  const tamanhosPorCanal = new Map<string, Record<string, Set<string>>>();
  for (const p of ativos) {
    if (!p.tamanho) continue;
    const k = p.nome_normalizado || normalizeText(p.nome);
    const reg = tamanhosPorCanal.get(k) || {};
    (reg[p.canal] = reg[p.canal] || new Set()).add(p.tamanho.toUpperCase());
    tamanhosPorCanal.set(k, reg);
  }
  for (const [k, reg] of tamanhosPorCanal) {
    const cli = Array.from(reg.Cliente || []).sort().join(',');
    const rev = Array.from(reg.Revenda || []).sort().join(',');
    if (cli && rev && cli !== rev) {
      const nome = ativos.find(p => (p.nome_normalizado || normalizeText(p.nome)) === k)!.nome;
      conflitos.push({
        tipo: 'TAMANHOS_DIFERENTES_ENTRE_CANAIS',
        nome,
        tamanhos: { Cliente: tamanhosOrdenadosLista(reg.Cliente), Revenda: tamanhosOrdenadosLista(reg.Revenda) },
        descricao: 'O mesmo produto tem tamanhos diferentes no Cliente e na Revenda.'
      });
    }
  }

  return { total: conflitos.length, conflitos };
}

function tamanhosOrdenadosLista(s?: Set<string>): string[] {
  return Array.from(s || []).sort((a, b) => ORDEM_TAMANHO.indexOf(a) - ORDEM_TAMANHO.indexOf(b));
}
