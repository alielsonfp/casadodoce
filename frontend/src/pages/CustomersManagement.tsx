import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { Customer, Order } from '../types';
import { useAuth } from '../context/AuthContext';
import {
  AlertCircle,
  Building2,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Edit2,
  ExternalLink,
  Eye,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  ShoppingBag,
  Store,
  Trash2,
  User,
  UserPlus,
  UserX,
  Users,
  X
} from 'lucide-react';

const POR_PAGINA = 50;

// "554899648766" -> "4899648766": o maskPhone corta em 11 dígitos antes de tirar o 55
function semDDI(tel: string) {
  const d = (tel || '').replace(/\D/g, '');
  return d.startsWith('55') && d.length >= 12 ? d.slice(2) : d;
}
import { StatusBadge } from '../components/StatusBadge';

// --- MÁSCARAS E VALIDAÇÕES UTILITÁRIAS ---
function maskCPF(v: string) {
  return v
    .replace(/\D/g, '')
    .slice(0, 11)
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d)/, '$1.$2')
    .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
}

function maskCNPJ(v: string) {
  return v
    .replace(/\D/g, '')
    .slice(0, 14)
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

function maskPhone(v: string) {
  let r = v.replace(/\D/g, '').slice(0, 11);
  if (r.startsWith('55') && r.length > 11) r = r.slice(2);
  if (r.length > 10) {
    return r.replace(/^(\d{2})(\d{5})(\d{4})$/, '($1) $2-$3');
  } else if (r.length > 6) {
    return r.replace(/^(\d{2})(\d{4})(\d{0,4})$/, '($1) $2-$3');
  } else if (r.length > 2) {
    return r.replace(/^(\d{2})(\d{0,5})$/, '($1) $2');
  }
  return r;
}

function maskCEP(v: string) {
  return v.replace(/\D/g, '').slice(0, 8).replace(/^(\d{5})(\d)/, '$1-$2');
}

function maskDocumentForDisplay(doc?: string) {
  if (!doc) return '-';
  const limpo = doc.replace(/\D/g, '');
  if (limpo.length === 11) {
    return `***.***.${limpo.slice(6, 9)}-${limpo.slice(9, 11)}`;
  } else if (limpo.length === 14) {
    return `**.***.${limpo.slice(5, 8)}/${limpo.slice(8, 12)}-**`;
  }
  return doc.length > 5 ? `***${doc.slice(-4)}` : doc;
}

function isValidCPF(cpf: string): boolean {
  const c = cpf.replace(/\D/g, '');
  if (c.length !== 11 || /^(\d)\1{10}$/.test(c)) return false;
  let soma = 0;
  for (let i = 0; i < 9; i++) soma += parseInt(c[i]) * (10 - i);
  let resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  if (resto !== parseInt(c[9])) return false;
  soma = 0;
  for (let i = 0; i < 10; i++) soma += parseInt(c[i]) * (11 - i);
  resto = (soma * 10) % 11;
  if (resto === 10 || resto === 11) resto = 0;
  return resto === parseInt(c[10]);
}

function isValidCNPJ(cnpj: string): boolean {
  const c = cnpj.replace(/\D/g, '');
  if (c.length !== 14 || /^(\d)\1{13}$/.test(c)) return false;
  let tamanho = c.length - 2;
  let numeros = c.substring(0, tamanho);
  const digitos = c.substring(tamanho);
  let soma = 0;
  let pos = tamanho - 7;
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
    if (pos < 2) pos = 9;
  }
  let resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  if (resultado !== parseInt(digitos.charAt(0))) return false;
  tamanho++;
  numeros = c.substring(0, tamanho);
  soma = 0;
  pos = tamanho - 7;
  for (let i = tamanho; i >= 1; i--) {
    soma += parseInt(numeros.charAt(tamanho - i)) * pos--;
    if (pos < 2) pos = 9;
  }
  resultado = soma % 11 < 2 ? 0 : 11 - (soma % 11);
  return resultado === parseInt(digitos.charAt(1));
}

function isValidBirthDate(dataStr: string): { valid: boolean; message?: string } {
  if (!dataStr) return { valid: false, message: 'Data de nascimento é obrigatória para Pessoa Física.' };
  const d = new Date(dataStr);
  if (isNaN(d.getTime())) return { valid: false, message: 'Data de nascimento inválida.' };
  const hoje = new Date();
  if (d > hoje) return { valid: false, message: 'Data de nascimento não pode ser futura.' };
  const idade = hoje.getFullYear() - d.getFullYear() - (hoje < new Date(hoje.getFullYear(), d.getMonth(), d.getDate()) ? 1 : 0);
  if (idade > 125) return { valid: false, message: 'Idade inválida (superior a 125 anos).' };
  return { valid: true };
}

