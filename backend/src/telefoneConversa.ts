// As ferramentas do Chatvolt às vezes mandam o texto "{user-phone-number}" (ou
// nada) no lugar do telefone. Sem o número, Revenda é negada e o cliente não é
// achado. Antes das rotas do chatbot, o telefone sem dígitos vira o telefone do
// contato da conversa: o do carrinho, o já guardado ou o lido no Chatvolt.
import { Env } from './types.js';
import { obterCarrinho } from './db.js';
import { ehConversaChatvolt, obterTelefoneConversaChatvolt } from './chatvolt.js';

const CAMPOS_TELEFONE = ['telefone', 'phone'];
const LIMITE_CHATVOLT_MS = 4000;
const VALIDADE_CACHE_S = 86400;

const temDigito = (valor: unknown) => /\d/.test(String(valor ?? ''));

async function telefoneDaConversa(env: Env, conversationId: string): Promise<string | null> {
  const chaveCache = `telefone_conversa:${conversationId}`;
  
  // 1. Tenta do KV primeiro (economiza leitura no D1 a cada mensagem do bot)
  const guardado = await env.KV_CACHE?.get(chaveCache).catch(() => null);
  if (temDigito(guardado)) return guardado as string;

  // 2. Se não estiver no KV, busca no carrinho (D1) e salva no KV
  const doCarrinho = (await obterCarrinho(env.DB, conversationId).catch(() => null))?.telefone;
  if (temDigito(doCarrinho)) {
    await env.KV_CACHE?.put(chaveCache, String(doCarrinho), { expirationTtl: VALIDADE_CACHE_S }).catch(() => {});
    return String(doCarrinho);
  }

  // 3. Fallback: Chatvolt API
  if (!env.CHATVOLT_API_KEY) return null;
  const doChatvolt = await obterTelefoneConversaChatvolt(conversationId, env.CHATVOLT_API_KEY, LIMITE_CHATVOLT_MS);
  console.log(`[Telefone] ${conversationId}: telefone pela conversa = ${doChatvolt || 'não encontrado'}`);
  if (!temDigito(doChatvolt)) return null;
  await env.KV_CACHE?.put(chaveCache, String(doChatvolt), { expirationTtl: VALIDADE_CACHE_S }).catch(() => {});
  return String(doChatvolt);
}

export async function comTelefoneDaConversa(req: Request, env: Env): Promise<Request> {
  const url = new URL(req.url);
  if (!url.pathname.startsWith('/api/chatbot') && url.pathname !== '/') return req;

  const ehJson = req.method !== 'GET' && (req.headers.get('content-type') || '').includes('application/json');
  const body: any = ehJson ? await req.clone().json().catch(() => null) : null;
  const campos: Record<string, any> = body && typeof body === 'object' && !Array.isArray(body)
    ? body
    : Object.fromEntries(url.searchParams);

  const semNumero = CAMPOS_TELEFONE.filter(k => k in campos && !temDigito(campos[k]));
  if (semNumero.length === 0) return req;

  const conversationId = String(campos.conversationId || campos.conversation_id || req.headers.get('conversationId') || '');
  if (!ehConversaChatvolt(conversationId)) return req;
  const telefone = await telefoneDaConversa(env, conversationId);
  if (!telefone) return req;

  if (campos === body) {
    for (const k of semNumero) body[k] = telefone;
    const headers = new Headers(req.headers);
    headers.delete('content-length');
    return new Request(req.url, { method: req.method, headers, body: JSON.stringify(body) });
  }
  for (const k of semNumero) url.searchParams.set(k, telefone);
  return new Request(url.toString(), req);
}
