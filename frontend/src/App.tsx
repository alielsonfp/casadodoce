import React, { useState } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Login } from './pages/Login';
import { Sidebar } from './components/Sidebar';
import { Navbar } from './components/Navbar';
import { NewOrderModal } from './components/NewOrderModal';
import { OrdersKanban } from './pages/OrdersKanban';
import { CartsMonitor } from './pages/CartsMonitor';
import { ProductsCatalog } from './pages/ProductsCatalog';
import { CatalogsR2 } from './pages/CatalogsR2';
import { BusinessHoursConfig } from './pages/BusinessHoursConfig';
import { UsersManagement } from './pages/UsersManagement';
import { CustomersManagement } from './pages/CustomersManagement';
import { ChatvoltPlayground } from './pages/ChatvoltPlayground';
import { api } from './services/api';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: true
    }
  }
});

const MainLayout: React.FC = () => {
  const { isAuthenticated, isLoading, role } = useAuth();
  const [activeTab, setActiveTab] = useState('pedidos');
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [newOrderModalOpen, setNewOrderModalOpen] = useState(false);

  // Monitoramento global de estatísticas e horário da loja (otimizado para o plano Free D1)
  const { data: statsData, isFetching, refetch: refetchStats } = useQuery({
    queryKey: ['dashboard_stats'],
    queryFn: () => api.getDashboardStats(),
    enabled: isAuthenticated,
    refetchInterval: 60000,
    refetchIntervalInBackground: false
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#090d16] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-vinho-light border-t-dourado rounded-full animate-spin" />
          <span className="text-xs text-slate-400 font-medium">Carregando Casa do Doce...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login />;
  }

  const renderActivePage = () => {
    switch (activeTab) {
      case 'pedidos':
        return <OrdersKanban />;
      case 'carrinhos':
        return <CartsMonitor />;
      case 'produtos':
        return <ProductsCatalog />;
      case 'clientes':
        return <CustomersManagement />;
      case 'catalogos':
        return <CatalogsR2 />;
      case 'horarios':
        return <BusinessHoursConfig />;
      case 'usuarios':
        return <UsersManagement />;
      case 'playground':
        return <ChatvoltPlayground />;
      default:
        return <OrdersKanban />;
    }
  };

  return (
    <div className="min-h-screen flex bg-[#090d16] text-slate-100">
      {/* Barra Lateral com RBAC */}
      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        isOpenMobile={isOpenMobile}
        setIsOpenMobile={setIsOpenMobile}
      />

      {/* Área Principal de Conteúdo */}
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar
          activeTab={activeTab}
          setIsOpenMobile={setIsOpenMobile}
          onNewOrderClick={() => setNewOrderModalOpen(true)}
          storeStatus={statsData?.status_loja}
          isFetching={isFetching}
        />

        <main className="flex-1 p-6 lg:p-8 overflow-y-auto max-w-[1700px] w-full mx-auto">
          {renderActivePage()}
        </main>
      </div>

      {/* Modal para Adicionar Novo Pedido Manual */}
      <NewOrderModal
        isOpen={newOrderModalOpen}
        onClose={() => setNewOrderModalOpen(false)}
        onOrderCreated={() => {
          queryClient.invalidateQueries({ queryKey: ['pedidos'] });
          queryClient.invalidateQueries({ queryKey: ['dashboard_stats'] });
        }}
      />
    </div>
  );
};

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <MainLayout />
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
