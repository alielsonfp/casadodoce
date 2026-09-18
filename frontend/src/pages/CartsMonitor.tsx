import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Cart } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import {
  Clock,
  ExternalLink,
  MessageSquare,
  Phone,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  User
} from 'lucide-react';

export const CartsMonitor: React.FC = () => {
  const queryClient = useQueryClient();
  const [statusFiltro, setStatusFiltro] = useState('todos');

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['carrinhos', statusFiltro],
    queryFn: () => api.getCarts(statusFiltro),
    refetchInterval: 15000
  });

  const deleteCartMutation = useMutation({
    mutationFn: (chave: string) => api.deleteCart(chave),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['carrinhos'] });
    }
  });

  const carrinhos = data?.carrinhos || [];

  const handleRecoverWhatsApp = (carrinho: Cart) => {
    let fone = (carrinho.telefone || '').replace(/\D/g, '');
    if (!fone) return;
    if (!fone.startsWith('55') && fone.length <= 11) {
      fone = `55${fone}`;
    }

    let itensTexto = '';
    try {
      const itens = JSON.parse(carrinho.itens_json || '[]');
      itensTexto = itens.map((i: any) => `${i.quantidade}x ${i.nome}`).join(', ');
    } catch {
      itensTexto = 'seus itens selecionados';
    }

    const msg = `Olá, ${carrinho.cliente || 'tudo bem'}! Notamos que você iniciou um pedido na *Casa do Doce* (${itensTexto}) no total de *R$ ${carrinho.total_parcial.toFixed(2)}*, mas ainda não finalizou. Gostaria de tirar alguma dúvida ou concluir a sua encomenda? 🍰✨`;
    const url = `https://wa.me/${fone}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header com Filtros e Contador */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/20 to-vinho/30 border border-amber-500/30 flex items-center justify-center text-amber-300">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Monitor de Conversas e Carrinhos</h3>
            <p className="text-xs text-slate-400">
              {carrinhos.length} {carrinhos.length === 1 ? 'conversa rastreada' : 'conversas rastreadas'} no Chatvolt
            </p>
          </div>
        </div>

        {/* Filtros de Status */}
        <div className="flex items-center gap-2">
          <select
            value={statusFiltro}
            onChange={e => setStatusFiltro(e.target.value)}
            className="px-3.5 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
          >
            <option value="todos">Todos os Carrinhos</option>
            <option value="aberto">Em Aberto (Ativos)</option>
            <option value="abandonado">Abandonados</option>
            <option value="convertido">Convertidos em Pedido</option>
          </select>
        </div>
      </div>

      {/* Grid de Carrinhos */}
      {carrinhos.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800">
          <ShoppingBag className="w-12 h-12 mx-auto text-slate-600 mb-3" />
          <h4 className="text-sm font-semibold text-slate-300">Nenhum carrinho registrado no momento</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Assim que clientes adicionarem itens pelo bot do WhatsApp/Chatvolt, as conversas serão listadas aqui em tempo real.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {carrinhos.map(cart => {
            let itensList: any[] = [];
            try {
              itensList = JSON.parse(cart.itens_json || '[]');
            } catch {}

            return (
              <div
                key={cart.chave}
                className="glass-panel rounded-2xl p-5 border border-slate-700/80 hover:border-amber-500/40 transition-all flex flex-col justify-between space-y-4 shadow-lg"
              >
                {/* Header do Card */}
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 font-bold text-xs">
                        {cart.cliente ? cart.cliente.charAt(0).toUpperCase() : 'C'}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white leading-tight">
                          {cart.cliente || 'Cliente não identificado'}
                        </h4>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {cart.telefone || cart.chave}
                        </span>
                      </div>
                    </div>
                    <StatusBadge status={cart.status} size="sm" />
                  </div>

                  {/* Detalhes da Encomenda */}
                  {(cart.retirada_ou_entrega || cart.loja) && (
                    <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-400 mb-3">
                      <span className="font-semibold text-slate-300">{cart.retirada_ou_entrega || 'Retirada'}</span>
                      {cart.loja && ` • ${cart.loja}`}
                      {cart.data_encomenda && ` • Para ${cart.data_encomenda}`}
                    </div>
                  )}

                  {/* Itens do Carrinho */}
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      Itens Adicionados:
                    </div>
                    {itensList.length === 0 ? (
                      <div className="text-xs text-slate-500 italic">Carrinho vazio</div>
                    ) : (
                      <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                        {itensList.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-xs py-1 border-b border-slate-800/60 last:border-none"
                          >
                            <span className="text-slate-200 truncate mr-2">
                              {item.quantidade}x {item.nome} {item.tamanho ? `(${item.tamanho})` : ''}
                            </span>
                            <span className="font-mono text-dourado-light whitespace-nowrap">
                              R$ {(item.subtotal || 0).toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Total e Ações */}
                <div className="pt-3 border-t border-slate-800/80 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[10px] text-slate-400">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(cart.ultima_atualizacao || '').toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                    <div className="text-sm font-bold text-white">
                      Total: R$ {cart.total_parcial.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Botão de Recuperar no WhatsApp */}
                    <button
                      onClick={() => handleRecoverWhatsApp(cart)}
                      disabled={!cart.telefone}
                      className="flex-1 py-2 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all disabled:opacity-30"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Recuperar via WhatsApp</span>
                      <ExternalLink className="w-3 h-3 opacity-70" />
                    </button>

                    {/* Descartar Carrinho */}
                    <button
                      onClick={() => deleteCartMutation.mutate(cart.chave)}
                      title="Remover carrinho"
                      className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-500/30 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
