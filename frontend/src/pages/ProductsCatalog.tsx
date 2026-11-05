import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Product } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  AlertCircle,
  CakeSlice,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit2,
  Filter,
  Layers,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X
} from 'lucide-react';

const CATALOGOS_DISPONIVEIS = [
  'Doces',
  'Bolos',
  'Tortas',
  'Salgados',
  'Cestas',
  'Linha Presente',
  'Natal'
];

export const ProductsCatalog: React.FC = () => {
  const { role } = useAuth();
  const queryClient = useQueryClient();

  const [busca, setBusca] = useState('');
  const [debouncedBusca, setDebouncedBusca] = useState('');
  const [canal, setCanal] = useState('');
  const [catalogo, setCatalogo] = useState('');
  const [ativoFiltro, setAtivoFiltro] = useState<string>('');
  const [pagina, setPagina] = useState(0);
  const limite = 50;

  // Notificação / Banner de Feedback
  const [notificacao, setNotificacao] = useState<{
    msg: string;
    type: 'success' | 'error' | 'loading';
  } | null>(null);

  // Modais
  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [modalEditarAberto, setModalEditarAberto] = useState(false);
  const [modalExcluirAberto, setModalExcluirAberto] = useState(false);

  // Produto selecionado para edição completa ou exclusão
  const [produtoEditando, setProdutoEditando] = useState<Product | null>(null);
  const [produtoExcluindo, setProdutoExcluindo] = useState<Product | null>(null);

  // Formulário de Criação / Edição Completa
  const [formNome, setFormNome] = useState('');
  const [formCanal, setFormCanal] = useState<'Cliente' | 'Revenda'>('Cliente');
  const [formCatalogo, setFormCatalogo] = useState('Bolos');
  const [formClasse, setFormClasse] = useState('');
  const [formTamanho, setFormTamanho] = useState('');
  const [formUnidade, setFormUnidade] = useState('');
  const [formMassa, setFormMassa] = useState('');
  const [formRecheio, setFormRecheio] = useState('');
  const [formCobertura, setFormCobertura] = useState('');
  const [formPreco, setFormPreco] = useState('');
  const [formSobConsulta, setFormSobConsulta] = useState(false);
  const [formAtivo, setFormAtivo] = useState(true);

  // Debounce da busca
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedBusca(busca);
      setPagina(0);
    }, 250);
    return () => clearTimeout(handler);
  }, [busca]);

  // Consulta dos produtos
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['produtos', debouncedBusca, canal, catalogo, ativoFiltro, pagina],
    queryFn: () => api.getProducts({
      termo: debouncedBusca || undefined,
      canal: canal || undefined,
      catalogo: catalogo || undefined,
      ativo: ativoFiltro !== '' ? parseInt(ativoFiltro, 10) : undefined,
      limite,
      offset: pagina * limite
    }),
    staleTime: 30000,
    refetchIntervalInBackground: false
  });

  // Download do CSV de produtos
  const [baixandoCsv, setBaixandoCsv] = useState(false);
  const handleBaixarCsv = async () => {
    setBaixandoCsv(true);
    try {
      await api.downloadProductsCsv();
      setNotificacao({ msg: 'CSV de produtos baixado com sucesso!', type: 'success' });
      setTimeout(() => setNotificacao(null), 4000);
    } catch (err: any) {
      setNotificacao({ msg: err.message || 'Erro ao baixar o CSV.', type: 'error' });
    } finally {
      setBaixandoCsv(false);
    }
  };

  // Reindexar Busca
  const [reindexando, setReindexando] = useState(false);
  const handleReindexar = async () => {
    if (role !== 'admin') return;
    setReindexando(true);
    setNotificacao({ msg: 'Reindexando termos de busca dos produtos...', type: 'loading' });
    try {
      const res = await api.reindexProducts();
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      setNotificacao({
        msg: res.mensagem || `Reindexação concluída: ${res.atualizados} de ${res.total} produtos normalizados.`,
        type: 'success'
      });
      setTimeout(() => setNotificacao(null), 5000);
    } catch (err: any) {
      setNotificacao({ msg: err.message || 'Erro ao reindexar produtos.', type: 'error' });
    } finally {
      setReindexando(false);
    }
  };

  // Mutação para edição rápida de preço inline
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [editPreco, setEditPreco] = useState('');

  const updateProductMutation = useMutation({
    mutationFn: ({ id, updates }: { id: number; updates: Partial<Product> }) =>
      api.updateProduct(id, updates),
    onSuccess: (prod) => {
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      setEditandoId(null);
      setNotificacao({ msg: `Preço de "${prod.nome}" atualizado para ${prod.preco}!`, type: 'success' });
      setTimeout(() => setNotificacao(null), 4000);
    },
    onError: (err: any) => {
      setNotificacao({ msg: err.message || 'Erro ao atualizar produto.', type: 'error' });
    }
  });

  // Mutação para Criar Produto
  const createProductMutation = useMutation({
    mutationFn: (novo: Partial<Product>) => api.createProduct(novo),
    onSuccess: (prod) => {
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      setModalNovoAberto(false);
      resetForm();
      setNotificacao({ msg: `Produto "${prod.nome}" cadastrado com sucesso!`, type: 'success' });
      setTimeout(() => setNotificacao(null), 5000);
    },
    onError: (err: any) => {
      setNotificacao({ msg: err.message || 'Erro ao cadastrar produto.', type: 'error' });
    }
  });

  // Mutação para Edição Completa de Produto
  const editFullProductMutation = useMutation({
    mutationFn: ({ id, updates }: { id: number; updates: Partial<Product> }) =>
      api.updateProduct(id, updates),
    onSuccess: (prod) => {
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      setModalEditarAberto(false);
      setProdutoEditando(null);
      setNotificacao({ msg: `Produto "${prod.nome}" atualizado com sucesso!`, type: 'success' });
      setTimeout(() => setNotificacao(null), 5000);
    },
    onError: (err: any) => {
      setNotificacao({ msg: err.message || 'Erro ao atualizar produto.', type: 'error' });
    }
  });

  // Mutação para Exclusão de Produto
  const deleteProductMutation = useMutation({
    mutationFn: (id: number) => api.deleteProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      setModalExcluirAberto(false);
      setProdutoExcluindo(null);
      setNotificacao({ msg: 'Produto excluído com sucesso!', type: 'success' });
      setTimeout(() => setNotificacao(null), 5000);
    },
    onError: (err: any) => {
      setNotificacao({ msg: err.message || 'Erro ao excluir produto.', type: 'error' });
    }
  });

  const resetForm = () => {
    setFormNome('');
    setFormCanal('Cliente');
    setFormCatalogo('Bolos');
    setFormClasse('');
    setFormTamanho('');
    setFormUnidade('');
    setFormMassa('');
    setFormRecheio('');
    setFormCobertura('');
    setFormPreco('');
    setFormSobConsulta(false);
    setFormAtivo(true);
  };

  const handleOpenNovo = () => {
    resetForm();
    setModalNovoAberto(true);
  };

  const handleOpenEditFull = (prod: Product) => {
    setProdutoEditando(prod);
    setFormNome(prod.nome);
    setFormCanal(prod.canal);
    setFormCatalogo(prod.catalogo || 'Bolos');
    setFormClasse(prod.classe || '');
    setFormTamanho(prod.tamanho || '');
    setFormUnidade(prod.unidade || '');
    setFormMassa(prod.massa || '');
    setFormRecheio(prod.recheio || '');
    setFormCobertura(prod.cobertura || '');
    setFormPreco(prod.preco || '');
    setFormSobConsulta(prod.sob_consulta === 1);
    setFormAtivo(prod.ativo === 1);
    setModalEditarAberto(true);
  };

  const handleOpenDuplicar = (prod: Product) => {
    const outroCanal = prod.canal === 'Cliente' ? 'Revenda' : 'Cliente';
    setFormNome(prod.nome);
    setFormCanal(outroCanal);
    setFormCatalogo(prod.catalogo || 'Bolos');
    setFormClasse(prod.classe || '');
    setFormTamanho(prod.tamanho || '');
    setFormUnidade(prod.unidade || '');
    setFormMassa(prod.massa || '');
    setFormRecheio(prod.recheio || '');
    setFormCobertura(prod.cobertura || '');
    setFormPreco(prod.preco || '');
    setFormSobConsulta(prod.sob_consulta === 1);
    setFormAtivo(true);
    setModalNovoAberto(true);
  };

  const handleOpenExcluir = (prod: Product) => {
    setProdutoExcluindo(prod);
    setModalExcluirAberto(true);
  };

  const handleSaveNovoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNome.trim() || !formPreco.trim()) {
      setNotificacao({ msg: 'Nome e Preço são campos obrigatórios.', type: 'error' });
      return;
    }

    const num = parseFloat(formPreco.replace(/[R$\s]/g, '').replace(',', '.'));
    createProductMutation.mutate({
      nome: formNome.trim(),
      canal: formCanal,
      catalogo: formCatalogo.trim(),
      classe: formClasse.trim() || undefined,
      tamanho: formTamanho.trim() || undefined,
      unidade: formUnidade.trim() || undefined,
      massa: formMassa.trim() || undefined,
      recheio: formRecheio.trim() || undefined,
      cobertura: formCobertura.trim() || undefined,
      preco: formPreco.startsWith('R$') ? formPreco : `R$ ${formPreco}`,
      preco_numerico: isNaN(num) ? 0 : num,
      sob_consulta: formSobConsulta ? 1 : 0,
      ativo: formAtivo ? 1 : 0
    });
  };

  const handleSaveEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!produtoEditando) return;
    if (!formNome.trim() || !formPreco.trim()) {
      setNotificacao({ msg: 'Nome e Preço são campos obrigatórios.', type: 'error' });
      return;
    }

    const num = parseFloat(formPreco.replace(/[R$\s]/g, '').replace(',', '.'));
    editFullProductMutation.mutate({
      id: produtoEditando.id,
      updates: {
        nome: formNome.trim(),
        canal: formCanal,
        catalogo: formCatalogo.trim(),
        classe: formClasse.trim() || undefined,
        tamanho: formTamanho.trim() || undefined,
        unidade: formUnidade.trim() || undefined,
        massa: formMassa.trim() || undefined,
        recheio: formRecheio.trim() || undefined,
        cobertura: formCobertura.trim() || undefined,
        preco: formPreco.startsWith('R$') ? formPreco : `R$ ${formPreco}`,
        preco_numerico: isNaN(num) ? 0 : num,
        sob_consulta: formSobConsulta ? 1 : 0,
        ativo: formAtivo ? 1 : 0
      }
    });
  };

  const handleStartEditPrice = (prod: Product) => {
    if (role !== 'admin') return;
    setEditandoId(prod.id);
    setEditPreco(prod.preco);
  };

  const handleSavePrice = (id: number) => {
    const num = parseFloat(editPreco.replace(/[R$\s]/g, '').replace(',', '.'));
    updateProductMutation.mutate({
      id,
      updates: {
        preco: editPreco.startsWith('R$') ? editPreco : `R$ ${editPreco}`,
        preco_numerico: isNaN(num) ? 0 : num
      }
    });
  };

  const handleToggleAtivo = (prod: Product) => {
    if (role !== 'admin') return;
    updateProductMutation.mutate({
      id: prod.id,
      updates: { ativo: prod.ativo === 1 ? 0 : 1 }
    });
  };

  const totalItens = data?.total || 0;
  const totalPaginas = Math.ceil(totalItens / limite);
  const produtos = data?.produtos || [];

  return (
    <div className="space-y-6">
      {/* Notificação / Feedback Flutuante */}
      {notificacao && (
        <div
          className={`p-4 rounded-2xl border text-sm font-semibold flex items-center justify-between gap-3 shadow-lg transition-all animate-fadeIn ${
            notificacao.type === 'loading'
              ? 'bg-blue-500/10 border-blue-500/30 text-blue-300'
              : notificacao.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-3">
            {notificacao.type === 'loading' ? (
              <RefreshCw className="w-5 h-5 animate-spin text-blue-400" />
            ) : notificacao.type === 'success' ? (
              <Check className="w-5 h-5 text-emerald-400" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-400" />
            )}
            <span>{notificacao.msg}</span>
          </div>
          <button
            onClick={() => setNotificacao(null)}
            className="p-1 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header com Filtros e Ações de Catálogo */}
      <div className="p-4 sm:p-5 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-md space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Campo de Busca */}
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={busca}
              onChange={e => setBusca(e.target.value)}
              placeholder="Pesquisar nos 858 itens (nome, sabor, recheio)..."
              className="w-full pl-10 pr-4 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-dourado transition-colors"
            />
            {busca && (
              <button
                onClick={() => setBusca('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Filtros em Linha e Ações */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Canal */}
            <select
              value={canal}
              onChange={e => { setCanal(e.target.value); setPagina(0); }}
              className="px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-dourado cursor-pointer"
            >
              <option value="">Todos os Canais</option>
              <option value="Cliente">Canal Cliente (Varejo)</option>
              <option value="Revenda">Canal Revenda (Atacado)</option>
            </select>

            {/* Catálogo / Macro-Categoria */}
            <select
              value={catalogo}
              onChange={e => { setCatalogo(e.target.value); setPagina(0); }}
              className="px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-dourado cursor-pointer"
            >
              <option value="">Todos os Catálogos</option>
              {CATALOGOS_DISPONIVEIS.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>

            {/* Status Ativo */}
            <select
              value={ativoFiltro}
              onChange={e => { setAtivoFiltro(e.target.value); setPagina(0); }}
              className="px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-dourado cursor-pointer"
            >
              <option value="">Status (Todos)</option>
              <option value="1">Apenas Ativos</option>
              <option value="0">Apenas Inativos</option>
            </select>

            {/* Botão Novo Produto */}
            {role === 'admin' && (
              <button
                type="button"
                onClick={handleOpenNovo}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-gradient-to-r from-dourado to-dourado-light text-slate-950 font-bold rounded-xl text-xs shadow-md shadow-dourado/20 hover:shadow-dourado/40 transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-slate-950" />
                <span>Novo Produto</span>
              </button>
            )}

            {/* Exportação CSV */}
            <button
              type="button"
              onClick={handleBaixarCsv}
              disabled={baixandoCsv}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white hover:border-dourado transition-colors disabled:opacity-50"
              title="Baixar lista completa em formato CSV/Excel"
            >
              <Download className="w-3.5 h-3.5 text-dourado" />
              <span>{baixandoCsv ? 'Baixando...' : 'CSV'}</span>
            </button>

            {/* Reindexação da Busca */}
            {role === 'admin' && (
              <button
                type="button"
                onClick={handleReindexar}
                disabled={reindexando}
                className="flex items-center gap-1.5 px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-slate-300 hover:text-white hover:border-dourado transition-colors disabled:opacity-50"
                title="Normalizar acentuação de todos os produtos para a IA"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                <span>Reindexar</span>
              </button>
            )}

            {/* Sincronizar / Refresh */}
            <button
              type="button"
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-2 rounded-xl bg-slate-950 border border-slate-700/80 text-slate-300 hover:text-white hover:border-dourado transition-colors"
              title="Atualizar lista"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-dourado' : ''}`} />
            </button>
          </div>
        </div>

        {/* Contador de Resultados */}
        <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-800/80">
          <div>
            Mostrando <span className="font-semibold text-white">{produtos.length}</span> de <span className="font-semibold text-white">{totalItens}</span> produtos cadastrados
          </div>
          {role !== 'admin' && (
            <div className="text-[11px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
              Modo Leitura (Apenas Administradores podem adicionar e editar produtos)
            </div>
          )}
        </div>
      </div>

      {/* Tabela de Produtos */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-4 py-3.5">ID</th>
                <th className="px-4 py-3.5">Nome do Produto</th>
                <th className="px-4 py-3.5">Tamanho</th>
                <th className="px-4 py-3.5">Canal</th>
                <th className="px-4 py-3.5">Catálogo / Classe</th>
                <th className="px-4 py-3.5">Recheio / Cobertura</th>
                <th className="px-4 py-3.5">Preço Atual</th>
                <th className="px-4 py-3.5 text-center">Status</th>
                {role === 'admin' && <th className="px-4 py-3.5 text-center">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    <RefreshCw className="w-6 h-6 animate-spin text-dourado mx-auto mb-2" />
                    Carregando catálogo de produtos...
                  </td>
                </tr>
              ) : produtos.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    Nenhum produto encontrado com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                produtos.map(p => {
                  const isEditingPrice = editandoId === p.id;

                  return (
                    <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="px-4 py-3 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        #{p.id}
                      </td>

                      <td className="px-4 py-3 font-semibold text-white">
                        <div>{p.nome}</div>
                        {p.unidade && (
                          <div className="text-[10px] text-slate-400 font-normal">
                            Unidade: {p.unidade}
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        {p.tamanho ? (
                          <span className="px-2 py-0.5 rounded bg-slate-800 text-[11px] font-bold text-dourado-light border border-slate-700">
                            {p.tamanho}
                          </span>
                        ) : (
                          <span className="text-slate-600">-</span>
                        )}
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap">
                        <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                          p.canal === 'Cliente'
                            ? 'bg-blue-500/10 text-blue-300 border-blue-500/20'
                            : 'bg-purple-500/10 text-purple-300 border-purple-500/20'
                        }`}>
                          {p.canal}
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-slate-200">{p.catalogo}</div>
                        <div className="text-[10px] text-slate-400">{p.classe}</div>
                      </td>

                      <td className="px-4 py-3 text-[11px] text-slate-400 max-w-xs truncate">
                        {[p.recheio, p.cobertura, p.massa].filter(Boolean).join(' • ') || '-'}
                      </td>

                      {/* Coluna de Preço com Edição Inline */}
                      <td className="px-4 py-3 whitespace-nowrap">
                        {isEditingPrice ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editPreco}
                              onChange={e => setEditPreco(e.target.value)}
                              className="w-24 px-2 py-1 bg-slate-950 border border-dourado rounded text-xs text-white font-mono focus:outline-none"
                              autoFocus
                            />
                            <button
                              onClick={() => handleSavePrice(p.id)}
                              disabled={updateProductMutation.isPending}
                              className="p-1 rounded bg-emerald-600 text-white hover:bg-emerald-500"
                              title="Salvar preço"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => setEditandoId(null)}
                              className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white"
                              title="Cancelar"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => handleStartEditPrice(p)}
                            className={`font-mono font-bold text-sm ${
                              role === 'admin' ? 'cursor-pointer hover:text-dourado-light' : ''
                            } ${p.sob_consulta ? 'text-amber-400' : 'text-white'}`}
                            title={role === 'admin' ? 'Clique rápido para editar o preço' : ''}
                          >
                            {p.preco}
                          </div>
                        )}
                      </td>

                      {/* Status Ativo / Sob Consulta */}
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => handleToggleAtivo(p)}
                            disabled={role !== 'admin'}
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold border transition-colors ${
                              p.ativo === 1
                                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                                : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                            } ${role === 'admin' ? 'cursor-pointer hover:opacity-80' : 'cursor-default'}`}
                          >
                            {p.ativo === 1 ? 'Ativo' : 'Inativo'}
                          </button>

                          {p.sob_consulta === 1 && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30">
                              Sob Consulta
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Ações Administrativas */}
                      {role === 'admin' && (
                        <td className="px-4 py-3 text-center whitespace-nowrap">
                          <div className="flex items-center justify-center gap-1.5">
                            {/* Editar Completo */}
                            <button
                              onClick={() => handleOpenEditFull(p)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-dourado transition-colors"
                              title="Editar cadastro completo do produto"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            {/* Duplicar para outro canal */}
                            <button
                              onClick={() => handleOpenDuplicar(p)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-blue-300 transition-colors"
                              title={`Duplicar produto para canal ${p.canal === 'Cliente' ? 'Revenda' : 'Cliente'}`}
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>

                            {/* Excluir Produto */}
                            <button
                              onClick={() => handleOpenExcluir(p)}
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-slate-400 hover:text-rose-400 transition-colors"
                              title="Excluir produto"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Barra de Paginação */}
        {totalPaginas > 1 && (
          <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between">
            <div className="text-xs text-slate-400">
              Página <span className="font-bold text-white">{pagina + 1}</span> de <span className="font-bold text-white">{totalPaginas}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setPagina(prev => Math.max(prev - 1, 0))}
                disabled={pagina === 0}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white disabled:opacity-40 disabled:hover:text-slate-300"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                onClick={() => setPagina(prev => Math.min(prev + 1, totalPaginas - 1))}
                disabled={pagina >= totalPaginas - 1}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white disabled:opacity-40 disabled:hover:text-slate-300"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* =========================================================================
          MODAL: ADICIONAR NOVO PRODUTO
         ========================================================================= */}
      {modalNovoAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel w-full max-w-xl rounded-3xl border border-slate-700/80 p-6 sm:p-7 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setModalNovoAberto(false)}
              className="absolute right-5 top-5 p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-dourado/30 to-vinho/30 border border-dourado/40 flex items-center justify-center text-dourado-light">
                <Plus className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Cadastrar Novo Produto</h3>
                <p className="text-xs text-slate-400">Adicione ao cardápio com suporte a busca inteligente</p>
              </div>
            </div>

            <form onSubmit={handleSaveNovoSubmit} className="space-y-4">
              {/* Nome do Produto */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Nome do Produto *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Torta Holandesa de Morango"
                  value={formNome}
                  onChange={e => setFormNome(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-dourado"
                />
              </div>

              {/* Canal & Catálogo */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Canal de Venda *
                  </label>
                  <select
                    value={formCanal}
                    onChange={e => setFormCanal(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  >
                    <option value="Cliente">Canal Cliente (Varejo)</option>
                    <option value="Revenda">Canal Revenda (Atacado)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Catálogo Macro *
                  </label>
                  <select
                    value={formCatalogo}
                    onChange={e => setFormCatalogo(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  >
                    {CATALOGOS_DISPONIVEIS.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Classe/Categoria & Tamanho */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Classe / Categoria
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Tortas Nobres, Doces Finos..."
                    value={formClasse}
                    onChange={e => setFormClasse(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Tamanho / Peso
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: P, M, G, 1kg, 50 un..."
                    value={formTamanho}
                    onChange={e => setFormTamanho(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>
              </div>

              {/* Preço & Unidade */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Preço (R$) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: R$ 85,00 ou 85.00"
                    value={formPreco}
                    onChange={e => setFormPreco(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm text-white focus:outline-none focus:border-dourado"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Unidade de Medida
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: kg, un, cento, fatia..."
                    value={formUnidade}
                    onChange={e => setFormUnidade(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>
              </div>

              {/* Ingredientes / Detalhes */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                    Massa
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Baunilha, Chocolate..."
                    value={formMassa}
                    onChange={e => setFormMassa(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                    Recheio
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Ninho, Brigadeiro..."
                    value={formRecheio}
                    onChange={e => setFormRecheio(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                    Cobertura
                  </label>
                  <input
                    type="text"
                    placeholder="Ex: Ganache, Morangos..."
                    value={formCobertura}
                    onChange={e => setFormCobertura(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>
              </div>

              {/* Opções de Disponibilidade */}
              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={formAtivo}
                    onChange={e => setFormAtivo(e.target.checked)}
                    className="rounded border-slate-700 text-vinho focus:ring-vinho"
                  />
                  <span>Produto Ativo no Catálogo</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-amber-400">
                  <input
                    type="checkbox"
                    checked={formSobConsulta}
                    onChange={e => setFormSobConsulta(e.target.checked)}
                    className="rounded border-slate-700 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Sob Consulta (Preço sob encomenda)</span>
                </label>
              </div>

              {/* Botões do Rodapé */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalNovoAberto(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={createProductMutation.isPending}
                  className="px-5 py-2.5 rounded-xl bg-vinho hover:bg-vinho-light text-white text-xs font-bold transition-all shadow-lg shadow-vinho/30 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {createProductMutation.isPending ? (
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <Plus className="w-4 h-4 text-white" />
                  )}
                  <span>{createProductMutation.isPending ? 'Salvando...' : 'Cadastrar Produto'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: EDITAR PRODUTO COMPLETO
         ========================================================================= */}
      {modalEditarAberto && produtoEditando && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel w-full max-w-xl rounded-3xl border border-slate-700/80 p-6 sm:p-7 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setModalEditarAberto(false)}
              className="absolute right-5 top-5 p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-vinho/30 border border-vinho-light/40 flex items-center justify-center text-dourado-light">
                <Pencil className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Editar Produto</h3>
                <p className="text-xs text-slate-400 font-mono">ID: #{produtoEditando.id}</p>
              </div>
            </div>

            <form onSubmit={handleSaveEditSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Nome do Produto *
                </label>
                <input
                  type="text"
                  required
                  value={formNome}
                  onChange={e => setFormNome(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-dourado"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Canal de Venda *
                  </label>
                  <select
                    value={formCanal}
                    onChange={e => setFormCanal(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  >
                    <option value="Cliente">Canal Cliente (Varejo)</option>
                    <option value="Revenda">Canal Revenda (Atacado)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Catálogo Macro *
                  </label>
                  <select
                    value={formCatalogo}
                    onChange={e => setFormCatalogo(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  >
                    {CATALOGOS_DISPONIVEIS.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Classe / Categoria
                  </label>
                  <input
                    type="text"
                    value={formClasse}
                    onChange={e => setFormClasse(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Tamanho / Peso
                  </label>
                  <input
                    type="text"
                    value={formTamanho}
                    onChange={e => setFormTamanho(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Preço (R$) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formPreco}
                    onChange={e => setFormPreco(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm text-white focus:outline-none focus:border-dourado"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Unidade de Medida
                  </label>
                  <input
                    type="text"
                    value={formUnidade}
                    onChange={e => setFormUnidade(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                    Massa
                  </label>
                  <input
                    type="text"
                    value={formMassa}
                    onChange={e => setFormMassa(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                    Recheio
                  </label>
                  <input
                    type="text"
                    value={formRecheio}
                    onChange={e => setFormRecheio(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">
                    Cobertura
                  </label>
                  <input
                    type="text"
                    value={formCobertura}
                    onChange={e => setFormCobertura(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-dourado"
                  />
                </div>
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={formAtivo}
                    onChange={e => setFormAtivo(e.target.checked)}
                    className="rounded border-slate-700 text-vinho focus:ring-vinho"
                  />
                  <span>Produto Ativo</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer text-xs text-amber-400">
                  <input
                    type="checkbox"
                    checked={formSobConsulta}
                    onChange={e => setFormSobConsulta(e.target.checked)}
                    className="rounded border-slate-700 text-amber-500 focus:ring-amber-500"
                  />
                  <span>Sob Consulta</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalEditarAberto(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={editFullProductMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-vinho hover:bg-vinho-light text-white text-xs font-bold transition-all shadow-lg shadow-vinho/30 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {editFullProductMutation.isPending && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editFullProductMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: EXCLUIR PRODUTO
         ========================================================================= */}
      {modalExcluirAberto && produtoExcluindo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel w-full max-w-md rounded-3xl border border-rose-900/50 p-6 sm:p-7 shadow-2xl relative">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2 mb-6">
              <h3 className="text-lg font-bold text-white">Excluir Produto?</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Tem certeza que deseja excluir o produto{' '}
                <strong className="text-white">"{produtoExcluindo.nome}"</strong> (ID #{produtoExcluindo.id}, Canal {produtoExcluindo.canal})?
              </p>
              <p className="text-[11px] text-slate-400">
                Esta ação removerá o produto definitivamente do cardápio e das buscas do robô.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setModalExcluirAberto(false)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => deleteProductMutation.mutate(produtoExcluindo.id)}
                disabled={deleteProductMutation.isPending}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {deleteProductMutation.isPending ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <Trash2 className="w-4 h-4 text-white" />
                )}
                <span>{deleteProductMutation.isPending ? 'Excluindo...' : 'Sim, Excluir'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
