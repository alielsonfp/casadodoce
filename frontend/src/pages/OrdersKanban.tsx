import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Order, OrderStatus } from '../types';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';
import { ThermalReceiptModal } from '../components/ThermalReceiptModal';
import { quandoDoPedido } from '../utils/pedido';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Filter,
  Layers,
  MapPin,
  Phone,
  Printer,
  RefreshCw,
  Search,
  Store,
  Table as TableIcon,
  Trash2,
  Truck,
  UserCheck
} from 'lucide-react';

export const OrdersKanban: React.FC = () => {
  const { role } = useAuth();
  const queryClient = useQueryClient();

  // Estados de Filtro
  const [dataFiltro, setDataFiltro] = useState('');
  const [lojaFiltro, setLojaFiltro] = useState('todas');
  const [tipoFiltro, setTipoFiltro] = useState('todos');
  const [busca, setBusca] = useState('');
  const [viewMode, setViewMode] = useState<'kanban' | 'tabela'>('kanban');
  const [baixandoCsv, setBaixandoCsv] = useState(false);

  // Estado para impressão de comanda
  const [pedidoParaImprimir, setPedidoParaImprimir] = useState<Order | null>(null);

  // Consulta de pedidos com polling otimizado para o plano Free D1
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['pedidos', dataFiltro, lojaFiltro, tipoFiltro, busca],
    queryFn: () => api.getOrders({
      data: dataFiltro || undefined,
      loja: lojaFiltro,
      tipo: tipoFiltro,
      termo: busca || undefined
    }),
    refetchInterval: 30000,
    refetchIntervalInBackground: false
  });

  const handleBaixarCsv = async () => {
    setBaixandoCsv(true);
    try {
      await api.downloadOrdersCsv({
        data: dataFiltro || undefined,
        loja: lojaFiltro,
        tipo: tipoFiltro,
        termo: busca || undefined
      });
    } catch (err: any) {
      alert(err.message || 'Erro ao exportar pedidos para CSV.');
    } finally {
      setBaixandoCsv(false);
    }
  };

  // Mutação para troca rápida de status
  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, notificar }: { id: string; status: OrderStatus; notificar?: boolean }) =>
      api.updateOrderStatus(id, status, notificar),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pedidos'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_stats'] });
    }
  });

  // Mutação para exclusão de pedido (somente admin)
  const deleteOrderMutation = useMutation({
    mutationFn: (id: string) => api.deleteOrder(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['pedidos'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_stats'] });
    },
    onError: (err: any) => {
      alert(err.message || 'Erro ao excluir pedido.');
    }
  });

  const handleDeleteOrder = (pedido: Order) => {
    if (confirm(`Deseja realmente excluir o pedido ${pedido.id_pedido} de "${pedido.cliente}"?\n\nEssa ação não pode ser desfeita.`)) {
      deleteOrderMutation.mutate(pedido.id_pedido);
    }
  };

  const pedidos = data?.pedidos || [];

  // Definição das Colunas do Kanban
  const colunas: Array<{ id: OrderStatus; titulo: string; cor: string; rolesPermitidas: string[] }> = [
    {
      id: 'Aguardando Pagamento',
      titulo: 'Aguardando Pagamento',
      cor: 'border-amber-500/40 text-amber-300',
      rolesPermitidas: ['admin', 'operador']
    },
    {
      id: 'Em Produção',
      titulo: 'Em Produção',
      cor: 'border-blue-500/40 text-blue-300',
      rolesPermitidas: ['admin', 'operador', 'cozinha']
    },
    {
      id: 'Pronto para Retirada',
      titulo: 'Pronto para Retirada / Expedição',
      cor: 'border-purple-500/40 text-purple-300',
      rolesPermitidas: ['admin', 'operador', 'cozinha']
    },
    {
      id: 'Saiu para Entrega',
      titulo: 'Saiu para Entrega',
      cor: 'border-orange-500/40 text-orange-300',
      rolesPermitidas: ['admin', 'operador']
    },
    {
      id: 'Entregue',
      titulo: 'Concluído / Entregue',
      cor: 'border-emerald-500/40 text-emerald-300',
      rolesPermitidas: ['admin', 'operador']
    },
    {
      id: 'Cancelado',
      titulo: 'Cancelado',
      cor: 'border-rose-500/40 text-rose-300',
      rolesPermitidas: ['admin', 'operador']
    }
  ];

  // Se o usuário for Cozinha, mostrar apenas colunas relevantes de produção
  const colunasFiltradas = role === 'cozinha'
    ? colunas.filter(c => ['Em Produção', 'Pronto para Retirada'].includes(c.id))
    : colunas;

  const handleNextStatus = (pedido: Order) => {
    const sequence: Record<string, OrderStatus> = {
      'Aguardando Pagamento': 'Em Produção',
      'Em Produção': 'Pronto para Retirada',
      'Pronto para Retirada': pedido.retirada_ou_entrega === 'Entrega' ? 'Saiu para Entrega' : 'Entregue',
      'Saiu para Entrega': 'Entregue'
    };

    const next = sequence[pedido.status];
    if (next) {
      updateStatusMutation.mutate({ id: pedido.id_pedido, status: next, notificar: true });
    }
  };

  return (
    <div className="space-y-6">
      {/* Barra de Filtros e Modos de Visualização */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-md flex flex-wrap items-center justify-between gap-4">
        {/* Filtros à Esquerda */}
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[280px]">
          {/* Busca por texto */}
          <div className="relative min-w-[200px] flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busca}
              onChange={e => setBusca(e.target.value)}
              placeholder="Buscar por cliente, fone ou #PED..."
              className="w-full pl-10 pr-3.5 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-dourado transition-colors"
            />
          </div>

          {/* Filtro por Loja */}
          <select
            value={lojaFiltro}
            onChange={e => setLojaFiltro(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
          >
            <option value="todas">Todas as Lojas</option>
            <option value="Loja Centro">Loja Centro</option>
            <option value="Loja Jardins">Loja Jardins</option>
          </select>

          {/* Filtro por Tipo */}
          <select
            value={tipoFiltro}
            onChange={e => setTipoFiltro(e.target.value)}
            className="px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
          >
            <option value="todos">Entrega & Retirada</option>
            <option value="Retirada">Apenas Retiradas</option>
            <option value="Entrega">Apenas Entregas</option>
          </select>

          {/* Filtro de Data */}
          <div className="flex items-center gap-1 bg-slate-950 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-xs">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <input
              type="date"
              value={dataFiltro}
              onChange={e => setDataFiltro(e.target.value)}
              className="bg-transparent text-white focus:outline-none text-xs"
            />
            {dataFiltro && (
              <button
                onClick={() => setDataFiltro('')}
                className="text-slate-400 hover:text-white text-xs ml-1"
                title="Limpar data"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Ações e Alternador Kanban / Tabela */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Botão Exportar CSV */}
          <button
            type="button"
            onClick={handleBaixarCsv}
            disabled={baixandoCsv}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-950 border border-slate-700/80 text-xs text-slate-200 hover:text-white hover:border-dourado transition-colors disabled:opacity-50"
            title="Exportar pedidos para CSV/Excel"
          >
            <Download className="w-3.5 h-3.5 text-dourado" />
            <span>{baixandoCsv ? 'Exportando...' : 'Exportar CSV'}</span>
          </button>

          {/* Botão Sincronizar */}
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="p-1.5 rounded-xl bg-slate-950 border border-slate-700/80 text-slate-300 hover:text-white hover:border-dourado transition-colors"
            title="Sincronizar pedidos"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-dourado' : ''}`} />
          </button>

          {/* Alternador Kanban / Tabela */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setViewMode('kanban')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'kanban'
                  ? 'bg-slate-800 text-dourado-light shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Kanban</span>
            </button>
            <button
              onClick={() => setViewMode('tabela')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                viewMode === 'tabela'
                  ? 'bg-slate-800 text-dourado-light shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <TableIcon className="w-3.5 h-3.5" />
              <span>Tabela</span>
            </button>
          </div>
        </div>
      </div>

      {/* MODO KANBAN */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6 gap-4 items-start">
          {colunasFiltradas.map(col => {
            const pedidosColuna = pedidos.filter(p => {
              if (col.id === 'Pronto para Retirada') {
                return p.status === 'Pronto' || p.status === 'Pronto para Retirada';
              }
              return p.status === col.id;
            });

            return (
              <div
                key={col.id}
                className="flex flex-col rounded-2xl bg-slate-900/60 border border-slate-800 overflow-hidden min-h-[550px]"
              >
                {/* Header da Coluna */}
                <div className={`px-4 py-3 border-b ${col.cor} bg-slate-950/80 flex items-center justify-between`}>
                  <div className="font-semibold text-xs truncate mr-2" title={col.titulo}>
                    {col.titulo}
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-slate-800 font-mono font-bold text-slate-200">
                    {pedidosColuna.length}
                  </span>
                </div>

                {/* Lista de Cards da Coluna */}
                <div className="p-3 space-y-3 flex-1 overflow-y-auto max-h-[75vh]">
                  {pedidosColuna.length === 0 ? (
                    <div className="text-center py-10 text-xs text-slate-500 font-medium">
                      Nenhum pedido nesta etapa
                    </div>
                  ) : (
                    pedidosColuna.map(pedido => (
                      <div
                        key={pedido.id_pedido}
                        className="glass-panel p-3.5 rounded-xl border border-slate-700/70 hover:border-dourado/50 hover:shadow-lg transition-all space-y-3 group"
                      >
                        {/* Topo do Card */}
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <span className="font-mono text-[11px] font-bold text-dourado-light tracking-wide">
                              {pedido.id_pedido}
                            </span>
                            <h4 className="text-sm font-semibold text-white leading-tight mt-0.5">
                              {pedido.cliente}
                            </h4>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {/* Botão de Impressão de Comanda */}
                            <button
                              onClick={() => setPedidoParaImprimir(pedido)}
                              title="Imprimir comanda térmica 80mm"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-dourado-light transition-colors"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>

                            {role === 'admin' && (
                              <button
                                onClick={() => handleDeleteOrder(pedido)}
                                disabled={deleteOrderMutation.isPending}
                                title="Excluir Pedido"
                                className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 transition disabled:opacity-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Itens do Pedido */}
                        <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/80 font-mono text-[11px] text-slate-300 whitespace-pre-wrap leading-tight">
                          {pedido.itens_lista}
                        </div>

                        {/* Informações de Retirada/Entrega e Loja */}
                        <div className="space-y-1 text-[11px] text-slate-400">
                          <div className="flex items-center gap-1.5 truncate">
                            {pedido.retirada_ou_entrega === 'Entrega' ? (
                              <>
                                <Truck className="w-3.5 h-3.5 text-orange-400 flex-shrink-0" />
                                <span className="text-orange-300 font-medium">Entrega:</span>
                                <span className="truncate">{pedido.endereco || 'A combinar'}</span>
                              </>
                            ) : (
                              <>
                                <Store className="w-3.5 h-3.5 text-purple-400 flex-shrink-0" />
                                <span className="text-purple-300 font-medium">Retirada:</span>
                                <span>{pedido.loja || 'Loja Centro'}</span>
                              </>
                            )}
                          </div>

                          {(() => {
                            const quando = quandoDoPedido(pedido);
                            return quando.texto && (
                              <div
                                className="flex items-center gap-1.5"
                                title={quando.aproximado ? 'Horário aproximado: preferência do cliente para a rota do motoboy, pode variar' : undefined}
                              >
                                <Clock className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                                <span>{quando.texto}</span>
                                {quando.aproximado && <span className="text-[10px] text-orange-300/80">(aprox.)</span>}
                              </div>
                            );
                          })()}

                          <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                            <span className="flex items-center gap-1">
                              <Phone className="w-3 h-3 text-slate-400" />
                              {pedido.telefone}
                            </span>
                            <span className="font-bold text-xs text-white">
                              R$ {pedido.total_final.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                            </span>
                          </div>
                        </div>

                        {/* Ação Rápida de Avançar Status */}
                        {['Aguardando Pagamento', 'Em Produção', 'Pronto para Retirada', 'Saiu para Entrega'].includes(pedido.status) && (
                          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-2">
                            <button
                              onClick={() => handleNextStatus(pedido)}
                              disabled={updateStatusMutation.isPending}
                              className="w-full py-1.5 px-3 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-vinho text-slate-200 hover:text-white border border-slate-700/80 hover:border-vinho-light transition-all flex items-center justify-center gap-1.5 group-hover:border-dourado/40"
                            >
                              <span>Avançar Etapa</span>
                              <ArrowRight className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODO TABELA */}
      {viewMode === 'tabela' && (
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950/80 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3.5">ID Pedido</th>
                  <th className="px-4 py-3.5">Cliente</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Tipo / Local</th>
                  <th className="px-4 py-3.5">Itens</th>
                  <th className="px-4 py-3.5">Total</th>
                  <th className="px-4 py-3.5">Data/Hora</th>
                  <th className="px-4 py-3.5 text-center">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {pedidos.map(p => (
                  <tr key={p.id_pedido} className="hover:bg-slate-800/30 transition-colors">
                    <td className="px-4 py-3 font-mono font-bold text-dourado-light whitespace-nowrap">
                      {p.id_pedido}
                    </td>
                    <td className="px-4 py-3 font-semibold text-white whitespace-nowrap">
                      <div>{p.cliente}</div>
                      <div className="text-[11px] text-slate-400">{p.telefone}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={p.status} size="sm" />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-medium text-slate-200">{p.retirada_ou_entrega}</div>
                      <div className="text-[10px] text-slate-400">{p.loja || p.endereco}</div>
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-slate-300 max-w-xs truncate">
                      {p.itens_lista}
                    </td>
                    <td className="px-4 py-3 font-bold text-white whitespace-nowrap">
                      R$ {p.total_final.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="px-4 py-3 text-[11px] text-slate-400 whitespace-nowrap">
                      {new Date(p.data_hora).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => setPedidoParaImprimir(p)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-dourado-light transition-colors"
                          title="Imprimir comanda térmica 80mm"
                        >
                          <Printer className="w-4 h-4" />
                        </button>

                        {role === 'admin' && (
                          <button
                            onClick={() => handleDeleteOrder(p)}
                            disabled={deleteOrderMutation.isPending}
                            title="Excluir Pedido"
                            className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 transition disabled:opacity-50"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal de Impressão Térmica de Comanda (80mm) */}
      <ThermalReceiptModal
        order={pedidoParaImprimir}
        onClose={() => setPedidoParaImprimir(null)}
      />
    </div>
  );
};