export const CustomersManagement: React.FC = () => {
  const { role } = useAuth();
  const queryClient = useQueryClient();

  // o que está no campo; a busca só roda 400 ms depois de parar de digitar
  const [buscaDigitada, setBuscaDigitada] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filtroTipo, setFiltroTipo] = useState<'' | 'PF' | 'PJ'>('');
  const [filtroRevenda, setFiltroRevenda] = useState<'' | 'sim' | 'nao'>('');
  const [soComPedidos, setSoComPedidos] = useState(false);
  const [pagina, setPagina] = useState(0);
  const [semCadastroAberto, setSemCadastroAberto] = useState(false);
  const [revendaForm, setRevendaForm] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(null);

  // Form State Completo
  const [tipoPessoa, setTipoPessoa] = useState<'PF' | 'PJ'>('PF');
  const [formData, setFormData] = useState({
    nome: '',
    razao_social: '',
    nome_fantasia: '',
    cpf: '',
    cnpj: '',
    documento: '',
    data_nascimento: '',
    email: '',
    telefone: '',
    cep: '',
    logradouro: '',
    numero: '',
    complemento: '',
    bairro: '',
    cidade: '',
    estado: '',
    uf: '',
    edificio: '',
    apartamento: '',
    bloco: ''
  });

  const [telefonesExtras, setTelefonesExtras] = useState<string[]>([]);
  const [buscandoCep, setBuscandoCep] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    const t = setTimeout(() => {
      const termo = buscaDigitada.trim();
      if (termo !== searchTerm) {
        setSearchTerm(termo);
        setPagina(0);
      }
    }, 400);
    return () => clearTimeout(t);
  }, [buscaDigitada, searchTerm]);

  // 1. Query: Listar Clientes
  const {
    data: customersData,
    isLoading,
    isFetching
  } = useQuery({
    queryKey: ['clientes', 'lista', searchTerm, filtroTipo, filtroRevenda, soComPedidos, pagina],
    // sem recarga automática: cada carregamento lê a base de clientes e de pedidos
    // (limite diário de leituras do D1); atualiza ao abrir, buscar ou salvar
    queryFn: () => api.getCustomers({
      termo: searchTerm,
      limite: POR_PAGINA,
      offset: pagina * POR_PAGINA,
      tipo: filtroTipo,
      revenda: filtroRevenda,
      com_pedidos: soComPedidos
    }),
    placeholderData: (anterior) => anterior
  });

  // Cards: contam todos os clientes, não só a página
  const { data: resumo } = useQuery({
    queryKey: ['clientes', 'resumo'],
    queryFn: () => api.getCustomersSummary()
  });

  // Números que pediram pelo WhatsApp sem cadastro: só carrega quando o painel abre
  const {
    data: semCadastroData,
    isLoading: carregandoSemCadastro
  } = useQuery({
    queryKey: ['clientes', 'sem-cadastro'],
    queryFn: () => api.getConversationsWithoutCustomer(30),
    enabled: semCadastroAberto
  });

  const mudarFiltro = (aplicar: () => void) => {
    aplicar();
    setPagina(0);
  };
  const limparFiltros = () => {
    setBuscaDigitada('');
    setSearchTerm('');
    setFiltroTipo('');
    setFiltroRevenda('');
    setSoComPedidos(false);
    setPagina(0);
  };
  const temFiltro = !!(searchTerm || filtroTipo || filtroRevenda || soComPedidos);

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
    mutationFn: async (dados: Partial<Customer>) => {
      const salvo = editingCustomer
        ? await api.updateCustomer(editingCustomer.id, dados)
        : await api.createCustomer(dados);
      // aprovação de revenda marcada no formulário (só admin): usa a mesma rota do botão
      // da lojinha, que registra quem aprovou e troca o canal da última conversa
      const id = salvo?.cliente?.id;
      if (role === 'admin' && id && revendaForm !== !!salvo.cliente.revenda_aprovada) {
        await api.setCustomerRevenda(id, revendaForm, revendaForm ? 'Aprovado no cadastro' : 'Revogado no cadastro');
      }
      return salvo;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clientes'] });
      setModalOpen(false);
      setEditingCustomer(null);
      resetForm();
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

  // 5. Mutation: Aprovar / Revogar Revenda (só admin)
  const revendaMutation = useMutation({
    mutationFn: ({ id, aprovada, observacao }: { id: number; aprovada: boolean; observacao: string }) =>
      api.setCustomerRevenda(id, aprovada, observacao),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['clientes'] });
    },
    onError: (err: any) => {
      alert(err.message || 'Erro ao atualizar a revenda do cliente.');
    }
  });

  const handleToggleRevenda = (cli: Customer) => {
    const aprovar = !cli.revenda_aprovada;
    const observacao = prompt(
      aprovar
        ? `Aprovar "${cli.nome}" para comprar como Revenda (preço e catálogo de Revenda)?
Observação (opcional):`
        : `Revogar a Revenda de "${cli.nome}"? Ele passa a ser atendido como Cliente.
Motivo (opcional):`,
      ''
    );
    if (observacao === null) return;
    revendaMutation.mutate({ id: cli.id, aprovada: aprovar, observacao: observacao.trim() });
  };

  const resetForm = () => {
    setTipoPessoa('PF');
    setFormData({
      nome: '',
      razao_social: '',
      nome_fantasia: '',
      cpf: '',
      cnpj: '',
      documento: '',
      data_nascimento: '',
      email: '',
      telefone: '',
      cep: '',
      logradouro: '',
      numero: '',
      complemento: '',
      bairro: '',
      cidade: '',
      estado: '',
      uf: '',
      edificio: '',
      apartamento: '',
      bloco: ''
    });
    setTelefonesExtras([]);
    setRevendaForm(false);
    setFormError('');
  };

  // prefill: vindo de "Conversas sem cadastro" (nome do WhatsApp e telefone da conversa)
  const handleOpenCreate = (prefill?: { nome?: string; telefone?: string; revenda?: boolean }) => {
    setEditingCustomer(null);
    resetForm();
    if (prefill) {
      setFormData(prev => ({
        ...prev,
        nome: prefill.nome || '',
        telefone: prefill.telefone ? maskPhone(semDDI(prefill.telefone)) : ''
      }));
      setRevendaForm(!!prefill.revenda);
    }
    setModalOpen(true);
  };

  const handleOpenEdit = (cli: Customer) => {
    setEditingCustomer(cli);
    const tp = (cli.tipo_pessoa || (cli.cnpj ? 'PJ' : 'PF')).toUpperCase() === 'PJ' ? 'PJ' : 'PF';
    setTipoPessoa(tp);
    setFormData({
      nome: cli.nome || '',
      razao_social: cli.razao_social || '',
      nome_fantasia: cli.nome_fantasia || '',
      cpf: cli.cpf ? maskCPF(cli.cpf) : '',
      cnpj: cli.cnpj ? maskCNPJ(cli.cnpj) : '',
      documento: cli.documento || '',
      data_nascimento: cli.data_nascimento || '',
      email: cli.email || '',
      telefone: cli.telefone ? maskPhone(semDDI(cli.telefone)) : '',
      cep: cli.cep ? maskCEP(cli.cep) : '',
      logradouro: cli.logradouro || '',
      numero: cli.numero || '',
      complemento: cli.complemento || '',
      bairro: cli.bairro || '',
      cidade: cli.cidade || '',
      estado: cli.estado || '',
      uf: cli.uf || '',
      edificio: cli.edificio || '',
      apartamento: cli.apartamento || '',
      bloco: cli.bloco || ''
    });
    setTelefonesExtras((cli.telefones_extras || []).map(t => maskPhone(semDDI(t))));
    setRevendaForm(!!cli.revenda_aprovada);
    setFormError('');
    setModalOpen(true);
  };

  const handleOpenHistory = (id: number) => {
    setSelectedCustomerId(id);
    setHistoryModalOpen(true);
  };

  // Autopreenchimento de CEP via ViaCEP
  const handleConsultarCep = async (cepInformado?: string) => {
    const cepParaBuscar = cepInformado || formData.cep;
    const limpo = cepParaBuscar.replace(/\D/g, '');
    if (limpo.length !== 8) return;

    setBuscandoCep(true);
    try {
      const res = await api.lookupCep(limpo);
      if (res.ok && res.endereco) {
        setFormData(prev => ({
          ...prev,
          logradouro: res.endereco.logradouro || prev.logradouro,
          bairro: res.endereco.bairro || prev.bairro,
          cidade: res.endereco.cidade || prev.cidade,
          uf: res.endereco.uf || prev.uf,
          estado: res.endereco.estado || prev.estado
        }));
      }
    } catch {
      // Ignora falha silenciosa para não travar a digitação do operador
    } finally {
      setBuscandoCep(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    // Validações básicas
    const telLimpo = formData.telefone.replace(/\D/g, '');
    if (!telLimpo || (telLimpo.length !== 10 && telLimpo.length !== 11)) {
      setFormError('Telefone inválido. Informe um número com DDD válido (10 ou 11 dígitos).');
      return;
    }

    const extrasPreenchidos = telefonesExtras.map(t => t.trim()).filter(Boolean);
    const extraInvalido = extrasPreenchidos.find(t => {
      const n = t.replace(/\D/g, '').length;
      return n !== 10 && n !== 11;
    });
    if (extraInvalido) {
      setFormError(`Telefone adicional inválido: ${extraInvalido}. Informe com DDD (10 ou 11 dígitos).`);
      return;
    }

    if (tipoPessoa === 'PF') {
      if (!formData.nome.trim()) {
        setFormError('O Nome Completo é obrigatório para Pessoa Física.');
        return;
      }
      if (formData.cpf && !isValidCPF(formData.cpf)) {
        setFormError('CPF inválido. Verifique os dígitos informados.');
        return;
      }
      const valNasc = isValidBirthDate(formData.data_nascimento);
      if (!valNasc.valid) {
        setFormError(valNasc.message || 'Data de nascimento inválida.');
        return;
      }
    } else {
      if (!formData.razao_social.trim() && !formData.nome.trim()) {
        setFormError('A Razão Social é obrigatória para Pessoa Jurídica.');
        return;
      }
      if (formData.cnpj && !isValidCNPJ(formData.cnpj)) {
        setFormError('CNPJ inválido. Verifique os dígitos informados.');
        return;
      }
    }

    const payload: Partial<Customer> = {
      tipo_pessoa: tipoPessoa,
      nome: tipoPessoa === 'PJ' ? (formData.razao_social.trim() || formData.nome.trim()) : formData.nome.trim(),
      razao_social: formData.razao_social.trim(),
      nome_fantasia: formData.nome_fantasia.trim(),
      cpf: formData.cpf.replace(/\D/g, ''),
      cnpj: formData.cnpj.replace(/\D/g, ''),
      documento: formData.documento.trim() || (tipoPessoa === 'PF' ? formData.cpf.replace(/\D/g, '') : formData.cnpj.replace(/\D/g, '')),
      data_nascimento: formData.data_nascimento,
      email: formData.email.trim(),
      telefone: formData.telefone.trim(),
      cep: formData.cep.replace(/\D/g, ''),
      logradouro: formData.logradouro.trim(),
      numero: formData.numero.trim(),
      complemento: formData.complemento.trim(),
      bairro: formData.bairro.trim(),
      cidade: formData.cidade.trim(),
      estado: formData.estado.trim(),
      uf: formData.uf.trim().toUpperCase(),
      edificio: formData.edificio.trim(),
      apartamento: formData.apartamento.trim(),
      bloco: formData.bloco.trim(),
      telefones_extras: extrasPreenchidos
    };

    saveMutation.mutate(payload);
  };

  const clientes = customersData?.clientes || [];
  const total = customersData?.total || 0;
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  const semCadastro = semCadastroData?.conversas || [];

  const botaoFiltro = (ativo: boolean) =>
    `px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
      ativo
        ? 'bg-vinho/30 border-vinho-light text-amber-200'
        : 'bg-slate-900/80 border-slate-700/80 text-slate-400 hover:text-slate-200'
    }`;

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-gradient-to-r from-[#111827] to-[#151f32] p-6 rounded-2xl border border-slate-800 shadow-lg">
        <div>
          <h1 className="text-2xl font-bold text-slate-100 flex items-center gap-3">
            <Users className="w-7 h-7 text-amber-400" />
            Gestão de Clientes
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Cadastro unificado (PF e PJ), integração com ViaCEP e histórico completo de compras
          </p>
        </div>

        <button
          onClick={() => handleOpenCreate()}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-vinho to-vinho-light hover:from-vinho-light hover:to-vinho text-white rounded-xl font-medium shadow-md shadow-vinho/30 transition-all active:scale-95"
        >
          <UserPlus className="w-5 h-5" />
          Novo Cliente
        </button>
      </div>

      {/* Cards de Métricas (todos os clientes, não só a página) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-[#0f172a]/90 border border-slate-800 p-5 rounded-xl flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-vinho/20 border border-vinho/40 flex items-center justify-center text-amber-300">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total de Clientes</span>
            <div className="text-2xl font-bold text-slate-100">{resumo ? resumo.total : '…'}</div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => mudarFiltro(() => setSoComPedidos(true))}
          title="Mostrar só quem já fez pedido"
          className="text-left bg-[#0f172a]/90 border border-slate-800 hover:border-amber-500/40 p-5 rounded-xl flex items-center gap-4 shadow-sm transition"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
            <ShoppingBag className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Clientes Compradores</span>
            <div className="text-2xl font-bold text-slate-100">{resumo ? resumo.compradores : '…'}</div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => mudarFiltro(() => setFiltroRevenda('sim'))}
          title="Mostrar só os revendedores aprovados"
          className="text-left bg-[#0f172a]/90 border border-slate-800 hover:border-emerald-500/40 p-5 rounded-xl flex items-center gap-4 shadow-sm transition"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <Store className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Revendedores Aprovados</span>
            <div className="text-2xl font-bold text-slate-100">{resumo ? resumo.revendedores : '…'}</div>
          </div>
        </button>
      </div>

      {/* Conversas sem cadastro */}
      <div className="bg-[#0f172a]/90 border border-amber-500/30 rounded-xl overflow-hidden">
        <button
          type="button"
          onClick={() => setSemCadastroAberto(v => !v)}
          className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-800/40 transition"
        >
          <span className="flex items-center gap-2 text-sm font-semibold text-amber-300">
            <UserX className="w-4 h-4" />
            Pediram pelo WhatsApp sem cadastro (últimos 30 dias)
            {semCadastroData && (
              <span className="px-2 py-0.5 rounded-full text-[11px] bg-amber-500/20 border border-amber-500/30">{semCadastroData.total}</span>
            )}
          </span>
          <span className="text-xs text-slate-400">{semCadastroAberto ? 'Fechar' : 'Ver lista'}</span>
        </button>

        {semCadastroAberto && (
          <div className="border-t border-slate-800">
            <p className="px-4 pt-3 text-[11px] text-slate-400">
              Esses números não estão em nenhum cadastro, então a IA atendeu como Cliente (doce M e preço de cliente).
              Se for revendedor, cadastre o número (ou adicione como telefone extra no cadastro dele) e aprove a revenda.
            </p>
            {carregandoSemCadastro ? (
              <div className="py-6 text-center text-slate-400 text-xs">Carregando...</div>
            ) : semCadastro.length === 0 ? (
              <div className="py-6 text-center text-slate-400 text-xs">Nenhum número sem cadastro nos últimos 30 dias.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs text-slate-200 mt-2">
                  <thead className="text-slate-400 uppercase text-[10px] border-b border-slate-800">
                    <tr>
                      <th className="py-2 px-4">Nome no WhatsApp</th>
                      <th className="py-2 px-4">Telefone</th>
                      <th className="py-2 px-4">Carrinho</th>
                      <th className="py-2 px-4">Última atividade</th>
                      <th className="py-2 px-4 text-right">Ação</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {semCadastro.map(conv => (
                      <tr key={conv.telefone} className="hover:bg-slate-800/40">
                        <td className="py-2 px-4 font-semibold">{conv.nome || <span className="text-slate-500 italic">sem nome</span>}</td>
                        <td className="py-2 px-4 font-mono whitespace-nowrap">{maskPhone(semDDI(conv.telefone))}</td>
                        <td className="py-2 px-4 whitespace-nowrap">
                          {conv.total.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
                          <span className="text-slate-500"> · {conv.canal}{conv.status === 'convertido' ? ' · pedido fechado' : ''}</span>
                        </td>
                        <td className="py-2 px-4 text-slate-400 whitespace-nowrap">
                          {conv.ultima_atualizacao
                            ? new Date(conv.ultima_atualizacao.replace(' ', 'T')).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
                            : '-'}
                        </td>
                        <td className="py-2 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenCreate({ nome: conv.nome, telefone: conv.telefone })}
                            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-vinho/30 hover:bg-vinho/50 text-amber-200 border border-vinho-light/40 transition whitespace-nowrap"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            Cadastrar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Barra de Filtro e Busca */}
      <div className="bg-[#0f172a]/90 border border-slate-800 p-4 rounded-xl space-y-3">
        <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
          <div className="relative w-full sm:w-96">
            <Search className="w-5 h-5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={buscaDigitada}
              onChange={(e) => setBuscaDigitada(e.target.value)}
              placeholder="Buscar por nome, CPF/CNPJ, telefone, cidade..."
              className="w-full pl-11 pr-4 py-2 bg-slate-900/80 border border-slate-700/80 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400 transition text-xs sm:text-sm"
            />
          </div>

          <div className="text-xs text-slate-400 flex items-center gap-2">
            {isFetching && <span className="animate-spin w-3 h-3 border-2 border-vinho border-t-transparent rounded-full" />}
            <span>
              {total === 0
                ? 'Nenhum registro'
                : `Exibindo ${pagina * POR_PAGINA + 1}–${pagina * POR_PAGINA + clientes.length} de ${total} registros`}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider mr-1">Tipo</span>
          <button type="button" className={botaoFiltro(filtroTipo === '')} onClick={() => mudarFiltro(() => setFiltroTipo(''))}>Todos</button>
          <button type="button" className={botaoFiltro(filtroTipo === 'PF')} onClick={() => mudarFiltro(() => setFiltroTipo('PF'))}>PF</button>
          <button type="button" className={botaoFiltro(filtroTipo === 'PJ')} onClick={() => mudarFiltro(() => setFiltroTipo('PJ'))}>PJ</button>

          <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider ml-3 mr-1">Revenda</span>
          <button type="button" className={botaoFiltro(filtroRevenda === '')} onClick={() => mudarFiltro(() => setFiltroRevenda(''))}>Todos</button>
          <button type="button" className={botaoFiltro(filtroRevenda === 'sim')} onClick={() => mudarFiltro(() => setFiltroRevenda('sim'))}>Aprovados</button>
          <button type="button" className={botaoFiltro(filtroRevenda === 'nao')} onClick={() => mudarFiltro(() => setFiltroRevenda('nao'))}>Não aprovados</button>

          <button
            type="button"
            className={`${botaoFiltro(soComPedidos)} ml-3`}
            onClick={() => mudarFiltro(() => setSoComPedidos(v => !v))}
          >
            Só com pedidos
          </button>

          {temFiltro && (
            <button
              type="button"
              onClick={limparFiltros}
              className="ml-auto inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
            >
              <X className="w-3.5 h-3.5" />
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {/* Tabela de Clientes */}
      <div className="bg-[#0f172a]/90 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-200">
            <thead className="bg-[#0d131f] text-slate-400 text-xs uppercase font-semibold border-b border-slate-800">
              <tr>
                <th className="py-4 px-4 text-center w-16">Tipo</th>
                <th className="py-4 px-5">Nome / Razão Social</th>
                <th className="py-4 px-5">Documento</th>
                <th className="py-4 px-5">Telefone & WhatsApp</th>
                <th className="py-4 px-5">Cidade / UF</th>
                <th className="py-4 px-4 text-center">Pedidos</th>
                <th className="py-4 px-5 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <div className="flex justify-center items-center gap-3">
                      <div className="animate-spin w-5 h-5 border-2 border-vinho-light border-t-transparent rounded-full" />
                      <span>Carregando clientes...</span>
                    </div>
                  </td>
                </tr>
              ) : clientes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    Nenhum cliente encontrado para a busca informada.
                  </td>
                </tr>
              ) : (
                clientes.map((cli) => {
                  const telLimpo = (cli.telefone || '').replace(/\D/g, '');
                  const waUrl = telLimpo ? `https://wa.me/55${telLimpo.startsWith('55') ? telLimpo.slice(2) : telLimpo}` : null;
                  const isPJ = (cli.tipo_pessoa || (cli.cnpj ? 'PJ' : 'PF')).toUpperCase() === 'PJ';
                  const docExibicao = isPJ ? (cli.cnpj || cli.documento) : (cli.cpf || cli.documento);
                  const cidadeUf = [cli.cidade, cli.uf].filter(Boolean).join(' - ');

                  return (
                    <tr key={cli.id} className="hover:bg-slate-800/40 transition-colors">
                      {/* Badge PF / PJ */}
                      <td className="py-4 px-4 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold ${
                            isPJ
                              ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                              : 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                          }`}
                        >
                          {isPJ ? 'PJ' : 'PF'}
                        </span>
                        {!!cli.revenda_aprovada && (
                          <span
                            title={[
                              cli.revenda_aprovada_em && `Aprovada em ${new Date(cli.revenda_aprovada_em).toLocaleDateString('pt-BR')}`,
                              cli.revenda_observacao
                            ].filter(Boolean).join(' • ') || 'Revenda aprovada'}
                            className="mt-1 mx-auto flex w-fit items-center px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                          >
                            Revenda
                          </span>
                        )}
                      </td>

                      {/* Nome / Razão Social */}
                      <td className="py-4 px-5">
                        <div className="font-semibold text-slate-100 flex items-center gap-2">
                          {cli.nome}
                        </div>
                        {isPJ && cli.nome_fantasia && (
                          <div className="text-[11px] text-amber-400/90">
                            Fantasia: {cli.nome_fantasia}
                          </div>
                        )}
                        {cli.criado_em && (
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            Desde {new Date(cli.criado_em).toLocaleDateString('pt-BR')}
                          </div>
                        )}
                      </td>

                      {/* Documento Mascarado */}
                      <td className="py-4 px-5 font-mono text-xs text-slate-300 whitespace-nowrap">
                        {maskDocumentForDisplay(docExibicao)}
                      </td>

                      {/* Telefone */}
                      <td className="py-4 px-5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-slate-300 text-xs">{maskPhone(semDDI(cli.telefone))}</span>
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
                        {(cli.telefones_extras || []).map(tel => (
                          <div key={tel} className="font-mono text-slate-400 text-[11px] mt-1">
                            + {maskPhone(semDDI(tel))}
                          </div>
                        ))}
                      </td>

                      {/* Cidade / UF */}
                      <td className="py-4 px-5 text-xs text-slate-300 max-w-xs truncate">
                        {cidadeUf ? (
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-amber-400/80 flex-shrink-0" />
                            <span className="truncate">{cidadeUf}</span>
                          </span>
                        ) : (
                          <span className="text-slate-500 italic">Não informada</span>
                        )}
                        {!!cli.endereco_pendente && (
                          <button
                            onClick={() => handleOpenEdit(cli)}
                            title="Cadastrado sem validar o CEP — clique para completar o endereço"
                            className="mt-1 inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/10 text-amber-300 border border-amber-500/30 hover:bg-amber-500/20 transition"
                          >
                            Endereço pendente
                          </button>
                        )}
                      </td>

                      {/* Pedidos */}
                      <td className="py-4 px-4 text-center">
                        <button
                          onClick={() => handleOpenHistory(cli.id)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 hover:bg-vinho/30 text-amber-300 border border-slate-700 hover:border-vinho/40 transition"
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>{cli.total_pedidos || 0}</span>
                        </button>
                      </td>

                      {/* Ações */}
                      <td className="py-4 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleOpenHistory(cli.id)}
                            title="Ver Histórico de Pedidos"
                            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
                          >
                            <Eye className="w-4 h-4" />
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
                              onClick={() => handleToggleRevenda(cli)}
                              disabled={revendaMutation.isPending}
                              title={cli.revenda_aprovada ? 'Revogar Revenda' : 'Aprovar para Revenda'}
                              className={`p-2 rounded-lg border transition disabled:opacity-50 ${
                                cli.revenda_aprovada
                                  ? 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border-emerald-500/40'
                                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-transparent'
                              }`}
                            >
                              <Store className="w-4 h-4" />
                            </button>
                          )}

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

        {/* Paginação */}
        {total > POR_PAGINA && (
          <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-slate-800 text-xs text-slate-400">
            <span>Página {pagina + 1} de {totalPaginas}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPagina(p => Math.max(0, p - 1))}
                disabled={pagina === 0 || isFetching}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition disabled:opacity-40"
              >
                <ChevronLeft className="w-4 h-4" />
                Anterior
              </button>
              <button
                type="button"
                onClick={() => setPagina(p => Math.min(totalPaginas - 1, p + 1))}
                disabled={pagina + 1 >= totalPaginas || isFetching}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition disabled:opacity-40"
              >
                Próxima
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Completo de Criação / Edição de Cliente */}
      {modalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="p-5 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-vinho-darker/60 to-transparent">
              <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                <UserPlus className="w-5 h-5 text-amber-400" />
                {editingCustomer ? `Editar Cliente #${editingCustomer.id}` : 'Novo Cadastro de Cliente'}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="p-5 sm:p-6 overflow-y-auto space-y-5 flex-1 text-xs sm:text-sm">
              {formError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Seletor PF / PJ */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">
                  Tipo de Pessoa
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setTipoPessoa('PF')}
                    className={`py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition ${
                      tipoPessoa === 'PF'
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300 shadow-md'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <User className="w-4 h-4" />
                    Pessoa Física (PF)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTipoPessoa('PJ')}
                    className={`py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition ${
                      tipoPessoa === 'PJ'
                        ? 'bg-purple-600/20 border-purple-500 text-purple-300 shadow-md'
                        : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Building2 className="w-4 h-4" />
                    Pessoa Jurídica (PJ)
                  </button>
                </div>
              </div>

              {/* Campos PF */}
              {tipoPessoa === 'PF' && (
                <div className="space-y-3.5 bg-slate-950/40 p-4 rounded-xl border border-slate-800/80">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Nome Completo *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.nome}
                      onChange={e => setFormData({ ...formData, nome: e.target.value })}
                      placeholder="Ex: Maria Silva"
                      className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        CPF
                      </label>
                      <input
                        type="text"
                        value={formData.cpf}
                        onChange={e => setFormData({ ...formData, cpf: maskCPF(e.target.value) })}
                        placeholder="000.000.000-00"
                        className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-amber-400" />
                        Data de Nascimento *
                      </label>
                      <input
                        type="date"
                        required
                        value={formData.data_nascimento}
                        onChange={e => setFormData({ ...formData, data_nascimento: e.target.value })}
                        className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Campos PJ */}
              {tipoPessoa === 'PJ' && (
                <div className="space-y-3.5 bg-slate-950/40 p-4 rounded-xl border border-slate-800/80">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">
                      Razão Social *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.razao_social}
                      onChange={e => setFormData({ ...formData, razao_social: e.target.value })}
                      placeholder="Ex: Panificadora Central Ltda"
                      className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Nome Fantasia
                      </label>
                      <input
                        type="text"
                        value={formData.nome_fantasia}
                        onChange={e => setFormData({ ...formData, nome_fantasia: e.target.value })}
                        placeholder="Ex: Padaria Central"
                        className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        CNPJ
                      </label>
                      <input
                        type="text"
                        value={formData.cnpj}
                        onChange={e => setFormData({ ...formData, cnpj: maskCNPJ(e.target.value) })}
                        placeholder="00.000.000/0000-00"
                        className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Contato (Telefone & Email) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-amber-400" />
                    Telefone / WhatsApp *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.telefone}
                    onChange={e => setFormData({ ...formData, telefone: maskPhone(e.target.value) })}
                    placeholder="(48) 99999-9999"
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-400"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1 flex items-center gap-1">
                    <Mail className="w-3.5 h-3.5 text-amber-400" />
                    E-mail
                  </label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="cliente@email.com"
                    className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              {/* Telefones adicionais */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-slate-300 flex items-center gap-1">
                    <Phone className="w-3.5 h-3.5 text-amber-400" />
                    Telefones adicionais
                  </label>
                  <button
                    type="button"
                    onClick={() => setTelefonesExtras([...telefonesExtras, ''])}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-[11px] font-medium transition"
                  >
                    + Adicionar número
                  </button>
                </div>
                {telefonesExtras.length === 0 ? (
                  <p className="text-[11px] text-slate-500">
                    Nenhum. O cliente também é identificado por qualquer número adicional cadastrado aqui.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {telefonesExtras.map((tel, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={tel}
                          onChange={e => {
                            const lista = [...telefonesExtras];
                            lista[idx] = maskPhone(e.target.value);
                            setTelefonesExtras(lista);
                          }}
                          placeholder="(48) 99999-9999"
                          className="w-full px-3.5 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-400"
                        />
                        <button
                          type="button"
                          onClick={() => setTelefonesExtras(telefonesExtras.filter((_, i) => i !== idx))}
                          title="Remover número"
                          className="p-2 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 transition"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Endereço Completo com ViaCEP */}
              <div className="space-y-3 bg-slate-950/40 p-4 rounded-xl border border-slate-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-amber-400" />
                    Endereço Completo
                  </span>
                  <span className="text-[10px] text-slate-400">Preenchimento automático via CEP</span>
                </div>

                {/* Linha CEP */}
                <div className="flex items-end gap-2">
                  <div className="w-36">
                    <label className="block text-xs font-medium text-slate-300 mb-1">CEP</label>
                    <input
                      type="text"
                      value={formData.cep}
                      onChange={e => {
                        const masked = maskCEP(e.target.value);
                        setFormData({ ...formData, cep: masked });
                        if (masked.replace(/\D/g, '').length === 8) {
                          handleConsultarCep(masked);
                        }
                      }}
                      onBlur={() => handleConsultarCep()}
                      placeholder="88800-000"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs font-mono focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleConsultarCep()}
                    disabled={buscandoCep}
                    className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium transition flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {buscandoCep ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Search className="w-3.5 h-3.5" />
                    )}
                    <span>Buscar</span>
                  </button>
                </div>

                {/* Logradouro e Número */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-slate-300 mb-1">Rua / Logradouro</label>
                    <input
                      type="text"
                      value={formData.logradouro}
                      onChange={e => setFormData({ ...formData, logradouro: e.target.value })}
                      placeholder="Ex: Rua Coronel Marcos Rovaris"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Número</label>
                    <input
                      type="text"
                      value={formData.numero}
                      onChange={e => setFormData({ ...formData, numero: e.target.value })}
                      placeholder="123"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {/* Bairro, Cidade e UF */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Bairro</label>
                    <input
                      type="text"
                      value={formData.bairro}
                      onChange={e => setFormData({ ...formData, bairro: e.target.value })}
                      placeholder="Centro"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Cidade</label>
                    <input
                      type="text"
                      value={formData.cidade}
                      onChange={e => setFormData({ ...formData, cidade: e.target.value })}
                      placeholder="Criciúma"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1">Estado (UF)</label>
                    <input
                      type="text"
                      maxLength={2}
                      value={formData.uf}
                      onChange={e => setFormData({ ...formData, uf: e.target.value.toUpperCase() })}
                      placeholder="SC"
                      className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs uppercase focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>

                {/* Complemento, Edifício, Bloco e Apto */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Complemento</label>
                    <input
                      type="text"
                      value={formData.complemento}
                      onChange={e => setFormData({ ...formData, complemento: e.target.value })}
                      placeholder="Sala 102"
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Edifício</label>
                    <input
                      type="text"
                      value={formData.edificio}
                      onChange={e => setFormData({ ...formData, edificio: e.target.value })}
                      placeholder="Residencial Sol"
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Bloco</label>
                    <input
                      type="text"
                      value={formData.bloco}
                      onChange={e => setFormData({ ...formData, bloco: e.target.value })}
                      placeholder="B"
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">Apartamento</label>
                    <input
                      type="text"
                      value={formData.apartamento}
                      onChange={e => setFormData({ ...formData, apartamento: e.target.value })}
                      placeholder="304"
                      className="w-full px-2.5 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-slate-100 text-xs focus:outline-none focus:border-amber-400"
                    />
                  </div>
                </div>
              </div>

              {/* Revenda aprovada (só admin) */}
              {role === 'admin' && (
                <label className="flex items-start gap-3 p-3 rounded-xl border border-emerald-500/30 bg-emerald-500/5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={revendaForm}
                    onChange={(e) => setRevendaForm(e.target.checked)}
                    className="mt-0.5 w-4 h-4 accent-emerald-500"
                  />
                  <span>
                    <span className="flex items-center gap-1.5 font-semibold text-emerald-300">
                      <Store className="w-4 h-4" />
                      Revenda aprovada
                    </span>
                    <span className="block text-[11px] text-slate-400 mt-0.5">
                      A IA atende esse cliente como Revenda (doce G, preço e catálogo de revenda) em todos os
                      telefones do cadastro. Sem marcar, ele é atendido como Cliente.
                    </span>
                  </span>
                </label>
              )}

              {/* Botões do Rodapé */}
              <div className="pt-3 flex justify-end gap-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saveMutation.isPending}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-vinho to-vinho-light text-white font-bold text-xs hover:from-vinho-light hover:to-vinho shadow-md shadow-vinho/30 transition disabled:opacity-50 flex items-center gap-2"
                >
                  {saveMutation.isPending ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Salvando Dados...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      <span>{editingCustomer ? 'Atualizar Cliente' : 'Cadastrar Cliente'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal de Histórico de Pedidos do Cliente */}
      {historyModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-[#0f172a] border border-slate-800 rounded-2xl w-full max-w-3xl overflow-hidden shadow-2xl animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            <div className="p-5 sm:p-6 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-vinho-darker/60 to-transparent flex-shrink-0">
              <div>
                <h2 className="text-lg font-bold text-slate-100 flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-amber-400" />
                  Histórico de Pedidos
                </h2>
                {customerDetails?.cliente && (
                  <p className="text-xs text-slate-400 mt-0.5">
                    Cliente: <span className="font-semibold text-slate-200">{customerDetails.cliente.nome}</span> ({maskPhone(customerDetails.cliente.telefone)})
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

            <div className="p-5 sm:p-6 overflow-y-auto flex-1 space-y-4">
              {loadingDetails ? (
                <div className="py-12 text-center text-slate-400 flex items-center justify-center gap-3">
                  <div className="animate-spin w-5 h-5 border-2 border-vinho-light border-t-transparent rounded-full" />
                  <span>Carregando histórico...</span>
                </div>
              ) : !customerDetails?.pedidos || customerDetails.pedidos.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                  <ShoppingBag className="w-12 h-12 mx-auto text-slate-600 mb-3" />
                  <p className="text-sm">Este cliente ainda não possui nenhum pedido finalizado registrado.</p>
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
                          <span className="font-mono font-bold text-amber-400">{ped.id_pedido}</span>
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
                        <div className="text-base font-bold text-emerald-400">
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
                className="px-5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition"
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
