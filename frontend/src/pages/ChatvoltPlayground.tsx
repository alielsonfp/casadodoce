import React, { useState } from 'react';
import {
  Bot,
  CakeSlice,
  Check,
  Clock,
  Copy,
  FileText,
  MinusCircle,
  Play,
  Send,
  ShoppingCart,
  Trash2,
  Zap
} from 'lucide-react';

export const ChatvoltPlayground: React.FC = () => {
  const [selectedTool, setSelectedTool] = useState<string>('buscar_produtos');
  const [conversationId, setConversationId] = useState('cmu6q3om700012v6xmwt4jxzg');
  const [termoBusca, setTermoBusca] = useState('torta holandesa');
  const [produtoRemover, setProdutoRemover] = useState('BRIGADEIRO');
  const [canal, setCanal] = useState('Cliente');
  const [catalogoChave, setCatalogoChave] = useState('tortas_cliente');
  const [mensagemBot, setMensagemBot] = useState('Aqui está o Catálogo de Tortas da Casa do Doce em PDF! 🍰📄');

  const [executando, setExecutando] = useState(false);
  const [resposta, setResposta] = useState<any>(null);
  const [latenciaMs, setLatenciaMs] = useState<number | null>(null);
  const [copiado, setCopiado] = useState(false);

  const handleExecute = async () => {
    setExecutando(true);
    setResposta(null);
    setLatenciaMs(null);

    const inicio = performance.now();
    let url = '/api/chatbot/';
    let method = 'POST';
    let body: any = null;

    try {
      if (selectedTool === 'buscar_produtos') {
        url = `/api/chatbot/produtos?termo=${encodeURIComponent(termoBusca)}&canal=${canal}`;
        method = 'GET';
      } else if (selectedTool === 'consultar_carrinho') {
        url = `/api/chatbot/carrinho?conversationId=${encodeURIComponent(conversationId)}`;
        method = 'GET';
      } else if (selectedTool === 'remover_item') {
        url = '/api/chatbot/carrinho/remover-item';
        method = 'POST';
        body = JSON.stringify({
          conversationId,
          nome: produtoRemover
        });
      } else if (selectedTool === 'limpar_carrinho') {
        url = '/api/chatbot/limpar-carrinho';
        method = 'POST';
        body = JSON.stringify({
          conversationId
        });
      } else if (selectedTool === 'status_atendimento') {
        url = '/health';
        method = 'GET';
      } else if (selectedTool === 'enviar_catalogo') {
        url = '/api/chatbot/enviar-catalogo';
        method = 'POST';
        body = JSON.stringify({
          conversationId,
          catalogo: catalogoChave,
          canal,
          mensagem: mensagemBot
        });
      }

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        body
      });

      const fim = performance.now();
      setLatenciaMs(Math.round(fim - inicio));

      const json = await res.json().catch(() => ({ statusText: res.statusText }));
      setResposta(json);
    } catch (err: any) {
      const fim = performance.now();
      setLatenciaMs(Math.round(fim - inicio));
      setResposta({ erro: err.message });
    } finally {
      setExecutando(false);
    }
  };

  const handleCopyJson = () => {
    if (!resposta) return;
    navigator.clipboard.writeText(JSON.stringify(resposta, null, 2));
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header do Playground */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-vinho/40 to-dourado/30 border border-dourado/30 flex items-center justify-center text-dourado-light">
            <Bot className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Simulador de Ferramentas (Chatvolt Tools)</h3>
            <p className="text-xs text-slate-400">
              Teste as chamadas da IA do WhatsApp, valide respostas e meça a latência do Cloudflare Worker.
            </p>
          </div>
        </div>

        {latenciaMs !== null && (
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold">
            <Zap className="w-4 h-4 text-emerald-400" />
            <span>Latência: {latenciaMs} ms</span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Painel de Controle à Esquerda */}
        <div className="lg:col-span-5 space-y-4">
          <div className="glass-panel p-5 rounded-2xl border border-slate-700/80 space-y-4 shadow-lg">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-2">
                Selecione a Ferramenta do Bot:
              </label>
              <div className="space-y-1.5">
                {[
                  { id: 'buscar_produtos', label: '1. Buscar Produtos no Catálogo', icon: CakeSlice },
                  { id: 'consultar_carrinho', label: '2. Consultar Carrinho da Conversa', icon: ShoppingCart },
                  { id: 'remover_item', label: '3. Remover Item do Carrinho', icon: MinusCircle },
                  { id: 'limpar_carrinho', label: '4. Limpar / Esvaziar Carrinho', icon: Trash2 },
                  { id: 'enviar_catalogo', label: '5. Enviar Catálogo em PDF (WhatsApp)', icon: FileText },
                  { id: 'status_atendimento', label: '6. Verificar Horário & Loja Aberta', icon: Clock }
                ].map(tool => {
                  const Icon = tool.icon;
                  const isSel = selectedTool === tool.id;
                  return (
                    <button
                      key={tool.id}
                      onClick={() => setSelectedTool(tool.id)}
                      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        isSel
                          ? 'bg-vinho/70 text-white border border-vinho-light font-semibold shadow-md'
                          : 'bg-slate-900/80 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${isSel ? 'text-dourado' : 'text-slate-400'}`} />
                      <span>{tool.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Parâmetros Específicos da Ferramenta Selecionada */}
            <div className="pt-3 border-t border-slate-800 space-y-3">
              {selectedTool === 'buscar_produtos' && (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Termo de Busca:
                    </label>
                    <input
                      type="text"
                      value={termoBusca}
                      onChange={e => setTermoBusca(e.target.value)}
                      placeholder="Ex: torta, brigadeiro, cenoura..."
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Canal de Atendimento:
                    </label>
                    <select
                      value={canal}
                      onChange={e => setCanal(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
                    >
                      <option value="Cliente">Cliente (Varejo)</option>
                      <option value="Revenda">Revenda (Atacado)</option>
                    </select>
                  </div>
                </>
              )}

              {(selectedTool === 'consultar_carrinho' || selectedTool === 'remover_item' || selectedTool === 'limpar_carrinho' || selectedTool === 'enviar_catalogo') && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Conversation ID (Chatvolt):
                  </label>
                  <input
                    type="text"
                    value={conversationId}
                    onChange={e => setConversationId(e.target.value)}
                    placeholder="cmu6q3om700012v6xmwt4jxzg"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs font-mono text-white focus:outline-none focus:border-dourado"
                  />
                </div>
              )}

              {selectedTool === 'remover_item' && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Nome do Produto a Remover:
                  </label>
                  <input
                    type="text"
                    value={produtoRemover}
                    onChange={e => setProdutoRemover(e.target.value)}
                    placeholder="Ex: BRIGADEIRO"
                    className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>
              )}

              {selectedTool === 'enviar_catalogo' && (
                <>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Catálogo em PDF:
                    </label>
                    <select
                      value={catalogoChave}
                      onChange={e => setCatalogoChave(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
                    >
                      <option value="tortas_cliente">Catálogo de Tortas (Cliente)</option>
                      <option value="doces_cliente">Catálogo de Doces (Cliente)</option>
                      <option value="bolos_cliente">Catálogo de Bolos (Cliente)</option>
                      <option value="salgados_cliente">Catálogo de Salgados (Cliente)</option>
                      <option value="cestas_cliente">Catálogo de Cestas (Cliente)</option>
                      <option value="linha_presente_cliente">Catálogo Linha Presente (Cliente)</option>
                      <option value="natal_cliente">Catálogo de Natal (Cliente)</option>
                      <option value="tortas_revenda">Catálogo de Tortas (Revenda)</option>
                      <option value="doces_revenda">Catálogo de Doces (Revenda)</option>
                      <option value="bolos_revenda">Catálogo de Bolos (Revenda)</option>
                      <option value="salgados_revenda">Catálogo de Salgados (Revenda)</option>
                      <option value="cestas_revenda">Catálogo de Cestas (Revenda)</option>
                      <option value="natal_revenda">Catálogo de Natal (Revenda)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      Mensagem de Acompanhamento:
                    </label>
                    <input
                      type="text"
                      value={mensagemBot}
                      onChange={e => setMensagemBot(e.target.value)}
                      className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
                    />
                  </div>
                </>
              )}

              <button
                onClick={handleExecute}
                disabled={executando}
                className="w-full mt-3 py-2.5 px-4 rounded-xl bg-gradient-to-r from-vinho to-vinho-light hover:brightness-110 text-white font-semibold text-xs shadow-lg shadow-vinho/30 border border-vinho-light/40 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 text-dourado-light fill-current" />
                <span>{executando ? 'Executando Chamada...' : 'Executar Ferramenta'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Visualizador de Resposta JSON à Direita */}
        <div className="lg:col-span-7 flex flex-col">
          <div className="glass-panel rounded-2xl border border-slate-700/80 shadow-lg flex-1 flex flex-col overflow-hidden">
            {/* Header da Resposta */}
            <div className="px-5 py-3 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
                <span className="text-xs font-semibold text-white">Payload de Resposta (JSON)</span>
              </div>
              {resposta && (
                <button
                  onClick={handleCopyJson}
                  className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
                >
                  {copiado ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiado ? 'Copiado!' : 'Copiar'}</span>
                </button>
              )}
            </div>

            {/* Conteúdo JSON */}
            <div className="p-4 flex-1 bg-[#090d16] font-mono text-xs overflow-auto max-h-[500px]">
              {resposta ? (
                <pre className="text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {JSON.stringify(resposta, null, 2)}
                </pre>
              ) : (
                <div className="h-full flex items-center justify-center text-slate-600 text-xs italic">
                  Selecione uma ferramenta e clique em "Executar Ferramenta" para visualizar a resposta em tempo real.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
