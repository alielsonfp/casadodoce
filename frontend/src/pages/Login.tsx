import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Lock, Mail, Sparkles, UtensilsCrossed } from 'lucide-react';

export const Login: React.FC = () => {
  const { login } = useAuth();
  const [email, setEmail] = useState('admin@casadodoce.com.br');
  const [senha, setSenha] = useState('SenhaForteSegura123!');
  const [lembrarMe, setLembrarMe] = useState(true);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCarregando(true);
    setErro('');

    try {
      await login(email, senha);
    } catch (err: any) {
      setErro(err.message || 'Falha ao autenticar. Verifique suas credenciais.');
    } finally {
      setCarregando(false);
    }
  };

  const setDemoCredentials = (roleEmail: string, rolePass: string) => {
    setEmail(roleEmail);
    setSenha(rolePass);
    setErro('');
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-radial from-[#1e071a] via-[#090d16] to-[#04060a] relative overflow-hidden">
      {/* Círculos decorativos de iluminação de fundo */}
      <div className="absolute -top-40 -left-40 w-96 h-96 rounded-full bg-vinho/20 blur-3xl pointer-events-none" />
      <div className="absolute -bottom-40 -right-40 w-96 h-96 rounded-full bg-dourado/10 blur-3xl pointer-events-none" />

      <div className="w-full max-w-md">
        {/* Card Principal de Login */}
        <div className="glass-panel-vinho rounded-3xl p-8 shadow-2xl shadow-black/80 relative z-10 border border-slate-700/60">
          {/* Logo e Título */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-vinho to-vinho-light flex items-center justify-center shadow-xl shadow-vinho/40 border border-vinho-light/40">
              <UtensilsCrossed className="w-8 h-8 text-dourado-light" />
            </div>
            <h1 className="font-serif text-2xl font-bold text-white tracking-wide">
              Casa do Doce
            </h1>
            <p className="text-xs text-dourado-light/80 font-medium tracking-wider uppercase mt-1">
              Painel de Vendas & Cloudflare Pages
            </p>
          </div>

          {/* Alerta de Erro */}
          {erro && (
            <div className="mb-6 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-400" />
              {erro}
            </div>
          )}

          {/* Formulário */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                E-mail Administrativo
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="admin@casadodoce.com.br"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-dourado transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Senha de Acesso
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={senha}
                  onChange={e => setSenha(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full pl-10 pr-4 py-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-dourado transition-colors"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 text-slate-400 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={lembrarMe}
                  onChange={e => setLembrarMe(e.target.checked)}
                  className="rounded bg-slate-900 border-slate-700 text-vinho focus:ring-vinho"
                />
                Lembrar credenciais
              </label>
              <span className="text-dourado-light/80 hover:underline cursor-pointer">
                Esqueceu a senha?
              </span>
            </div>

            <button
              type="submit"
              disabled={carregando}
              className="w-full mt-2 py-3 rounded-xl bg-gradient-to-r from-vinho to-vinho-light hover:brightness-110 text-white font-semibold text-sm shadow-xl shadow-vinho/30 border border-vinho-light/40 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {carregando ? 'Autenticando...' : 'Acessar Painel'}
            </button>
          </form>

          {/* Atalhos Rápidos para Testar os 3 Perfis RBAC */}
          <div className="mt-8 pt-6 border-t border-slate-800/80">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2.5 text-center flex items-center justify-center gap-1.5">
              <Sparkles className="w-3 h-3 text-dourado" />
              Acesso Rápido para Demonstração (RBAC):
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setDemoCredentials('admin@casadodoce.com.br', 'SenhaForteSegura123!')}
                className="px-2 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-[11px] text-dourado-light font-medium transition-colors"
              >
                👑 Admin
              </button>
              <button
                type="button"
                onClick={() => setDemoCredentials('operador@casadodoce.com.br', 'Operador123!')}
                className="px-2 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-[11px] text-indigo-300 font-medium transition-colors"
              >
                💼 Operador
              </button>
              <button
                type="button"
                onClick={() => setDemoCredentials('cozinha@casadodoce.com.br', 'Cozinha123!')}
                className="px-2 py-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-800 border border-slate-700/80 text-[11px] text-teal-300 font-medium transition-colors"
              >
                👨‍🍳 Cozinha
              </button>
            </div>
          </div>
        </div>

        {/* Rodapé Seguro */}
        <div className="text-center mt-6 text-xs text-slate-500">
          Cloudflare Workers V8 • Autenticação JWT com PBKDF2 SHA-256
        </div>
      </div>
    </div>
  );
};
