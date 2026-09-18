import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Customer, Order } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  UserPlus,
  Phone,
  MapPin,
  ShoppingBag,
  ExternalLink,
  Edit2,
  Trash2,
  X,
  Check,
  AlertCircle,
  Clock,
  MessageSquare,
  Users,
  ShieldCheck
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';

export const CustomersManagement: React.FC = () => {
  const { role } = useAuth();
  const queryClient = useQueryClient();

  const [searchTerm, setSearchTerm] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    nome: '',
    telefone: '',
    endereco: ''
  });
  const [formError, setFormError] = useState('');

  // 1. Query: Listar Clientes
  const {
    data: customersData,
    isLoading,
    isFetching,
    refetch
  } = useQuery({
    queryKey: ['clientes', searchTerm],
    queryFn: () => api.getCustomers({ termo: searchTerm, limite: 100 }),
    refetchInterval: 20000
  });

  // 2. Query: Detalhes e Pedidos do Cliente Selecionado
  const {
    data: customerDetails,
    isLoading: loadingDetails
  } = useQuery({
    queryKey: ['cliente_detalhes', selectedCustomerId],
    queryFn: () => api.getCustomerById(selectedCustomerId!),
    enabled: !!selectedCustomerId
  });

  // 3. Mutations: Criar e Editar
  const saveMutation = useMutation({
    mutationFn: async (dados: { nome: string; telefone: string; endereco: string }) => {
      if (editingCustomer) {
        return await api.updateCustomer(editingCustomer.id, dados);
      } else {
        return await api.createCustomer(dados);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clientes'] });
      setModalOpen(false);
      setEditingCustomer(null);
      setFormData({ nome: '', telefone: '', endereco: '' });
      setFormError('');
    },
    onError: (err: any) => {
      setFormError(err.message || 'Erro ao salvar cliente.');
    }
  });

  // 4. Mutation: Excluir
  const deleteMutation = useMutation({
    mutationFn: (id: number) => api.deleteCustomer(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clientes'] });
    },
    onError: (err: any) => {
      alert(err.message || 'Erro ao excluir cliente.');
    }
  });

  const handleOpenCreate = () => {
    setEditingCustomer(null);
    setFormData({ nome: '', telefone: '', endereco: '' });
    setFormError('');
    setModalOpen(true);
  };

  const handleOpenEdit = (cli: Customer) => {
    setEditingCustomer(cli);
    setFormData({
      nome: cli.nome,
      telefone: cli.telefone,
      endereco: cli.endereco || ''
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleOpenHistory = (id: number) => {
    setSelectedCustomerId(id);
    setHistoryModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nome.trim() || !formData.telefone.trim()) {
      setFormError('Nome e telefone são obrigatórios.');
      return;
    }
    saveMutation.mutate(formData);
  };

  const clientes = customersData?.clientes || [];
  const total = customersData?.total || 0;
  const clientesComPedidos = clientes.filter(c => (c.total_pedidos || 0) > 0).length;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-[#111827] to-[#151f32] p-6 rounded-2xl border border-slate-800 shadow-lg">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-3">
            <Users className="w-7 h-7 text-dourado" />
            Gestão de Clientes
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Base cadastral unificada, histórico de compras e integração direta com WhatsApp e Chatvolt CRM
          </p>
        </div>

        <button
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-vinho to-vinho-light hover:from-vinho-light hover:to-vinho text-white rounded-xl font-medium shadow-md shadow-vinho/30 transition-all active:scale-95"
        >
          <UserPlus className="w-5 h-5" />
          Novo Cliente
        </button>
      </div>

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#0f172a]/90 border border-slate-800 p-5 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-vinho/20 border border-vinho/40 flex items-center justify-center text-dourado">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total de Clientes</span>
            <div className="text-2xl font-bold text-slate-100">{total}</div>
          </div>
        </div>

        <div className="bg-[#0f172a]/90 border border-slate-800 p-5 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Clientes Compradores</span>
            <div className="text-2xl font-bold text-slate-100">{clientesComPedidos}</div>
          </div>
        </div>

        <div className="bg-[#0f172a]/90 border border-slate-800 p-5 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Deduplicação Inteligente</span>
            <div className="text-sm font-medium text-emerald-300 mt-1">Sufixo de 8 Dígitos & CRM Ativo</div>
          </div>
        </div>
      </div>

      {/* Barra de Filtro e Busca */}
      <div className="bg-[#0f172a]/90 border border-slate-800 p-4 rounded-xl flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="relative w-full sm:w-96">
          <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por nome, telefone ou endereço..."
            className="w-full pl-11 pr-4 py-2 bg-slate-900/80 border border-slate-700/80 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-vinho-light transition"
          />
        </div>

        <div className="text-xs text-slate-400 flex items-center gap-2">
          {isFetching && <span className="animate-spin w-3 h-3 border-2 border-vinho border-t-transparent rounded-full" />}
          <span>Exibindo {clientes.length} de {total} registros</span>
        </div>
      </div>

      {/* Tabela de Clientes */}
      <div className="bg-[#0f172a]/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-200">
            <thead className="bg-[#0d131f] text-slate-400 text-xs uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="py-4 px-6">ID</th>
                <th className="py-4 px-6">Nome / Razão Social</th>
                <th className="py-4 px-6">Telefone & WhatsApp</th>
                <th className="py-4 px-6">Endereço</th>
                <th className="py-4 px-6 text-center">Pedidos</th>
                <th className="py-4 px-6 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <div className="flex justify-center items-center gap-3">
                      <div className="animate-spin w-5 h-5 border-2 border-vinho-light border-t-transparent rounded-full" />
                      <span>Carregando clientes...</span>
                    </div>
                  </td>
                </tr>
              ) : clientes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    Nenhum cliente encontrado para a busca informada.
                  </td>
                </tr>
              ) : (
                clientes.map((cli) => {
                  const telLimpo = (cli.telefone || '').replace(/\D/g, '');
                  const waUrl = telLimpo ? `https://wa.me/55${telLimpo.startsWith('55') ? telLimpo.slice(2) : telLimpo}` : null;

                  return (
                    <tr key={cli.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-4 px-6 font-mono text-xs text-slate-400">
                        #{cli.id}
                      </td>

                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-100 flex items-center gap-2">
                          {cli.nome}
                        </div>
                        {cli.criado_em && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Cadastrado em {new Date(cli.criado_em).toLocaleDateString('pt-BR')}
                          </div>
                        )}
                      </td>

                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-300">{cli.telefone}</span>
                          {waUrl && (
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Abrir WhatsApp"
                              className="p-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        <span className="text-[10px] text-slate-500 font-mono">Sufixo: {cli.telefone_sufixo8}</span>
                      </td>

                      <td className="py-4 px-6 max-w-xs truncate" title={cli.endereco}>
                        {cli.endereco ? (
                          <span className="flex items-center gap-1.5 text-slate-300">
                            <MapPin className="w-3.5 h-3.5 text-vinho-light flex-shrink-0" />
                            <span className="truncate">{cli.endereco}</span>
                          </span>
                        ) : (
                          <span className="text-slate-500 italic">Não informado</span>
                        )}
                      </td>

                      <td className="py-4 px-6 text-center">
                        <button
                          onClick={() => handleOpenHistory(cli.id)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 hover:bg-vinho/30 text-dourado border border-slate-700 hover:border-vinho/40 transition"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{cli.total_pedidos || 0}</span>
                        </button>
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenHistory(cli.id)}
                            title="Ver Histórico de Pedidos"
                            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                          >
                            <ShoppingBag className="w-4 h-4" />
                          </button>

                          <button
                            onClick={() => handleOpenEdit(cli)}
                            title="Editar Cliente"
                            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>

                          {role === 'admin' && (
                            <button
                              onClick={() => {
                                if (confirm(`Deseja realmente excluir o cliente "${cli.nome}"?`)) {
                                  deleteMutation.mutate(cli.id);
                                }
                              }}
                              title="Excluir Cliente"
                              className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 transition"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Criação / Edição de Cliente */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-vinho-darker/60 to-transparent">
              <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-dourado" />
                {editingCustomer ? 'Editar Cliente' : 'Novo Cadastro de Cliente'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Nome Completo / Razão Social *
                </label>
                <input
                  type="text"
                  required
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  placeholder="Ex: Auto Posto Oenning Ltda"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-vinho-light"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Telefone / WhatsApp *
                </label>
                <input
                  type="text"
                  required
                  value={formData.telefone}
                  onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                  placeholder="Ex: (48) 9868-2253 ou 48999887766"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-vinho-light"
                />
                <p className="text-[11px] text-slate-500 mt-1">
                  O sistema normaliza e vincula automaticamente pelo sufixo de 8 dígitos para evitar duplicidades.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                  Endereço Completo de Entrega
                </label>
                <textarea
                  rows={3}
                  value={formData.endereco}
                  onChange={(e) => setFormData({ ...formData, endereco: e.target.value })}
                  placeholder="Ex: Rua Coronel Marcos Rovaris, 450 - Centro - Criciúma/SC"
                  className="w-full px-4 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-vinho-light"
                />
              </div>

              <div className="pt-4 flex justify-end gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-gradient-to-r from-vinho to-vinho-light text-white font-medium hover:from-vinho-light hover:to-vinho shadow-md transition disabled:opacity-50"
                >
                  {saveMutation.isPending ? 'Salvando...' : editingCustomer ? 'Atualizar Dados' : 'Cadastrar Cliente'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Histórico de Pedidos do Cliente */}
      {historyModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-vinho-darker/60 to-transparent flex-shrink-0">
              <div>
                <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-dourado" />
                  Histórico de Pedidos
                </h2>
                {customerDetails?.cliente && (
                  <p className="text-sm text-slate-400 mt-0.5">
                    Cliente: <span className="font-semibold text-slate-200">{customerDetails.cliente.nome}</span> ({customerDetails.cliente.telefone})
                  </p>
                )}
              </div>
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 space-y-4">
              {loadingDetails ? (
                <div className="py-12 text-center text-slate-400 flex items-center justify-center gap-3">
                  <div className="animate-spin w-5 h-5 border-2 border-vinho-light border-t-transparent rounded-full" />
                  <span>Carregando histórico...</span>
                </div>
              ) : !customerDetails?.pedidos || customerDetails.pedidos.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <ShoppingBag className="w-12 h-12 mx-auto text-slate-600 mb-3" />
                  <p>Este cliente ainda não possui nenhum pedido finalizado registrado.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {customerDetails.pedidos.map((ped: Order) => (
                    <div
                      key={ped.id_pedido}
                      className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-dourado">{ped.id_pedido}</span>
                          <StatusBadge status={ped.status} />
                        </div>
                        <p className="text-xs text-slate-400">
                          {new Date(ped.data_hora).toLocaleString('pt-BR')} • {ped.retirada_ou_entrega} {ped.loja ? `(${ped.loja})` : ''}
                        </p>
                        <p className="text-xs text-slate-300 font-mono whitespace-pre-line mt-2">
                          {ped.itens_lista}
                        </p>
                      </div>

                      <div className="text-right flex-shrink-0">
                        <div className="text-lg font-bold text-emerald-400">
                          {new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(ped.total_final)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-950 border-t border-slate-800 flex justify-end flex-shrink-0">
              <button
                onClick={() => setHistoryModalOpen(false)}
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl transition"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
