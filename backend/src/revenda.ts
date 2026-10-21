// Autorização do canal Revenda. PF/PJ é dado cadastral; quem libera preço,
// catálogo e carrinho de Revenda é clientes.revenda_aprovada, marcado pela
// equipe no painel. A variável "canal" do Chatvolt não vale como prova: o
// agente pode tê-la preenchido. Sem cliente identificado, Revenda é negada.
import { Carrinho, Cliente } from './types.js';
import { buscarClientePorTelefone, obterCarrinho } from './db.js';
import { Canal, normalizarCanal } from './carrinhoLote.js';

export const MENSAGEM_REVENDA_NAO_AUTORIZADA =
  'Este cliente ainda não está autorizado para o canal Revenda. Siga como Cliente ou encaminhe para triagem de Revenda.';

export const respostaRevendaNaoAutorizada = (motivo: string) => ({
  sucesso: false,
  codigo: 'REVENDA_NAO_AUTORIZADA',
  campo: 'canal',
  canal_permitido: 'Cliente',
  motivo,
  mensagem: MENSAGEM_REVENDA_NAO_AUTORIZADA,
  erro: MENSAGEM_REVENDA_NAO_AUTORIZADA
});

export const respostaCanalInvalido = (valor: any) => ({
  sucesso: false,
  codigo: 'CANAL_INVALIDO',
  campo: 'canal',
  opcoes: ['Cliente', 'Revenda'],
  mensagem: `Canal "${valor}" inválido. Use Cliente ou Revenda.`,
  erro: `Canal "${valor}" inválido. Use Cliente ou Revenda.`
});

export const revendaAprovada = (cliente: Pick<Cliente, 'revenda_aprovada'> | null | undefined) =>
  Number(cliente?.revenda_aprovada) === 1;

// Campos de identificação que os endpoints do chatbot recebem
export const identificacaoDaRequisicao = (params: any) => ({
  telefone: String(params?.telefone || params?.phone || '').trim(),
  conversationId: String(params?.conversationId || params?.conversation_id || '').trim()
});

export type AutorizacaoCanal =
  | { ok: true; canal: Canal | null; cliente: Cliente | null }
  | { ok: false; resposta: Record<string, any> };

// Única regra de canal para todos os endpoints do chatbot.
// Canal ausente passa (o endpoint decide o padrão ou exige o campo);
// Cliente passa; Revenda só com cliente encontrado pelo telefone e aprovado.
// Telefone: o da chamada ou, sem ele, o já gravado no carrinho da conversa.
export async function verificarAutorizacaoRevenda(
  db: D1Database,
  { telefone, conversationId, canal }: { telefone?: string; conversationId?: string; canal?: any }
): Promise<AutorizacaoCanal> {
  if (canal === undefined || canal === null || String(canal).trim() === '') {
    return { ok: true, canal: null, cliente: null };
  }
  const normalizado = normalizarCanal(canal);
  if (!normalizado) return { ok: false, resposta: respostaCanalInvalido(canal) };
  if (normalizado === 'Cliente') return { ok: true, canal: 'Cliente', cliente: null };

  if (!telefone && conversationId) {
    telefone = (await obterCarrinho(db, conversationId))?.telefone || '';
  }
  if (!telefone) return { ok: false, resposta: respostaRevendaNaoAutorizada('TELEFONE_AUSENTE') };
  const cliente = await buscarClientePorTelefone(db, telefone);
  if (!cliente) return { ok: false, resposta: respostaRevendaNaoAutorizada('CLIENTE_NAO_ENCONTRADO') };
  if (!revendaAprovada(cliente)) return { ok: false, resposta: respostaRevendaNaoAutorizada('REVENDA_NAO_APROVADA') };
  return { ok: true, canal: 'Revenda', cliente };
}

// Canal de um carrinho a fechar: o gravado nele ou, em carrinho antigo sem
// canal, Revenda se algum item for de produto do canal Revenda.
export async function canalDoCarrinho(db: D1Database, carrinho: Carrinho | null, itens: any[]): Promise<Canal> {
  const gravado = normalizarCanal(carrinho?.canal);
  if (gravado) return gravado;
  const ids = itens.map(i => Number(i?.produto_id)).filter(id => id > 0);
  if (ids.length === 0) return 'Cliente';
  const r = await db.prepare(`
    SELECT COUNT(*) AS total FROM produtos
    WHERE LOWER(canal) = 'revenda' AND id IN (${ids.map(() => '?').join(', ')})
  `).bind(...ids).first<{ total: number }>();
  return (r?.total || 0) > 0 ? 'Revenda' : 'Cliente';
}

// Variável do Chatvolt ainda sem valor chega como o próprio nome: "{{canal}}"
const VARIAVEL_SEM_VALOR = /^\{\{.*\}\}$/;

// Canal da chamada quando o agente não informa: o do carrinho (já decidido) ou,
// sem ele, Revenda para o telefone de cliente com revenda_aprovada e Cliente
// para o resto, inclusive contato sem cadastro. Canal informado passa como veio
// (verificarAutorizacaoRevenda continua barrando Revenda não aprovada).
export async function canalDaChamada(
  db: D1Database,
  { canal, telefone, conversationId }: { canal?: any; telefone?: string; conversationId?: string },
  carrinho?: Carrinho | null
): Promise<any> {
  const informado = String(canal ?? '').trim();
  if (informado && !VARIAVEL_SEM_VALOR.test(informado)) return canal;
  if (carrinho === undefined) carrinho = conversationId ? await obterCarrinho(db, conversationId) : null;
  const doCarrinho = normalizarCanal(carrinho?.canal);
  if (doCarrinho) return doCarrinho;
  const tel = telefone || carrinho?.telefone || '';
  const cliente = tel ? await buscarClientePorTelefone(db, tel) : null;
  return revendaAprovada(cliente) ? 'Revenda' : 'Cliente';
}
