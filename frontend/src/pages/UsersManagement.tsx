import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { User, UserRole } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import {
  Check,
  Lock,
  Mail,
  Plus,
  Shield,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X
} from 'lucide-react';

export const UsersManagement: React.FC = () => {
  const queryClient = useQueryClient();

  const { data: usuarios, isLoading } = useQuery({
    queryKey: ['usuarios'],
    queryFn: () => api.getUsers()
  });

  const [modalAberto, setModalAberto] = useState(false);
  const [novoNome, setNovoNome] = useState('');
  const [novoEmail, setNovoEmail] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [novoPerfil, setNovoPerfil] = useState<UserRole>('operador');
  const [erro, setErro] = useState('');
  const [mensagemSucesso, setMensagemSucesso] = useState('');

  const createUserMutation = useMutation({
    mutationFn: (novoUsuario: { nome: string; email: string; senha: string; perfil: string }) =>
      api.createUser(novoUsuario),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
      setModalAberto(false);
      setNovoNome('');
      setNovoEmail('');
      setNovaSenha('');
      setMensagemSucesso('Novo operador cadastrado com sucesso!');
      setTimeout(() => setMensagemSucesso(''), 4000);
    },
    onError: (err: any) => {
      setErro(err.message || 'Falha ao cadastrar usuário.');
    }
  });

  const toggleAtivoMutation = useMutation({
    mutationFn: ({ id, ativo }: { id: string; ativo: number }) =>
      api.updateUser(id, { ativo }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] });
    }
  });

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoNome || !novoEmail || !novaSenha) {
      setErro('Preencha todos os campos obrigatórios.');
      return;
    }
    setErro('');
    createUserMutation.mutate({
      nome: novoNome,
      email: novoEmail,
      senha: novaSenha,
      perfil: novoPerfil
    });
  };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Alerta de Sucesso */}
      {mensagemSucesso && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {/* Header com Ação */}
      <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-dourado/20 to-vinho/30 border border-dourado/30 flex items-center justify-center text-dourado-light">
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Controle de Acessos & Perfis (RBAC)</h3>
            <p className="text-xs text-slate-400">
              Gerencie operadores da loja, equipe de cozinha e administradores do sistema.
            </p>
          </div>
        </div>

        <button
          onClick={() => setModalAberto(true)}
          className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-vinho to-vinho-light hover:brightness-110 text-white shadow-md shadow-vinho/30 border border-vinho-light/40 transition-all active:scale-95"
        >
          <UserPlus className="w-4 h-4 text-dourado-light" />
          <span>Cadastrar Novo Usuário</span>
        </button>
      </div>

      {/* Tabela de Usuários */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-slate-950/80 text-[11px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-5 py-3.5">Nome / Identificação</th>
                <th className="px-5 py-3.5">E-mail</th>
                <th className="px-5 py-3.5">Perfil de Acesso</th>
                <th className="px-5 py-3.5">Último Login</th>
                <th className="px-5 py-3.5 text-center">Status</th>
                <th className="px-5 py-3.5 text-center">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {usuarios?.map(u => (
                <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                  <td className="px-5 py-3.5 font-semibold text-white whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-dourado-light text-xs">
                        {u.nome.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div>{u.nome}</div>
                        <div className="text-[10px] text-slate-500 font-mono">{u.id}</div>
                      </div>
                    </div>
                  </td>

                  <td className="px-5 py-3.5 text-slate-300 whitespace-nowrap">
                    {u.email}
                  </td>

                  <td className="px-5 py-3.5 whitespace-nowrap">
                    <StatusBadge status={u.perfil} size="sm" />
                  </td>

                  <td className="px-5 py-3.5 text-[11px] text-slate-400 whitespace-nowrap">
                    {u.ultimo_login ? (
                      new Date(u.ultimo_login).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
                    ) : (
                      <span className="italic text-slate-600">Nunca acessou</span>
                    )}
                  </td>

                  <td className="px-5 py-3.5 text-center whitespace-nowrap">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                        u.ativo === 1
                          ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                          : 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                      }`}
                    >
                      {u.ativo === 1 ? 'Ativo' : 'Bloqueado'}
                    </span>
                  </td>

                  <td className="px-5 py-3.5 text-center whitespace-nowrap">
                    {u.id !== 'usr_admin_01' && (
                      <button
                        onClick={() => toggleAtivoMutation.mutate({ id: u.id, ativo: u.ativo === 1 ? 0 : 1 })}
                        className={`p-1.5 rounded-lg text-xs font-medium transition-colors ${
                          u.ativo === 1
                            ? 'text-slate-400 hover:text-rose-300 hover:bg-rose-500/10'
                            : 'text-slate-400 hover:text-emerald-300 hover:bg-emerald-500/10'
                        }`}
                        title={u.ativo === 1 ? 'Bloquear usuário' : 'Reativar usuário'}
                      >
                        {u.ativo === 1 ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Cadastro de Novo Usuário */}
      {modalAberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#111827] border border-slate-700/80 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#161f30]">
              <div className="flex items-center gap-2 text-dourado">
                <UserPlus className="w-5 h-5" />
                <h3 className="font-semibold text-white">Novo Operador / Usuário</h3>
              </div>
              <button
                onClick={() => setModalAberto(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              {erro && (
                <div className="p-3 text-xs bg-rose-500/10 border border-rose-500/30 text-rose-300 rounded-xl">
                  {erro}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nome Completo *
                </label>
                <input
                  type="text"
                  required
                  value={novoNome}
                  onChange={e => setNovoNome(e.target.value)}
                  placeholder="Ex: Carlos Eduardo"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-dourado"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  E-mail de Acesso *
                </label>
                <input
                  type="email"
                  required
                  value={novoEmail}
                  onChange={e => setNovoEmail(e.target.value)}
                  placeholder="carlos@casadodoce.com.br"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-dourado"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Senha Inicial *
                </label>
                <input
                  type="password"
                  required
                  value={novaSenha}
                  onChange={e => setNovaSenha(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-dourado"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Perfil de Acesso (RBAC) *
                </label>
                <select
                  value={novoPerfil}
                  onChange={e => setNovoPerfil(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2.5 bg-slate-900 border border-slate-700 rounded-xl text-sm text-white focus:outline-none focus:border-dourado"
                >
                  <option value="operador">Operador (Atendimento, Carrinhos, Pedidos e Leitura de Produtos)</option>
                  <option value="cozinha">Cozinha (Visualização exclusiva de produção e marcar como pronto)</option>
                  <option value="admin">Administrador (Acesso total, edição de preços e usuários)</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-800 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 rounded-xl"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={createUserMutation.isPending}
                  className="px-5 py-2 text-xs font-semibold rounded-xl bg-gradient-to-r from-vinho to-vinho-light hover:brightness-110 text-white shadow-lg shadow-vinho/30 border border-vinho-light/40 disabled:opacity-50"
                >
                  {createUserMutation.isPending ? 'Cadastrando...' : 'Cadastrar Usuário'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
