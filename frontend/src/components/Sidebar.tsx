import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  Bot,
  CakeSlice,
  Clock,
  FileText,
  LayoutDashboard,
  LogOut,
  ShoppingCart,
  UserCheck,
  Users,
  UtensilsCrossed
} from 'lucide-react';
import { StatusBadge } from './StatusBadge';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  isOpenMobile: boolean;
  setIsOpenMobile: (open: boolean) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeTab,
  setActiveTab,
  isOpenMobile,
  setIsOpenMobile
}) => {
  const { user, role, logout } = useAuth();

  // Itens de navegação com RBAC
  const navItems = [
    {
      id: 'pedidos',
      label: 'Painel de Pedidos',
      icon: LayoutDashboard,
      roles: ['admin', 'operador', 'cozinha']
    },
    {
      id: 'carrinhos',
      label: 'Carrinhos em Tempo Real',
      icon: ShoppingCart,
      roles: ['admin', 'operador']
    },
    {
      id: 'produtos',
      label: 'Catálogo de Produtos',
      icon: CakeSlice,
      roles: ['admin', 'operador']
    },
    {
      id: 'clientes',
      label: 'Gestão de Clientes',
      icon: UserCheck,
      roles: ['admin', 'operador']
    },
    // {
    //   id: 'catalogos',
    //   label: 'Central de PDFs (R2)',
    //   icon: FileText,
    //   roles: ['admin']
    // },
    {
      id: 'horarios',
      label: 'Horários & Feriados',
      icon: Clock,
      roles: ['admin']
    },
    {
      id: 'usuarios',
      label: 'Usuários e Acessos',
      icon: Users,
      roles: ['admin']
    },
    {
      id: 'playground',
      label: 'Playground Chatvolt',
      icon: Bot,
      roles: ['admin', 'operador']
    }
  ];

  const allowedNav = navItems.filter(item => role && item.roles.includes(role));

  return (
    <>
      {/* Backdrop Mobile */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-black/60 z-30 lg:hidden backdrop-blur-sm"
          onClick={() => setIsOpenMobile(false)}
        />
      )}

      <aside
        className={`fixed lg:static top-0 left-0 bottom-0 z-40 w-72 bg-[#0d131f] border-r border-slate-800/80 flex flex-col transition-transform duration-300 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Header da Barra Lateral */}
        <div className="p-6 border-b border-slate-800/80 bg-gradient-to-b from-vinho-darker/60 to-transparent">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-vinho to-vinho-light flex items-center justify-center shadow-lg shadow-vinho/30 border border-vinho-light/30">
              <UtensilsCrossed className="w-5 h-5 text-dourado-light" />
            </div>
            <div>
              <h1 className="font-serif font-bold text-lg text-white tracking-wide">
                Casa do Doce
              </h1>
              <span className="text-[11px] text-dourado font-medium tracking-wider uppercase">
                Painel Cloudflare
              </span>
            </div>
          </div>
        </div>

        {/* Menu de Navegação */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Módulos do Sistema
          </div>

          {allowedNav.map(item => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActiveTab(item.id);
                  setIsOpenMobile(false);
                }}
                className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-gradient-to-r from-vinho/70 to-vinho-dark/80 text-white shadow-md shadow-vinho/20 border border-vinho-light/40 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Icon
                  className={`w-4 h-4 transition-colors ${
                    isActive ? 'text-dourado-light' : 'text-slate-400'
                  }`}
                />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Card do Usuário Logado & Logout */}
        <div className="p-4 border-t border-slate-800/80 bg-slate-950/40">
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-900/60 border border-slate-800">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 border border-slate-600 flex items-center justify-center font-bold text-dourado-light text-sm flex-shrink-0">
                {user?.nome ? user.nome.charAt(0).toUpperCase() : 'U'}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate">
                  {user?.nome || 'Operador'}
                </div>
                <div className="mt-0.5">
                  <StatusBadge status={role || 'operador'} size="sm" />
                </div>
              </div>
            </div>

            <button
              onClick={logout}
              title="Encerrar sessão"
              className="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors flex-shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
