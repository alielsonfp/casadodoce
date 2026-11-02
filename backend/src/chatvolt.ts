export interface ChatvoltAttachment {
  url: string;
  name: string;
  mimeType: string;
  size?: number;
}

export interface ChatvoltMessageResponse {
  success: boolean;
  message?: any;
  error?: string;
}

// Mensagem na conversa; anexo null = só texto
export async function dispararEnvioChatvolt(
  conversationId: string,
  anexo: ChatvoltAttachment | null,
  mensagemTexto: string,
  apiKey: string
): Promise<ChatvoltMessageResponse> {
  if (!conversationId) {
    return { success: false, error: 'conversationId não informado.' };
  }

  const endpoint = `https://api.chatvolt.ai/conversation/message/conversationId/${encodeURIComponent(conversationId)}`;
  const payload = {
    message: mensagemTexto,
    ...(anexo ? { attachments: [anexo] } : {})
  };

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload)
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      return {
        success: false,
        error: `Chatvolt HTTP ${response.status}: ${JSON.stringify(data)}`
      };
    }

    return {
      success: true,
      message: data
    };
  } catch (err: any) {
    return {
      success: false,
      error: `Falha ao conectar na API da Chatvolt: ${err.message}`
    };
  }
}

// ID de conversa do Chatvolt (cuid: "c" + data em base 36 + aleatório). O prefixo
// muda com o tempo ("cmu..." até 08/10/2026, depois "cmv..."), por isso não fixar.
// Telefone e IDs de teste ("teste-lote-...") ficam de fora.
export function ehConversaChatvolt(id: string | undefined | null): id is string {
  return /^c[a-z0-9]{20,31}$/.test(String(id || ''));
}

export async function salvarVariavelChatvolt(
  conversationId: string,
  varName: string,
  varValue: string,
  apiKey: string
): Promise<boolean> {
  if (!conversationId || !varName) return false;

  const endpoint = 'https://api.chatvolt.ai/variables';
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        conversationId,
        varName,
        varValue
      })
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function obterVariaveisChatvolt(
  conversationId: string,
  apiKey: string
): Promise<Array<{ varName: string; varValue: string }> | null> {
  if (!conversationId) return null;

  const endpoint = `https://api.chatvolt.ai/variables/${encodeURIComponent(conversationId)}`;
  try {
    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

// Limite de tempo opcional (ms): a chamada que passar dele falha como erro de rede.
// Quem roda dentro de uma ferramenta do agente usa, porque o Chatvolt corta a
// ferramenta aos 30 s e às vezes a API dele fica lenta.
const prazo = (timeoutMs?: number) => (timeoutMs ? AbortSignal.timeout(Math.max(1, timeoutMs)) : undefined);

// Etapas do CRM em que a conversa está agora (ids); null se não deu para consultar
export async function obterEtapasChatvolt(
  conversationId: string,
  apiKey: string,
  timeoutMs?: number
): Promise<string[] | null> {
  if (!conversationId) return null;
  try {
    const res = await fetch(`https://api.chatvolt.ai/conversation/${encodeURIComponent(conversationId)}`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      signal: prazo(timeoutMs)
    });
    if (!res.ok) return null;
    const conversa: any = await res.json();
    const etapas = Array.isArray(conversa?.crmScenarioConversations) ? conversa.crmScenarioConversations : [];
    return etapas.map((e: any) => e?.step?.id).filter(Boolean);
  } catch {
    return null;
  }
}

// Telefone do contato da conversa; null se não deu para consultar
export async function obterTelefoneConversaChatvolt(
  conversationId: string,
  apiKey: string,
  timeoutMs?: number
): Promise<string | null> {
  if (!conversationId) return null;
  try {
    const res = await fetch(`https://api.chatvolt.ai/conversation/${encodeURIComponent(conversationId)}`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      signal: prazo(timeoutMs)
    });
    if (!res.ok) return null;
    const conversa: any = await res.json();
    const contatos = Array.isArray(conversa?.participantsContacts) ? conversa.participantsContacts : [];
    return contatos.map((p: any) => p?.phoneNumber).find(Boolean) || null;
  } catch {
    return null;
  }
}

// Últimas mensagens da conversa, da mais antiga para a mais nova; null se não deu para ler
export async function obterMensagensChatvolt(
  conversationId: string,
  apiKey: string,
  quantidade = 10,
  timeoutMs?: number
): Promise<{ from: string; text: string; createdAt: string }[] | null> {
  if (!conversationId) return null;
  try {
    const res = await fetch(`https://api.chatvolt.ai/conversation/${encodeURIComponent(conversationId)}/messages/${quantidade}`, {
      method: 'GET',
      headers: { 'Authorization': `Bearer ${apiKey}` },
      signal: prazo(timeoutMs)
    });
    if (!res.ok) return null;
    const dados: any = await res.json();
    const lista = Array.isArray(dados) ? dados : Array.isArray(dados?.messages) ? dados.messages : [];
    return lista
      .map((m: any) => ({ from: String(m?.from || ''), text: String(m?.text || ''), createdAt: String(m?.createdAt || '') }))
      .sort((a: any, b: any) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  } catch {
    return null;
  }
}

// Move a conversa para uma etapa do CRM do Chatvolt (por padrão sem a mensagem inicial da etapa)
export async function moverEtapaChatvolt(
  conversationId: string,
  destStepId: string,
  apiKey: string,
  enviarMensagemInicial = false,
  timeoutMs?: number
): Promise<boolean> {
  if (!conversationId || !destStepId) return false;
  try {
    const res = await fetch('https://api.chatvolt.ai/crm/step/move', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({ conversationId, destStepId, shouldSendInitialMessage: enviarMensagemInicial }),
      signal: prazo(timeoutMs)
    });
    return res.ok;
  } catch {
    return false;
  }
}

// Liga ou desliga a IA da conversa (desligada, a resposta que o agente está
// escrevendo não sai: assim a passagem de um agente para outro fica limpa)
export async function definirIaChatvolt(
  conversationId: string,
  enabled: boolean,
  apiKey: string,
  timeoutMs?: number
): Promise<boolean> {
  if (!conversationId) return false;
  try {
    const res = await fetch(`https://api.chatvolt.ai/conversations/${encodeURIComponent(conversationId)}/set-ai-enabled`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({ enabled }),
      signal: prazo(timeoutMs)
    });
    return res.ok;
  } catch {
    return false;
  }
}
