import React from 'react';
import { OrderStatus, UserRole } from '../types';

interface StatusBadgeProps {
  status: OrderStatus | UserRole | string;
  size?: 'sm' | 'md' | 'lg';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const getStyle = () => {
    switch (status) {
      // Status de Pedidos
      case 'Aguardando Pagamento':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'Em Produção':
        return 'bg-blue-500/15 text-blue-300 border-blue-500/30';
      case 'Pronto':
      case 'Pronto para Retirada':
        return 'bg-purple-500/15 text-purple-300 border-purple-500/30';
      case 'Saiu para Entrega':
        return 'bg-orange-500/15 text-orange-300 border-orange-500/30';
      case 'Entregue':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
      case 'Cancelado':
        return 'bg-rose-500/15 text-rose-300 border-rose-500/30';

      // Status de Carrinhos
      case 'aberto':
        return 'bg-sky-500/15 text-sky-300 border-sky-500/30';
      case 'abandonado':
        return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
      case 'convertido':
        return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';

      // Perfis RBAC
      case 'admin':
        return 'bg-dourado/20 text-dourado-light border-dourado/40';
      case 'operador':
        return 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';
      case 'cozinha':
        return 'bg-teal-500/20 text-teal-300 border-teal-500/30';

      default:
        return 'bg-slate-700/30 text-slate-300 border-slate-600/30';
    }
  };

  const sizeClasses = {
    sm: 'text-[11px] px-2 py-0.5',
    md: 'text-xs px-2.5 py-1',
    lg: 'text-sm px-3 py-1.5'
  }[size];

  return (
    <span
      className={`inline-flex items-center font-medium rounded-full border ${getStyle()} ${sizeClasses} shadow-sm backdrop-blur-sm`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-80" />
      {status}
    </span>
  );
};
