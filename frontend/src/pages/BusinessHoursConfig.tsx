import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import {
  Calendar,
  Check,
  Clock,
  Info,
  Plus,
  Save,
  Trash2
} from 'lucide-react';

export const BusinessHoursConfig: React.FC = () => {
  const { role } = useAuth();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['configuracoes_horarios'],
    queryFn: () => api.getConfigs()
  });

  const [segSexAberto, setSegSexAberto] = useState(true);
  const [segSexInicio, setSegSexInicio] = useState('07:00');
  const [segSexFim, setSegSexFim] = useState('18:00');

  const [sabAberto, setSabAberto] = useState(true);
  const [sabInicio, setSabInicio] = useState('08:00');
  const [sabFim, setSabFim] = useState('12:00');

  const [domAberto, setDomAberto] = useState(false);
  const [domInicio, setDomInicio] = useState('00:00');
  const [domFim, setDomFim] = useState('00:00');

  const [feriados, setFeriados] = useState<string[]>([]);
  const [novoFeriado, setNovoFeriado] = useState('');
  const [mensagemSucesso, setMensagemSucesso] = useState('');

  useEffect(() => {
    if (data?.configuracoes) {
      if (data.configuracoes['horarios_semana']) {
        try {
          const h = JSON.parse(data.configuracoes['horarios_semana']);
          if (h.seg_sex) {
            setSegSexAberto(!!h.seg_sex.aberto);
            setSegSexInicio(h.seg_sex.abertura || '07:00');
            setSegSexFim(h.seg_sex.fechamento || '18:00');
          }
          if (h.sab) {
            setSabAberto(!!h.sab.aberto);
            setSabInicio(h.sab.abertura || '08:00');
            setSabFim(h.sab.fechamento || '12:00');
          }
          if (h.dom) {
            setDomAberto(!!h.dom.aberto);
            setDomInicio(h.dom.abertura || '00:00');
            setDomFim(h.dom.fechamento || '00:00');
          }
        } catch {}
      }

      if (data.configuracoes['feriados']) {
        try {
          const f = JSON.parse(data.configuracoes['feriados']);
          if (Array.isArray(f)) setFeriados(f);
        } catch {}
      }
    }
  }, [data]);

  const saveConfigMutation = useMutation({
    mutationFn: async () => {
      const horariosObj = {
        seg_sex: { aberto: segSexAberto, abertura: segSexInicio, fechamento: segSexFim },
        sab: { aberto: sabAberto, abertura: sabInicio, fechamento: sabFim },
        dom: { aberto: domAberto, abertura: domInicio, fechamento: domFim }
      };

      await api.updateConfig('horarios_semana', JSON.stringify(horariosObj), 'Horários de atendimento semanal');
      await api.updateConfig('feriados', JSON.stringify(feriados), 'Feriados cadastrados');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['configuracoes_horarios'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard_stats'] });
      setMensagemSucesso('Configurações de horários e feriados salvas com sucesso!');
      setTimeout(() => setMensagemSucesso(''), 4000);
    }
  });

  const handleAddFeriado = () => {
    if (!novoFeriado) return;
    if (!feriados.includes(novoFeriado)) {
      setFeriados([...feriados, novoFeriado].sort());
    }
    setNovoFeriado('');
  };

  const handleRemoveFeriado = (dataRemover: string) => {
    setFeriados(feriados.filter(d => d !== dataRemover));
  };

  const statusLoja = data?.status_loja;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Alerta de Sucesso */}
      {mensagemSucesso && (
        <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{mensagemSucesso}</span>
        </div>
      )}

      {/* Cartão de Status em Tempo Real */}
      {statusLoja && (
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex flex-wrap items-center justify-between gap-4 shadow-lg">
          <div className="flex items-center gap-3">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                statusLoja.aberto_agora
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
              }`}
            >
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-base font-bold text-white">
                  Status Atual: {statusLoja.aberto_agora ? 'Loja Aberta Agora' : 'Loja Fechada'}
                </h4>
                <span className="text-xs text-slate-400 font-mono">
                  ({statusLoja.dia_semana}, {statusLoja.horario_atual})
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{statusLoja.mensagem}</p>
            </div>
          </div>

          <div className="text-right">
            <div className="text-[11px] text-slate-400 uppercase font-semibold">Próxima Abertura:</div>
            <div className="text-xs font-bold text-dourado-light">{statusLoja.proxima_abertura}</div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Bloco 1: Janelas Semanais */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-700/80 space-y-5 shadow-xl">
          <div className="flex items-center gap-2 text-dourado-light font-bold text-sm">
            <Clock className="w-4 h-4" />
            <h3>Horário de Atendimento Semanal</h3>
          </div>

          {/* Segunda a Sexta */}
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-xs text-white">Segunda a Sexta-feira</span>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={segSexAberto}
                  onChange={e => setSegSexAberto(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-vinho"
                />
                Aberto
              </label>
            </div>

            {segSexAberto && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Abertura:</label>
                  <input
                    type="time"
                    value={segSexInicio}
                    onChange={e => setSegSexInicio(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono focus:outline-none focus:border-dourado"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Fechamento:</label>
                  <input
                    type="time"
                    value={segSexFim}
                    onChange={e => setSegSexFim(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono focus:outline-none focus:border-dourado"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Sábado */}
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-xs text-white">Sábado</span>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={sabAberto}
                  onChange={e => setSabAberto(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-vinho"
                />
                Aberto
              </label>
            </div>

            {sabAberto && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Abertura:</label>
                  <input
                    type="time"
                    value={sabInicio}
                    onChange={e => setSabInicio(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono focus:outline-none focus:border-dourado"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Fechamento:</label>
                  <input
                    type="time"
                    value={sabFim}
                    onChange={e => setSabFim(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono focus:outline-none focus:border-dourado"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Domingo */}
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-xs text-white">Domingo</span>
              <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={domAberto}
                  onChange={e => setDomAberto(e.target.checked)}
                  className="rounded bg-slate-800 border-slate-700 text-vinho"
                />
                Aberto
              </label>
            </div>

            {domAberto && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Abertura:</label>
                  <input
                    type="time"
                    value={domInicio}
                    onChange={e => setDomInicio(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono focus:outline-none focus:border-dourado"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">Fechamento:</label>
                  <input
                    type="time"
                    value={domFim}
                    onChange={e => setDomFim(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-900 border border-slate-700 rounded-lg text-white font-mono focus:outline-none focus:border-dourado"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Bloco 2: Feriados e Exceções */}
        <div className="glass-panel p-6 rounded-3xl border border-slate-700/80 space-y-5 shadow-xl flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-dourado-light font-bold text-sm">
              <Calendar className="w-4 h-4" />
              <h3>Cadastro de Feriados e Recessos</h3>
            </div>

            <p className="text-xs text-slate-400">
              Nos dias cadastrados, o atendimento humano fica suspenso e o chatbot avisa automaticamente os clientes sobre a data do próximo retorno.
            </p>

            {/* Adicionar Novo Feriado */}
            <div className="flex items-center gap-2">
              <input
                type="date"
                value={novoFeriado}
                onChange={e => setNovoFeriado(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-xl text-xs text-white focus:outline-none focus:border-dourado"
              />
              <button
                type="button"
                onClick={handleAddFeriado}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 border border-slate-700 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Adicionar</span>
              </button>
            </div>

            {/* Lista de Feriados */}
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
              {feriados.map(dataFeriado => (
                <div
                  key={dataFeriado}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80 text-xs text-slate-300"
                >
                  <span className="font-mono">{dataFeriado}</span>
                  <button
                    onClick={() => handleRemoveFeriado(dataFeriado)}
                    className="text-slate-500 hover:text-rose-400 transition-colors"
                    title="Remover data"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Botão de Salvar Alterações */}
          {role === 'admin' && (
            <button
              onClick={() => saveConfigMutation.mutate()}
              disabled={saveConfigMutation.isPending}
              className="w-full mt-4 py-3 rounded-xl bg-gradient-to-r from-vinho to-vinho-light hover:brightness-110 text-white font-semibold text-xs shadow-lg shadow-vinho/30 border border-vinho-light/40 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              <Save className="w-4 h-4 text-dourado-light" />
              <span>{saveConfigMutation.isPending ? 'Salvando...' : 'Salvar Todas as Configurações'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
