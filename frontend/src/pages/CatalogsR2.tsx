import React, { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '../services/api';
import { CatalogPDF } from '../types';
import {
  Check,
  CloudUpload,
  Copy,
  Download,
  ExternalLink,
  FileText,
  HardDrive,
  RefreshCw,
  Sparkles
} from 'lucide-react';

export const CatalogsR2: React.FC = () => {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedChave, setSelectedChave] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [uploadStatus, setUploadStatus] = useState<{ chave: string; msg: string; type: 'success' | 'error' | 'loading' } | null>(null);

  const { data: catalogos, isLoading } = useQuery({
    queryKey: ['catalogos_r2'],
    queryFn: () => api.getCatalogs()
  });

  const uploadMutation = useMutation({
    mutationFn: ({ chave, file }: { chave: string; file: File }) =>
      api.uploadCatalog(chave, file),
    onMutate: ({ chave }) => {
      setUploadStatus({ chave, msg: 'Enviando PDF diretamente para o Cloudflare R2...', type: 'loading' });
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['catalogos_r2'] });
      setUploadStatus({
        chave: variables.chave,
        msg: `Upload concluído com sucesso! Arquivo gravado no R2 (${(data.tamanho_bytes / 1024 / 1024).toFixed(2)} MB).`,
        type: 'success'
      });
      setTimeout(() => setUploadStatus(null), 5000);
    },
    onError: (err: any, variables) => {
      setUploadStatus({
        chave: variables.chave,
        msg: `Falha no upload: ${err.message}`,
        type: 'error'
      });
    }
  });

  const handleSelectFile = (chave: string) => {
    setSelectedChave(chave);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && selectedChave) {
      uploadMutation.mutate({ chave: selectedChave, file });
    }
  };

  const handleCopyUrl = (url: string, chave: string) => {
    navigator.clipboard.writeText(url);
    setCopiedKey(chave);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes) return 'Tamanho desconhecido';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  return (
    <div className="space-y-6">
      {/* Hidden File Input */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="application/pdf"
        className="hidden"
      />

      {/* Banner Informativo sobre o Cloudflare R2 */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-vinho-darker/90 via-slate-900 to-slate-900 border border-vinho-light/30 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-80 bg-dourado/5 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-dourado-light text-xs font-bold uppercase tracking-wider">
              <HardDrive className="w-4 h-4" />
              Cloudflare R2 Object Storage
            </div>
            <h3 className="text-xl font-bold text-white">Central de Catálogos em PDF da Casa do Doce</h3>
            <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">
              Os 11 catálogos canônicos são servidos pela rede global da Cloudflare com alta velocidade e custo zero de tráfego (egress). O envio de um novo PDF atualiza o arquivo mantendo a mesma URL canônica no bot.
            </p>
          </div>

          <div className="p-3 rounded-2xl bg-slate-950/70 border border-slate-800 text-center min-w-[140px]">
            <div className="text-2xl font-bold text-dourado-light">{catalogos?.length || 11}</div>
            <div className="text-[11px] text-slate-400 font-medium">Catálogos Mapeados</div>
          </div>
        </div>
      </div>

      {/* Alerta de Status de Upload */}
      {uploadStatus && (
        <div
          className={`p-4 rounded-2xl border text-xs font-semibold flex items-center gap-3 transition-all ${
            uploadStatus.type === 'loading'
              ? 'bg-blue-500/10 border-blue-500/30 text-blue-300'
              : uploadStatus.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {uploadStatus.type === 'loading' ? (
            <RefreshCw className="w-4 h-4 animate-spin text-blue-400" />
          ) : uploadStatus.type === 'success' ? (
            <Check className="w-4 h-4 text-emerald-400" />
          ) : (
            <FileText className="w-4 h-4 text-rose-400" />
          )}
          <span>{uploadStatus.msg}</span>
        </div>
      )}

      {/* Grid com os 11 Catálogos */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {catalogos?.map(cat => (
          <div
            key={cat.chave}
            className="glass-panel rounded-2xl p-5 border border-slate-700/80 hover:border-vinho-light/60 transition-all flex flex-col justify-between space-y-4 shadow-lg group"
          >
            {/* Topo do Card */}
            <div>
              <div className="flex items-start justify-between gap-2 mb-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-vinho/30 to-vinho-dark/40 border border-vinho-light/30 flex items-center justify-center text-dourado-light">
                  <FileText className="w-5 h-5" />
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                    cat.canal === 'Cliente'
                      ? 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                      : 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                  }`}
                >
                  Canal {cat.canal}
                </span>
              </div>

              <h4 className="text-base font-bold text-white group-hover:text-dourado-light transition-colors">
                {cat.titulo}
              </h4>
              <div className="text-xs font-mono text-slate-400 mt-0.5">
                Chave: <span className="text-slate-300 font-semibold">{cat.chave}</span>
              </div>

              {/* Detalhes do Arquivo */}
              <div className="mt-3 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-1.5 text-xs text-slate-400">
                <div className="flex items-center justify-between">
                  <span>Tamanho:</span>
                  <span className="font-mono font-bold text-slate-200">
                    {formatBytes(cat.tamanho_bytes)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span>Objeto R2:</span>
                  <span className="font-mono text-[10px] text-slate-400 truncate max-w-[160px]">
                    {cat.r2_object_key}
                  </span>
                </div>
              </div>
            </div>

            {/* Ações */}
            <div className="space-y-2 pt-2 border-t border-slate-800">
              {/* Botão de Substituir / Fazer Upload no R2 */}
              <button
                onClick={() => handleSelectFile(cat.chave)}
                disabled={uploadMutation.isPending}
                className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-vinho text-slate-200 hover:text-white border border-slate-700 hover:border-vinho-light/60 text-xs font-semibold flex items-center justify-center gap-2 transition-all"
              >
                <CloudUpload className="w-4 h-4 text-dourado" />
                <span>Atualizar PDF no Cloudflare R2</span>
              </button>

              {/* Ações Secundárias (Download e Copiar Link Canônico) */}
              <div className="flex items-center gap-2">
                <a
                  href={cat.url_publica}
                  target="_blank"
                  rel="noreferrer"
                  className="flex-1 py-1.5 px-2 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-300 flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5 text-slate-400" />
                  <span>Baixar / Visualizar</span>
                </a>

                <button
                  onClick={() => handleCopyUrl(cat.url_publica, cat.chave)}
                  className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-dourado transition-colors"
                  title="Copiar URL canônica"
                >
                  {copiedKey === cat.chave ? (
                    <Check className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Copy className="w-4 h-4 text-slate-400" />
                  )}
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
