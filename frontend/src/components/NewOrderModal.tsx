import React, { useState } from 'react';
import { Order, OrderStatus } from '../types';
import { api } from '../services/api';
import { PlusCircle, X } from 'lucide-react';

interface NewOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOrderCreated: () => void;
}

export const NewOrderModal: React.FC<NewOrderModalProps> = ({
  isOpen,
  onClose,
  onOrderCreated
}) => {
  const [cliente, setCliente] = useState('');
  const [telefone, setTelefone] = useState('');
  const [tipo, setTipo] = useState<'Retirada' | 'Entrega'>('Retirada');
  const [loja, setLoja] = useState('Loja Centro');
  const [endereco, setEndereco] = useState('');
  const [itensLista, setItensLista] = useState('');
  const [totalFinal, setTotalFinal] = useState('');
  const [dataEncomenda, setDataEncomenda] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [status, setStatus] = useState<OrderStatus>('Em Produção');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cliente || !telefone || !itensLista || !totalFinal) {
      setErro('Preencha os campos obrigatórios: Cliente, Telefone, Itens e Valor Total.');
      return;
    }

    setSalvando(true);
    setErro('');

    try {
      await api.createOrder({
        cliente,
        telefone,
        retirada_ou_entrega: tipo,
        loja: tipo === 'Retirada' ? loja : '',
        endereco: tipo === 'Entrega' ? endereco : '',
        itens_lista: itensLista,
        total_final: parseFloat(totalFinal.replace(',', '.')),
        data_encomenda: dataEncomenda || undefined,
        observacoes,
        status
      });

      onOrderCreated();
      onClose();
    } catch (err: any) {
      setErro(err.message || 'Falha ao salvar novo pedido.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111827] border border-slate-700/80 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#161f30]">
          <div className="flex items-center gap-2 text-dourado">
            <PlusCircle className="w-5 h-5" />
            <h3 className="font-semibold text-white">Criar Pedido Manual</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {erro && (
            <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl">
              {erro}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Nome do Cliente *
              </label>
              <input
                type="text"
                required
                value={cliente}
                onChange={e => setCliente(e.target.value)}
                placeholder="Ex: Maria Silva"
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-dourado"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Telefone / WhatsApp *
              </label>
              <input
                type="text"
                required
                value={telefone}
                onChange={e => setTelefone(e.target.value)}
                placeholder="Ex: 11988887777"
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-dourado"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Tipo do Pedido
              </label>
              <select
                value={tipo}
                onChange={e => setTipo(e.target.value as any)}
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-dourado"
              >
                <option value="Retirada">Retirada em Loja</option>
                <option value="Entrega">Entrega / Delivery</option>
              </select>
            </div>

            {tipo === 'Retirada' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Loja de Retirada
                </label>
                <select
                  value={loja}
                  onChange={e => setLoja(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-dourado"
                >
                  <option value="Loja Centro">Loja Centro</option>
                  <option value="Loja Jardins">Loja Jardins</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Endereço Completo
                </label>
                <input
                  type="text"
                  value={endereco}
                  onChange={e => setEndereco(e.target.value)}
                  placeholder="Rua, número, complemento e bairro"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-dourado"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Lista de Itens (1 por linha) *
            </label>
            <textarea
              required
              rows={3}
              value={itensLista}
              onChange={e => setItensLista(e.target.value)}
              placeholder="Ex:&#10;1x Torta Holandesa (G) - R$ 120,00&#10;20x Brigadeiro (P) - R$ 34,00"
              className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-xl text-sm font-mono text-white placeholder-slate-500 focus:outline-none focus:border-dourado"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Valor Total (R$) *
              </label>
              <input
                type="text"
                required
                value={totalFinal}
                onChange={e => setTotalFinal(e.target.value)}
                placeholder="Ex: 154,00"
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white font-semibold placeholder-slate-500 focus:outline-none focus:border-dourado"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Data de Encomenda
              </label>
              <input
                type="date"
                value={dataEncomenda}
                onChange={e => setDataEncomenda(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-dourado"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Status Inicial
              </label>
              <select
                value={status}
                onChange={e => setStatus(e.target.value as any)}
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-dourado"
              >
                <option value="Aguardando Pagamento">Aguardando Pagamento</option>
                <option value="Em Produção">Em Produção</option>
                <option value="Pronto">Pronto</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">
              Observações Adicionais
            </label>
            <input
              type="text"
              value={observacoes}
              onChange={e => setObservacoes(e.target.value)}
              placeholder="Ex: Cliente pediu vela de aniversário ou embalagem presente"
              className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-dourado"
            />
          </div>

          {/* Footer de ações */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="px-5 py-2 text-sm font-semibold rounded-xl bg-gradient-to-r from-vinho to-vinho-light hover:brightness-110 text-white shadow-lg shadow-vinho/30 border border-vinho-light/40 transition-all disabled:opacity-50"
            >
              {salvando ? 'Salvando Pedido...' : 'Salvar Pedido'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
