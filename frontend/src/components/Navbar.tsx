import React from 'react';
import { Menu, Plus, RefreshCw, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { StoreStatus } from '../types';

interface NavbarProps {
  activeTab: string;
  setIsOpenMobile: (open: boolean) => void;
  onNewOrderClick?: () => void;
  storeStatus?: StoreStatus;
  isFetching?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setIsOpenMobile,
  onNewOrderClick,
  storeStatus,
  isFetching
}) => {
  const { role } = useAuth();

  const tabTitles: Record<string, { title: string; desc: string }> = {
    pedidos: {
      title: 'Kanban & Gestão de Pedidos',
      desc: 'Acompanhe a produção, entrega e impressão de comandas em tempo real.'
    },
    carrinhos: {
      title: 'Carrinhos Ativos no Chatvolt',
      desc: 'Monitore clientes em atendimento e recupere vendas abandonadas.'
    },
    produtos: {
      title: 'Catálogo de Produtos (858 Itens)',
      desc: 'Pesquisa rápida, variação por canais (Cliente/Revenda) e edição inline.'
    },
    catalogos: {
      title: 'Gerenciador de Catálogos (PDF)',
      desc: 'Adicione, substitua arquivos PDF e gerencie os catálogos dos canais Cliente e Revenda.'
    },
    horarios: {
      title: 'Horários de Atendimento & Feriados',
      desc: 'Definição dinâmica de funcionamento semanal e exceções de feriados.'
    },
    usuarios: {
      title: 'Usuários e Controle de Acessos (RBAC)',
      desc: 'Gerencie permissões para administradores, operadores e equipe de cozinha.'
    },
    playground: {
      title: 'Playground & Simulador Chatvolt',
      desc: 'Disparo de ferramentas do bot, testes de latência e chamadas de API.'
    }
  };

  const currentTab = tabTitles[activeTab] || {
    title: 'Painel Casa do Doce',
    desc: 'Sistema de vendas, chatbot e atendimento.'
  };

  return (
    <header className="h-20 bg-[#0d131f]/80 backdrop-blur-md border-b border-slate-800/80 px-6 flex items-center justify-between sticky top-0 z-20">
      {/* Lado Esquerdo: Botão Menu Mobile & Título */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => setIsOpenMobile(true)}
          className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div>
          <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
            {currentTab.title}
          </h2>
          <p className="text-xs text-slate-400 hidden sm:block">
            {currentTab.desc}
          </p>
        </div>
      </div>

      {/* Lado Direito: Status da Loja, Indicador de Polling e Botão Novo Pedido */}
      <div className="flex items-center gap-3">
        {/* Status de Funcionamento */}
        {storeStatus && (
          <div
            className={`hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-medium ${
              storeStatus.aberto_agora
                ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                storeStatus.aberto_agora ? 'bg-emerald-400 animate-pulse' : 'bg-rose-400'
              }`}
            />
            <span>{storeStatus.aberto_agora ? 'Loja Aberta' : 'Loja Fechada'}</span>
            <span className="text-[10px] text-slate-400">({storeStatus.horario_atual})</span>
          </div>
        )}

        {/* Indicador de Polling / Sincronização */}
        <div
          title="Sincronização em tempo real (atualização a cada 15s)"
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-400"
        >
          <RefreshCw className={`w-3 h-3 text-dourado ${isFetching ? 'animate-spin' : ''}`} />
          <span>Auto-sync 15s</span>
        </div>

        {/* Botão Novo Pedido (Apenas Admin e Operador) */}
        {role !== 'cozinha' && onNewOrderClick && (
          <button
            onClick={onNewOrderClick}
            className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-vinho to-vinho-light hover:brightness-110 text-white shadow-md shadow-vinho/30 border border-vinho-light/40 transition-all active:scale-95"
          >
            <Plus className="w-4 h-4 text-dourado-light" />
            <span className="hidden sm:inline">Novo Pedido</span>
          </button>
        )}
      </div>
    </header>
  );
};
