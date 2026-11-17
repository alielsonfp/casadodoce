import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Cart, CartItem, Product } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle,
  Clock,
  ExternalLink,
  MapPin,
  MessageSquare,
  Minus,
  PackagePlus,
  Phone,
  Plus,
  RefreshCw,
  Save,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  Trash2,
  User,
  X
} from 'lucide-react';

export const CartsMonitor: React.FC = () => {
  const queryClient = useQueryClient();
  const [statusFiltro, setStatusFiltro] = useState('todos');
  const [buscaTexto, setBuscaTexto] = useState('');

  // Estado do Modal de Fechamento Manual
  const [carrinhoSelecionado, setCarrinhoSelecionado] = useState<Cart | null>(null);
  const [modalFecharAberto, setModalFecharAberto] = useState(false);

  // Queries com polling otimizado para o plano Free D1
  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['carrinhos', statusFiltro],
    queryFn: () => api.getCarts(statusFiltro),
    refetchInterval: 30000,
    refetchIntervalInBackground: false
  });

  const deleteCartMutation = useMutation({
    mutationFn: (chave: string) => api.deleteCart(chave),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['carrinhos'] });
    }
  });

  const carrinhos = data?.carrinhos || [];

  // Filtragem local por texto (telefone, nome do cliente ou chave/conversationId)
  const carrinhosFiltrados = carrinhos.filter(cart => {
    if (!buscaTexto.trim()) return true;
    const termo = buscaTexto.toLowerCase().trim();
    const chave = (cart.chave || '').toLowerCase();
    const cliente = (cart.cliente || '').toLowerCase();
    const fone = (cart.telefone || '').replace(/\D/g, '');
    const conversationId = (cart.conversation_id || '').toLowerCase();
    return (
      chave.includes(termo) ||
      cliente.includes(termo) ||
      fone.includes(termo) ||
      conversationId.includes(termo)
    );
  });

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

  const handleAbrirFecharPedido = (carrinho: Cart) => {
    setCarrinhoSelecionado(carrinho);
    setModalFecharAberto(true);
  };

  return (
    <div className="space-y-6">
      {/* Header com Filtros, Busca e Contador */}
      <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 shadow-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500/20 to-vinho/30 border border-amber-500/30 flex items-center justify-center text-amber-300">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Monitor de Conversas e Carrinhos</h3>
            <p className="text-xs text-slate-400">
              {carrinhosFiltrados.length} {carrinhosFiltrados.length === 1 ? 'conversa listada' : 'conversas listadas'} no Chatvolt
            </p>
          </div>
        </div>

        {/* Busca e Filtros de Status */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={buscaTexto}
              onChange={e => setBuscaTexto(e.target.value)}
              placeholder="Buscar por telefone, nome ou ID..."
              className="pl-9 pr-3 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 w-56 sm:w-64 transition"
            />
          </div>

          <select
            value={statusFiltro}
            onChange={e => setStatusFiltro(e.target.value)}
            className="px-3.5 py-2 bg-slate-950 border border-slate-700/80 rounded-xl text-xs text-white focus:outline-none focus:border-amber-400 cursor-pointer"
          >
            <option value="todos">Todos os Carrinhos</option>
            <option value="aberto">Em Aberto (Ativos)</option>
            <option value="abandonado">Abandonados</option>
            <option value="convertido">Convertidos em Pedido</option>
            <option value="aguardando_cadastro">Aguardando Cadastro</option>
          </select>

          {/* Botão Sincronizar */}
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="p-2 rounded-xl bg-slate-950 border border-slate-700/80 text-slate-300 hover:text-white hover:border-amber-400 transition-colors"
            title="Sincronizar carrinhos"
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin text-amber-300' : ''}`} />
          </button>
        </div>
      </div>

      {/* Grid de Carrinhos */}
      {carrinhosFiltrados.length === 0 ? (
        <div className="p-12 text-center rounded-2xl bg-slate-900/40 border border-slate-800">
          <ShoppingBag className="w-12 h-12 mx-auto text-slate-600 mb-3" />
          <h4 className="text-sm font-semibold text-slate-300">Nenhum carrinho encontrado</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            {buscaTexto
              ? 'Nenhum resultado corresponde à sua pesquisa. Tente outro termo ou limpe o filtro.'
              : 'Assim que clientes adicionarem itens pelo bot do WhatsApp/Chatvolt, as conversas serão listadas aqui em tempo real.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {carrinhosFiltrados.map(cart => {
            let itensList: any[] = [];
            try {
              itensList = JSON.parse(cart.itens_json || '[]');
            } catch {}

            return (
              <div
                key={cart.chave}
                className="glass-panel rounded-2xl p-5 border border-slate-700/80 hover:border-amber-500/40 transition-all flex flex-col justify-between space-y-4 shadow-lg bg-slate-900/70"
              >
                {/* Header do Card */}
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-amber-400 font-bold text-xs border border-slate-700">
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
                    <div className="flex flex-col items-end gap-1">
                      <StatusBadge status={cart.status} size="sm" />
                      {Number(cart.fechado_pelo_consultor) === 1 && (
                        <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/35 text-[10px] font-semibold whitespace-nowrap">
                          Fechado pelo Consultor
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Detalhes da Encomenda */}
                  {(cart.retirada_ou_entrega || cart.loja || cart.data_encomenda) && (
                    <div className="p-2 rounded-lg bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-400 mb-3 space-y-0.5">
                      <div className="flex items-center gap-1.5 text-slate-300 font-medium">
                        {cart.retirada_ou_entrega === 'Entrega' ? (
                          <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        ) : (
                          <Store className="w-3.5 h-3.5 text-amber-400" />
                        )}
                        <span>{cart.retirada_ou_entrega || 'Retirada'}</span>
                        {cart.loja && <span>• {cart.loja}</span>}
                      </div>
                      {cart.data_encomenda && (
                        <div className="flex items-center gap-1.5 text-slate-400 text-[10px]">
                          <Calendar className="w-3 h-3 text-slate-500" />
                          <span>Para: {cart.data_encomenda}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Itens do Carrinho */}
                  <div className="space-y-1.5 pt-1">
                    <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider flex justify-between items-center">
                      <span>Itens ({itensList.length}):</span>
                    </div>
                    {itensList.length === 0 ? (
                      <div className="text-xs text-slate-500 italic">Carrinho vazio</div>
                    ) : (
                      <div className="space-y-1 max-h-36 overflow-y-auto pr-1">
                        {itensList.map((item, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between text-xs py-1 border-b border-slate-800/60 last:border-none gap-2"
                          >
                            <span className="text-slate-200 truncate flex items-center gap-1.5">
                              <span className="truncate">
                                {item.quantidade}{item.unidade === 'kg' ? ' kg' : 'x'} {item.nome} {item.tamanho ? `(${item.tamanho})` : ''}
                              </span>
                              {(item.avulso || !item.produto_id) && (
                                <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[9px] font-semibold flex-shrink-0">
                                  Exceção
                                </span>
                              )}
                            </span>
                            <span className="font-mono text-amber-300 whitespace-nowrap">
                              {item.preco_tipo === 'sob_consulta' && !(item.subtotal > 0)
                                ? 'Sob consulta'
                                : `R$ ${(item.subtotal || 0).toFixed(2)}`}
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

                  <div className="flex flex-col gap-2">
                    {/* Botão de Fechamento Manual pelo Atendente */}
                    <button
                      onClick={() => handleAbrirFecharPedido(cart)}
                      className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-vinho to-amber-700 hover:from-vinho-light hover:to-amber-600 text-white text-xs font-semibold flex items-center justify-center gap-2 shadow-md transition-all active:scale-[0.98]"
                    >
                      <CheckCircle className="w-4 h-4 text-amber-300" />
                      <span>Editar / Fechar Pedido</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {/* Botão de Recuperar no WhatsApp */}
                      <button
                        onClick={() => handleRecoverWhatsApp(cart)}
                        disabled={!cart.telefone}
                        className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white border border-emerald-500/40 text-xs font-medium flex items-center justify-center gap-1.5 transition-all disabled:opacity-30"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Recuperar via WhatsApp</span>
                        <ExternalLink className="w-3 h-3 opacity-70" />
                      </button>

                      {/* Descartar Carrinho */}
                      <button
                        onClick={() => {
                          if (confirm(`Deseja remover este carrinho do monitor? (${cart.cliente || cart.chave})`)) {
                            deleteCartMutation.mutate(cart.chave);
                          }
                        }}
                        title="Remover carrinho"
                        className="p-2 rounded-xl bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-500/30 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal de Análise e Fechamento Manual */}
      {modalFecharAberto && carrinhoSelecionado && (
        <ModalFecharCarrinho
          cart={carrinhoSelecionado}
          onClose={() => {
            setModalFecharAberto(false);
            setCarrinhoSelecionado(null);
          }}
          onCartUpdated={updatedCart => {
            queryClient.invalidateQueries({ queryKey: ['carrinhos'] });
            setCarrinhoSelecionado(updatedCart);
          }}
          onSuccess={() => {
            queryClient.invalidateQueries({ queryKey: ['carrinhos'] });
            queryClient.invalidateQueries({ queryKey: ['pedidos'] });
            setModalFecharAberto(false);
            setCarrinhoSelecionado(null);
          }}
        />
      )}
    </div>
  );
};

// =========================================================================
// SUBCOMPONENTE: MODAL DE ANÁLISE E FECHAMENTO MANUAL DE CARRINHO
// =========================================================================
interface ModalFecharCarrinhoProps {
  cart: Cart;
  onClose: () => void;
  onCartUpdated: (updatedCart: Cart) => void;
  onSuccess: () => void;
}

const ModalFecharCarrinho: React.FC<ModalFecharCarrinhoProps> = ({ cart, onClose, onCartUpdated, onSuccess }) => {
  // Itens em edição
  const [itens, setItens] = useState<CartItem[]>(() => {
    try {
      return JSON.parse(cart.itens_json || '[]');
    } catch {
      return [];
    }
  });

  // Dados logísticos
  const [cliente, setCliente] = useState(cart.cliente || '');
  const [telefone, setTelefone] = useState(cart.telefone || '');
  const [retiradaOuEntrega, setRetiradaOuEntrega] = useState(cart.retirada_ou_entrega || 'Retirada');
  const [loja, setLoja] = useState(cart.loja || 'Loja Centro');
  const [endereco, setEndereco] = useState(cart.endereco || '');
  const [cep, setCep] = useState('');
  const [dataEncomenda, setDataEncomenda] = useState(cart.data_encomenda || '');
  const [periodoEntrega, setPeriodoEntrega] = useState(cart.periodo_entrega || 'Tarde');
  const [horarioEntrega, setHorarioEntrega] = useState(cart.horario_entrega || '');
  const [observacoes, setObservacoes] = useState('');

  // Exceção
  const [aprovacaoExcecao, setAprovacaoExcecao] = useState(false);
  const [motivoExcecao, setMotivoExcecao] = useState('');

  // Busca e adição de novos produtos (do catálogo)
  const [buscaProduto, setBuscaProduto] = useState('');
  const [produtosSugestoes, setProdutosSugestoes] = useState<Product[]>([]);
  const [buscandoProdutos, setBuscandoProdutos] = useState(false);
  const [buscaRealizada, setBuscaRealizada] = useState(false);

  // Adição de produto fora do catálogo (Exceção — NÃO salva na tabela produtos)
  const [mostrarFormAvulso, setMostrarFormAvulso] = useState(false);
  const [avulsoNome, setAvulsoNome] = useState('');
  const [avulsoTamanho, setAvulsoTamanho] = useState('');
  const [avulsoUnidade, setAvulsoUnidade] = useState<'unidade' | 'kg'>('unidade');
  const [avulsoQuantidade, setAvulsoQuantidade] = useState('1');
  const [avulsoPreco, setAvulsoPreco] = useState('');
  const [avulsoSobConsulta, setAvulsoSobConsulta] = useState(false);
  const [avulsoObservacao, setAvulsoObservacao] = useState('');
  const [avulsoErro, setAvulsoErro] = useState('');

  // Estados de submissão
  const [salvando, setSalvando] = useState(false);
  const [salvandoCarrinho, setSalvandoCarrinho] = useState(false);
  const [erroMsg, setErroMsg] = useState('');
  const [sucessoMsg, setSucessoMsg] = useState('');
  const [avisoHorario, setAvisoHorario] = useState('');

  // Recálculo do Total
  const totalFinal = itens.reduce((sum, item) => {
    if (item.preco_tipo === 'sob_consulta' && !(Number(item.preco_numerico) > 0)) return sum;
    const qtd = Number(item.quantidade) || 0;
    const preco = item.preco_numerico !== undefined ? item.preco_numerico : parseFloat(String(item.preco).replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
    return sum + (qtd * preco);
  }, 0);

  // Alteração de Quantidade (suporte a decimais/kg)
  const handleAlterarQuantidade = (index: number, novaQtdStr: string) => {
    const limpo = novaQtdStr.replace(',', '.');
    const valor = parseFloat(limpo);
    const novas = [...itens];
    if (isNaN(valor) || valor <= 0) {
      novas[index] = { ...novas[index], quantidade: 0, subtotal: 0 };
    } else {
      const preco = novas[index].preco_numerico !== undefined
        ? Number(novas[index].preco_numerico)
        : parseFloat(String(novas[index].preco).replace(/[^\d.,]/g, '').replace(',', '.')) || 0;
      const ehSobConsulta = novas[index].preco_tipo === 'sob_consulta' && preco <= 0;
      novas[index] = {
        ...novas[index],
        quantidade: valor,
        subtotal: ehSobConsulta ? 0 : Math.round(valor * preco * 100) / 100
      };
    }
    setItens(novas);
  };

  // Alteração de Preço Unitário (para itens de exceção / fora do catálogo)
  const handleAlterarPrecoItem = (index: number, novoPrecoStr: string) => {
    const limpo = novoPrecoStr.replace(',', '.');
    const valor = parseFloat(limpo);
    const novas = [...itens];
    const qtd = Number(novas[index].quantidade) || 0;
    if (isNaN(valor) || valor <= 0) {
      novas[index] = {
        ...novas[index],
        preco_numerico: 0,
        preco: 'Sob consulta',
        preco_tipo: 'sob_consulta',
        subtotal: 0
      };
    } else {
      novas[index] = {
        ...novas[index],
        preco_numerico: valor,
        preco: `R$ ${valor.toFixed(2).replace('.', ',')}`,
        preco_tipo: novas[index].unidade === 'kg' ? 'estimado' : 'fixo',
        subtotal: Math.round(qtd * valor * 100) / 100
      };
    }
    setItens(novas);
  };

  const handleRemoverItem = (index: number) => {
    setItens(itens.filter((_, idx) => idx !== index));
  };

  // Busca de produtos para adicionar ao carrinho
  const handleBuscarProdutos = async (termo: string) => {
    setBuscaProduto(termo);
    if (termo.trim().length < 2) {
      setProdutosSugestoes([]);
      setBuscaRealizada(false);
      return;
    }
    setBuscandoProdutos(true);
    try {
      const canalBusca = cart.canal === 'Revenda' ? 'Revenda' : 'Cliente';
      const res = await api.getProducts({ termo: termo.trim(), canal: canalBusca, limite: 8 });
      setProdutosSugestoes(res.produtos || []);
      setBuscaRealizada(true);
    } catch {
      setProdutosSugestoes([]);
      setBuscaRealizada(true);
    } finally {
      setBuscandoProdutos(false);
    }
  };

  const handleAdicionarProduto = (prod: Product) => {
    const novoItem: CartItem = {
      produto_id: prod.id,
      nome: prod.nome,
      tamanho: prod.tamanho || '',
      unidade: prod.unidade || 'unidade',
      preco: prod.preco,
      preco_numerico: prod.preco_numerico,
      quantidade: 1,
      subtotal: prod.preco_numerico || 0
    };
    setItens([...itens, novoItem]);
    setBuscaProduto('');
    setProdutosSugestoes([]);
    setBuscaRealizada(false);
  };

  const abrirFormAvulso = (nomeInicial = '') => {
    setAvulsoErro('');
    if (nomeInicial) setAvulsoNome(nomeInicial);
    setMostrarFormAvulso(true);
    setBuscaProduto('');
    setProdutosSugestoes([]);
    setBuscaRealizada(false);
  };

  const resetarFormAvulso = () => {
    setAvulsoNome('');
    setAvulsoTamanho('');
    setAvulsoUnidade('unidade');
    setAvulsoQuantidade('1');
    setAvulsoPreco('');
    setAvulsoSobConsulta(false);
    setAvulsoObservacao('');
    setAvulsoErro('');
    setMostrarFormAvulso(false);
  };

  const handleAdicionarProdutoAvulso = () => {
    setAvulsoErro('');
    const nomeLimpo = avulsoNome.trim();
    if (!nomeLimpo) {
      setAvulsoErro('Informe o nome do produto de exceção.');
      return;
    }

    const qtdNum = parseFloat(avulsoQuantidade.replace(',', '.'));
    if (isNaN(qtdNum) || qtdNum <= 0) {
      setAvulsoErro('Informe uma quantidade válida maior que zero.');
      return;
    }

    const precoNum = avulsoSobConsulta ? 0 : parseFloat(avulsoPreco.replace(',', '.'));
    if (!avulsoSobConsulta && (isNaN(precoNum) || precoNum <= 0)) {
      setAvulsoErro('Informe o preço unitário ou marque "Sob consulta".');
      return;
    }

    const subtotal = avulsoSobConsulta ? 0 : Math.round(qtdNum * precoNum * 100) / 100;
    const novoItem: CartItem = {
      produto_id: null,
      nome: nomeLimpo,
      tamanho: avulsoTamanho.trim(),
      unidade: avulsoUnidade,
      preco: avulsoSobConsulta ? 'Sob consulta' : `R$ ${precoNum.toFixed(2).replace('.', ',')}`,
      preco_numerico: avulsoSobConsulta ? 0 : precoNum,
      preco_tipo: avulsoSobConsulta ? 'sob_consulta' : avulsoUnidade === 'kg' ? 'estimado' : 'fixo',
      quantidade: qtdNum,
      subtotal,
      observacao: avulsoObservacao.trim() || undefined,
      avulso: true
    };

    setItens([...itens, novoItem]);
    resetarFormAvulso();
  };

  // Busca de CEP para preenchimento de endereço
  const handleConsultarCep = async () => {
    if (!cep.trim()) return;
    try {
      const res = await api.lookupCep(cep);
      if (res.ok && res.endereco) {
        const e = res.endereco;
        const enderecoAuto = `${e.logradouro}, - ${e.bairro}, ${e.cidade}/${e.uf} - CEP ${e.cep}`;
        setEndereco(enderecoAuto);
      } else {
        alert(res.motivo || 'CEP não encontrado.');
      }
    } catch {
      alert('Erro ao consultar CEP.');
    }
  };

  // Salvar alterações no carrinho sem fechar o pedido ainda
  const handleSalvarCarrinho = async () => {
    setErroMsg('');
    setSucessoMsg('');

    const itensValidos = itens.filter(i => (Number(i.quantidade) || 0) > 0);
    setSalvandoCarrinho(true);
    try {
      const payload = {
        cliente,
        telefone,
        itens: itensValidos,
        retirada_ou_entrega: retiradaOuEntrega,
        loja: retiradaOuEntrega === 'Retirada' ? loja : '',
        endereco: retiradaOuEntrega === 'Entrega' ? endereco : '',
        data_encomenda: dataEncomenda,
        periodo_entrega: periodoEntrega,
        horario_entrega: horarioEntrega
      };
      const res = await api.updateCartManually(cart.chave, payload);
      setSucessoMsg('Alterações salvas no carrinho com sucesso (sem alterar o catálogo de produtos).');
      if (res.carrinho) {
        onCartUpdated(res.carrinho);
      }
    } catch (err: any) {
      setErroMsg(err.message || 'Erro ao salvar alterações do carrinho.');
    } finally {
      setSalvandoCarrinho(false);
    }
  };

  // Submissão do Fechamento
  const handleConfirmarFechamento = async () => {
    setErroMsg('');
    setSucessoMsg('');
    setAvisoHorario('');

    const itensValidos = itens.filter(i => (Number(i.quantidade) || 0) > 0);
    if (itensValidos.length === 0) {
      setErroMsg('O pedido precisa ter pelo menos um item com quantidade válida.');
      return;
    }

    if (aprovacaoExcecao && motivoExcecao.trim().length < 10) {
      setErroMsg('A justificativa da aprovação de exceção é obrigatória e deve ter pelo menos 10 caracteres.');
      return;
    }

    setSalvando(true);
    try {
      const payload = {
        cliente,
        telefone,
        itens: itensValidos,
        retirada_ou_entrega: retiradaOuEntrega,
        loja: retiradaOuEntrega === 'Retirada' ? loja : '',
        endereco: retiradaOuEntrega === 'Entrega' ? endereco : '',
        data_encomenda: dataEncomenda,
        periodo_entrega: periodoEntrega,
        horario_entrega: horarioEntrega,
        observacoes,
        aprovacao_excecao: aprovacaoExcecao,
        motivo_excecao: motivoExcecao
      };

      const res = await api.closeCartManually(cart.chave, payload);
      alert(`✅ Pedido ${res.id_pedido} gerado com sucesso!`);
      onSuccess();
    } catch (err: any) {
      const msg = err.message || 'Erro ao fechar pedido.';
      setErroMsg(msg);
      // Se for violação de horário, ativa a opção de exceção para o atendente
      if (msg.toLowerCase().includes('horário') || msg.toLowerCase().includes('antecedência') || msg.toLowerCase().includes('domingo') || msg.toLowerCase().includes('fechada')) {
        setAvisoHorario(msg);
        setAprovacaoExcecao(true);
      }
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-4 sm:p-5 border-b border-slate-800 bg-slate-950/80 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-vinho/30 border border-vinho/50 flex items-center justify-center text-amber-300">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Analisar e Fechar Pedido</h3>
              <p className="text-xs text-slate-400">
                Carrinho: <span className="font-mono text-amber-300">{cart.chave}</span>
                {cart.conversation_id && ` • ID: ${cart.conversation_id}`}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Corpo com Scroll */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1 text-xs sm:text-sm">
          {/* Mensagens de Sucesso, Erro e Alerta */}
          {sucessoMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-start gap-2.5">
              <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div className="flex-1">{sucessoMsg}</div>
              <button
                type="button"
                onClick={() => setSucessoMsg('')}
                className="text-emerald-400/70 hover:text-emerald-200"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {erroMsg && (
            <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <span className="font-semibold">Atenção: </span>
                {erroMsg}
              </div>
            </div>
          )}

          {avisoHorario && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <span className="font-semibold">Regra de Horário / Antecedência: </span>
                {avisoHorario}
                <div className="mt-1 text-slate-300">
                  Para prosseguir fora do horário padrão, preencha o motivo na seção de <b>Aprovação de Exceção</b> abaixo.
                </div>
              </div>
            </div>
          )}

          {/* Dados do Cliente */}
          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800 space-y-3">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <User className="w-4 h-4 text-amber-400" />
              Dados do Cliente
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Nome do Cliente</label>
                <input
                  type="text"
                  value={cliente}
                  onChange={e => setCliente(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                  placeholder="Nome do cliente"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Telefone / WhatsApp</label>
                <input
                  type="text"
                  value={telefone}
                  onChange={e => setTelefone(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                  placeholder="(48) 99999-9999"
                />
              </div>
            </div>
          </div>

          {/* Revisão de Itens e Quantidades */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-amber-400" />
                Itens do Pedido (Edição de Quantidade / Decimais em kg)
              </h4>
              <span className="text-xs text-amber-400 font-semibold">
                Total: R$ {totalFinal.toFixed(2)}
              </span>
            </div>

            {/* Tabela de Itens */}
            <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/40">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Produto</th>
                    <th className="py-2.5 px-3">Tamanho</th>
                    <th className="py-2.5 px-3 w-28 text-center">Quantidade</th>
                    <th className="py-2.5 px-3 text-right">Preço Unit.</th>
                    <th className="py-2.5 px-3 text-right">Subtotal</th>
                    <th className="py-2.5 px-2 text-center w-10">Remover</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {itens.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-500 italic">
                        Nenhum item no carrinho. Adicione produtos abaixo.
                      </td>
                    </tr>
                  ) : (
                    itens.map((item, idx) => {
                      const ehAvulso = Boolean(item.avulso) || !item.produto_id;
                      const ehSobConsulta = item.preco_tipo === 'sob_consulta' && !(Number(item.preco_numerico) > 0);
                      return (
                        <tr key={idx} className="hover:bg-slate-800/30">
                          <td className="py-2 px-3">
                            <div className="flex items-center flex-wrap gap-1.5">
                              <span className="font-medium text-white">{item.nome}</span>
                              {ehAvulso && (
                                <span
                                  className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[9px] font-semibold"
                                  title="Item de exceção: adicionado apenas neste carrinho, não cadastrado no catálogo"
                                >
                                  Fora do catálogo
                                </span>
                              )}
                            </div>
                            {item.observacao && (
                              <div className="text-[10px] text-slate-400 mt-0.5">
                                Obs: {item.observacao}
                              </div>
                            )}
                          </td>
                          <td className="py-2 px-3 text-slate-400">
                            {item.tamanho || '-'}
                            {item.unidade === 'kg' && (
                              <span className="ml-1 text-[10px] text-slate-500">(kg)</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-center">
                            <input
                              type="number"
                              step="0.1"
                              min="0.1"
                              value={item.quantidade}
                              onChange={e => handleAlterarQuantidade(idx, e.target.value)}
                              className="w-20 px-2 py-1 bg-slate-900 border border-slate-700 rounded text-center text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                            />
                          </td>
                          <td className="py-2 px-3 text-right text-slate-400 font-mono">
                            {ehAvulso ? (
                              <input
                                type="number"
                                step="0.01"
                                min="0"
                                value={item.preco_numerico ?? 0}
                                onChange={e => handleAlterarPrecoItem(idx, e.target.value)}
                                title="Preço unitário (0 = Sob consulta)"
                                className="w-24 px-2 py-1 bg-slate-900 border border-amber-500/40 rounded text-right text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                              />
                            ) : (
                              <span>R$ {(item.preco_numerico || 0).toFixed(2)}</span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right text-amber-300 font-mono font-semibold">
                            {ehSobConsulta ? 'Sob consulta' : `R$ ${(item.subtotal || 0).toFixed(2)}`}
                          </td>
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => handleRemoverItem(idx)}
                              className="p-1 rounded text-slate-400 hover:text-rose-400 transition"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Adicionar Produto do Catálogo ou Produto de Exceção (Fora do Catálogo) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="block text-[11px] text-slate-400">
                  Adicionar produto do catálogo ao carrinho:
                </label>
                <button
                  type="button"
                  onClick={() => {
                    if (mostrarFormAvulso) {
                      resetarFormAvulso();
                    } else {
                      abrirFormAvulso(buscaProduto.trim());
                    }
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 transition cursor-pointer ${
                    mostrarFormAvulso
                      ? 'bg-slate-800 border-slate-700 text-slate-300 hover:text-white'
                      : 'bg-amber-500/10 border-amber-500/40 text-amber-300 hover:bg-amber-500/20'
                  }`}
                >
                  {mostrarFormAvulso ? (
                    <>
                      <X className="w-3.5 h-3.5" />
                      <span>Fechar produto de exceção</span>
                    </>
                  ) : (
                    <>
                      <PackagePlus className="w-3.5 h-3.5" />
                      <span>+ Produto fora do catálogo (Exceção)</span>
                    </>
                  )}
                </button>
              </div>

              <div className="relative">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={buscaProduto}
                    onChange={e => handleBuscarProdutos(e.target.value)}
                    placeholder="Pesquise por nome no catálogo (ex: Torta Alemã, Ninho, Morango...)"
                    className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                  />
                  {buscandoProdutos && (
                    <RefreshCw className="w-3.5 h-3.5 absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 animate-spin" />
                  )}
                </div>

                {/* Sugestões do catálogo */}
                {produtosSugestoes.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 bg-slate-950 border border-slate-700 rounded-xl shadow-xl overflow-hidden max-h-48 overflow-y-auto">
                    {produtosSugestoes.map(p => (
                      <div
                        key={p.id}
                        onClick={() => handleAdicionarProduto(p)}
                        className="p-2.5 hover:bg-slate-800/80 cursor-pointer flex items-center justify-between border-b border-slate-800/50 last:border-none text-xs"
                      >
                        <div>
                          <span className="font-semibold text-white">{p.nome}</span>
                          {p.tamanho && <span className="text-slate-400 ml-1.5">({p.tamanho})</span>}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-amber-300">R$ {p.preco_numerico.toFixed(2)}</span>
                          <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 text-[10px] rounded">
                            Adicionar +
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Atalho quando a busca não encontra produto no catálogo */}
                {buscaRealizada && !buscandoProdutos && produtosSugestoes.length === 0 && buscaProduto.trim().length >= 2 && !mostrarFormAvulso && (
                  <div className="mt-1.5 p-2.5 rounded-xl bg-slate-950 border border-amber-500/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-slate-400">
                      Nenhum produto encontrado no catálogo para <strong className="text-white">"{buscaProduto.trim()}"</strong>.
                    </span>
                    <button
                      type="button"
                      onClick={() => abrirFormAvulso(buscaProduto.trim())}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 font-semibold flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <PackagePlus className="w-3.5 h-3.5" />
                      <span>Adicionar como exceção (fora do catálogo)</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Formulário inline: Produto de Exceção (não cadastra no catálogo) */}
              {mostrarFormAvulso && (
                <div className="p-4 rounded-xl bg-amber-950/15 border border-amber-500/35 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h5 className="text-xs font-bold text-amber-200 flex items-center gap-1.5">
                        <PackagePlus className="w-4 h-4 text-amber-400" />
                        <span>Adicionar Produto Fora do Catálogo (Exceção)</span>
                      </h5>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Este item entra apenas neste carrinho/pedido e <strong className="text-slate-200">não</strong> será adicionado ao catálogo de produtos.
                      </p>
                    </div>
                  </div>

                  {avulsoErro && (
                    <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{avulsoErro}</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                    <div className="sm:col-span-6">
                      <label className="block text-[11px] text-slate-300 mb-1">Nome do Produto *</label>
                      <input
                        type="text"
                        value={avulsoNome}
                        onChange={e => setAvulsoNome(e.target.value)}
                        placeholder="Ex: Torta Especial Pistache com Framboesa"
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] text-slate-300 mb-1">Tamanho (opcional)</label>
                      <input
                        type="text"
                        value={avulsoTamanho}
                        onChange={e => setAvulsoTamanho(e.target.value)}
                        placeholder="Ex: P, M, G..."
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] text-slate-300 mb-1">Unidade</label>
                      <select
                        value={avulsoUnidade}
                        onChange={e => setAvulsoUnidade(e.target.value as 'unidade' | 'kg')}
                        className="w-full px-2.5 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                      >
                        <option value="unidade">Unidade (un)</option>
                        <option value="kg">Peso (kg)</option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label className="block text-[11px] text-slate-300 mb-1">
                        Quantidade * {avulsoUnidade === 'kg' && <span className="text-slate-500">(kg)</span>}
                      </label>
                      <input
                        type="number"
                        step={avulsoUnidade === 'kg' ? '0.1' : '1'}
                        min="0.1"
                        value={avulsoQuantidade}
                        onChange={e => setAvulsoQuantidade(e.target.value)}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white font-mono text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-[11px] text-slate-300 mb-1">
                        Preço Unitário (R$) {!avulsoSobConsulta && '*'}
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        disabled={avulsoSobConsulta}
                        value={avulsoSobConsulta ? '' : avulsoPreco}
                        onChange={e => setAvulsoPreco(e.target.value)}
                        placeholder={avulsoSobConsulta ? 'Sob consulta' : 'Ex: 85.00'}
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white font-mono text-xs focus:outline-none focus:border-amber-400 disabled:opacity-50"
                      />
                    </div>

                    <div className="sm:col-span-5 flex items-end pb-1">
                      <label className="flex items-center gap-2 text-[11px] text-amber-200 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={avulsoSobConsulta}
                          onChange={e => setAvulsoSobConsulta(e.target.checked)}
                          className="w-3.5 h-3.5 rounded border-amber-500 text-amber-500 focus:ring-0"
                        />
                        <span>Sob consulta (sem preço definido)</span>
                      </label>
                    </div>

                    <div className="sm:col-span-12">
                      <label className="block text-[11px] text-slate-300 mb-1">Observação do item (opcional)</label>
                      <input
                        type="text"
                        value={avulsoObservacao}
                        onChange={e => setAvulsoObservacao(e.target.value)}
                        placeholder="Ex: Recheio especial combinado com a cliente pelo WhatsApp"
                        className="w-full px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-500/20">
                    <div className="text-[11px] text-slate-300">
                      Subtotal do item:{' '}
                      <span className="font-mono font-bold text-amber-300">
                        {avulsoSobConsulta
                          ? 'Sob consulta'
                          : `R$ ${(
                              (parseFloat(avulsoQuantidade.replace(',', '.')) || 0) *
                              (parseFloat(avulsoPreco.replace(',', '.')) || 0)
                            ).toFixed(2)}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={resetarFormAvulso}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={handleAdicionarProdutoAvulso}
                        className="px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-slate-950 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer shadow-sm"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Adicionar ao Carrinho</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Dados de Entrega / Retirada e Agendamento */}
          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800 space-y-4">
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-2">
              <MapPin className="w-4 h-4 text-amber-400" />
              Logística e Agendamento da Entrega / Retirada
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Modalidade</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRetiradaOuEntrega('Retirada')}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 transition ${
                      retiradaOuEntrega === 'Retirada'
                        ? 'bg-vinho/30 border-vinho text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5" />
                    Retirada na Loja
                  </button>
                  <button
                    type="button"
                    onClick={() => setRetiradaOuEntrega('Entrega')}
                    className={`flex-1 py-2 px-3 rounded-lg text-xs font-medium border flex items-center justify-center gap-1.5 transition ${
                      retiradaOuEntrega === 'Entrega'
                        ? 'bg-vinho/30 border-vinho text-white'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    Entrega em Domicílio
                  </button>
                </div>
              </div>

              {retiradaOuEntrega === 'Retirada' ? (
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Loja de Retirada</label>
                  <select
                    value={loja}
                    onChange={e => setLoja(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                  >
                    <option value="Loja Centro">Loja Centro (Criciúma)</option>
                    <option value="Loja Próspera">Loja Próspera (Criciúma)</option>
                    <option value="Loja Içara">Loja Içara</option>
                  </select>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <div className="w-32">
                      <label className="block text-[11px] text-slate-400 mb-1">CEP</label>
                      <input
                        type="text"
                        value={cep}
                        onChange={e => setCep(e.target.value)}
                        placeholder="88800-000"
                        className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        onClick={handleConsultarCep}
                        className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 rounded-lg text-xs transition"
                      >
                        Buscar CEP
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Endereço Completo</label>
                    <input
                      type="text"
                      value={endereco}
                      onChange={e => setEndereco(e.target.value)}
                      placeholder="Rua, número, bairro, cidade..."
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Data e Período */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1 flex items-center gap-1">
                  <Calendar className="w-3 h-3 text-amber-400" />
                  Data da Encomenda
                </label>
                <input
                  type="date"
                  value={dataEncomenda}
                  onChange={e => setDataEncomenda(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-amber-400" />
                  Período
                </label>
                <select
                  value={periodoEntrega}
                  onChange={e => setPeriodoEntrega(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                >
                  <option value="Manhã">Manhã (08:00 - 12:00)</option>
                  <option value="Tarde">Tarde (13:00 - 18:00)</option>
                  <option value="Comercial">Horário Comercial</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Horário Específico (opcional)</label>
                <input
                  type="time"
                  value={horarioEntrega}
                  onChange={e => setHorarioEntrega(e.target.value)}
                  className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">Observações do Atendimento / Cozinha</label>
              <textarea
                value={observacoes}
                onChange={e => setObservacoes(e.target.value)}
                rows={2}
                placeholder="Ex: Cliente prefere retirar às 11h. Sem embalagem para presente."
                className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
              />
            </div>
          </div>

          {/* Seção de Aprovação de Exceção */}
          <div className="bg-amber-950/20 border border-amber-500/30 p-4 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-amber-200">
                <input
                  type="checkbox"
                  checked={aprovacaoExcecao}
                  onChange={e => setAprovacaoExcecao(e.target.checked)}
                  className="w-4 h-4 rounded border-amber-500 text-amber-500 focus:ring-0"
                />
                <span>Fechar com aprovação de exceção (Permite contornar regras de horário / antecedência)</span>
              </label>
            </div>

            {aprovacaoExcecao && (
              <div className="space-y-1.5 pt-1">
                <label className="block text-[11px] text-amber-300 font-medium">
                  Justificativa / Motivo da Exceção * <span className="text-[10px] text-slate-400">(mínimo de 10 caracteres)</span>
                </label>
                <textarea
                  value={motivoExcecao}
                  onChange={e => setMotivoExcecao(e.target.value)}
                  rows={2}
                  placeholder="Ex: Autorizado pelo gerente Carlos devido a cliente ser parceiro corporativo e retirada já alinhada com a produção."
                  className="w-full px-3 py-2 bg-slate-950 border border-amber-500/50 rounded-lg text-white text-xs focus:outline-none focus:border-amber-400"
                />
                <span className="text-[10px] text-slate-400">
                  {motivoExcecao.trim().length} / 10 caracteres mínimos
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Footer com Ações */}
        <div className="p-4 sm:p-5 border-t border-slate-800 bg-slate-950/80 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={salvando || salvandoCarrinho}
            className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition"
          >
            Cancelar
          </button>

          <div className="flex flex-wrap items-center gap-3">
            <div className="text-right">
              <div className="text-[10px] text-slate-400">Total a Fechar:</div>
              <div className="text-base font-bold text-amber-300 font-mono">
                R$ {totalFinal.toFixed(2)}
              </div>
            </div>

            {cart.status !== 'convertido' && (
              <button
                type="button"
                onClick={handleSalvarCarrinho}
                disabled={salvando || salvandoCarrinho}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-600 text-xs font-semibold flex items-center gap-2 transition active:scale-95 disabled:opacity-50 cursor-pointer"
                title="Salva as alterações neste carrinho sem fechar o pedido ainda"
              >
                {salvandoCarrinho ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin text-amber-300" />
                    <span>Salvando...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-amber-300" />
                    <span>Salvar Carrinho</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handleConfirmarFechamento}
              disabled={salvando || salvandoCarrinho || itens.length === 0}
              className={`px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg transition active:scale-95 text-white ${
                aprovacaoExcecao
                  ? 'bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-600 shadow-amber-600/30'
                  : 'bg-gradient-to-r from-vinho to-vinho-light hover:from-vinho-light hover:to-vinho shadow-vinho/30'
              } disabled:opacity-50 cursor-pointer`}
            >
              {salvando ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Fechando Pedido...</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>{aprovacaoExcecao ? 'Fechar com Aprovação' : 'Fechar Pedido'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
