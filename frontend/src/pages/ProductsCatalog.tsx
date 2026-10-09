import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Product } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  CakeSlice,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  Filter,
  Save,
  Search,
  SlidersHorizontal,
  X
} from 'lucide-react';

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

  // Debounce da busca
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedBusca(busca);
      setPagina(0);
    }, 250);
    return () => clearTimeout(handler);
  }, [busca]);

  // Consulta dos produtos
  const { data, isLoading, isFetching } = useQuery({
    queryKey: ['produtos', debouncedBusca, canal, catalogo, ativoFiltro, pagina],
    queryFn: () => api.getProducts({
      termo: debouncedBusca || undefined,
      canal: canal || undefined,
      catalogo: catalogo || undefined,
      ativo: ativoFiltro !== '' ? parseInt(ativoFiltro, 10) : undefined,
      limite,
      offset: pagina * limite
    }),
    staleTime: 30000
  });

  // Download do CSV de produtos
  const [baixandoCsv, setBaixandoCsv] = useState(false);
  const handleBaixarCsv = async () => {
    setBaixandoCsv(true);
    try {
      await api.downloadProductsCsv();
    } catch (err: any) {
      alert(err.message || 'Erro ao baixar o CSV.');
    } finally {
      setBaixandoCsv(false);
    }
  };

  // Mutação para edição inline
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [editPreco, setEditPreco] = useState('');

  const updateProductMutation = useMutation({
    mutationFn: ({ id, updates }: { id: number; updates: Partial<Product> }) =>
      api.updateProduct(id, updates),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      setEditandoId(null);
    }
  });

  const handleStartEdit = (prod: Product) => {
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

  const handleToggleSobConsulta = (prod: Product) => {
    if (role !== 'admin') return;
    updateProductMutation.mutate({
      id: prod.id,
      updates: { sob_consulta: prod.sob_consulta === 1 ? 0 : 1 }
    });
  };

  const totalItens = data?.total || 0;
  const totalPaginas = Math.ceil(totalItens / limite);
  const produtos = data?.produtos || [];

  return (
    <div className="space-y-6">
      {/* Header com Filtros */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-md space-y-3">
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

          {/* Filtros em Linha */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Canal */}
            <select
              value={canal}
              onChange={e => { setCanal(e.target.value); setPagina(0); }}
              className="px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
            >
              <option value="">Todos os Canais</option>
              <option value="Cliente">Canal Cliente (Varejo)</option>
              <option value="Revenda">Canal Revenda (Atacado)</option>
            </select>

            {/* Catálogo / Macro-Categoria */}
            <select
              value={catalogo}
              onChange={e => { setCatalogo(e.target.value); setPagina(0); }}
              className="px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
            >
              <option value="">Todos os Catálogos</option>
              <option value="Doces">Doces</option>
              <option value="Bolos">Bolos</option>
              <option value="Tortas">Tortas</option>
              <option value="Salgados">Salgados</option>
              <option value="Cestas">Cestas</option>
              <option value="Linha Presente">Linha Presente</option>
            </select>

            {/* Status Ativo */}
            <select
              value={ativoFiltro}
              onChange={e => { setAtivoFiltro(e.target.value); setPagina(0); }}
              className="px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
            >
              <option value="">Status (Todos)</option>
              <option value="1">Apenas Ativos</option>
              <option value="0">Apenas Inativos</option>
            </select>

            {/* Exportação CSV */}
            <button
              type="button"
              onClick={handleBaixarCsv}
              disabled={baixandoCsv}
              className="flex items-center gap-1.5 px-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white hover:border-dourado transition-colors disabled:opacity-50"
            >
              <Download className="w-3.5 h-3.5" />
              {baixandoCsv ? 'Baixando...' : 'Baixar CSV'}
            </button>
          </div>
        </div>

        {/* Contador de Resultados */}
        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <div>
            Mostrando <span className="font-semibold text-white">{produtos.length}</span> de <span className="font-semibold text-white">{totalItens}</span> produtos cadastrados
          </div>
          {role !== 'admin' && (
            <div className="text-[11px] text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/30">
              Modo Leitura (Apenas Administradores podem editar preços e disponibilidade)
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
              {produtos.map(p => {
                const isEditing = editandoId === p.id;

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
                      {[p.recheio, p.cobertura].filter(Boolean).join(' • ') || '-'}
                    </td>

                    {/* Coluna de Preço com Edição Inline */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      {isEditing ? (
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
                            title="Salvar"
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
                          onClick={() => handleStartEdit(p)}
                          className={`font-mono font-bold text-sm ${
                            role === 'admin' ? 'cursor-pointer hover:text-dourado-light' : ''
                          } ${p.sob_consulta ? 'text-amber-400' : 'text-white'}`}
                          title={role === 'admin' ? 'Clique para editar o preço' : ''}
                        >
                          {p.preco}
                        </div>
                      )}
                    </td>

                    {/* Status Ativo / Sob Consulta */}
                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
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

                    {/* Ações */}
                    {role === 'admin' && (
                      <td className="px-4 py-3 text-center whitespace-nowrap">
                        <button
                          onClick={() => handleStartEdit(p)}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-dourado-light transition-colors"
                          title="Editar preço"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                );
              })}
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
    </div>
  );
};
