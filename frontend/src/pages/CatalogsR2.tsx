import React, { useState, useRef, useMemo } from 'react';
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
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  AlertCircle,
  FileUp,
  FolderOpen,
  ChevronDown,
  ChevronUp,
  Link2
} from 'lucide-react';

function slugify(text: string, canal: string): string {
  const clean = text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean ? `${clean}_${canal.toLowerCase()}` : '';
}

function extractGoogleDriveIdStrict(value?: string | null): string {
  const raw = (value || '').trim().replace(/^["']+|["']+$/g, '').trim();
  if (!raw) return '';

  const fileDMatch = raw.match(/\/d\/([a-zA-Z0-9_-]+)/);
  if (fileDMatch?.[1]) return fileDMatch[1];

  const queryIdMatch = raw.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  if (queryIdMatch?.[1]) return queryIdMatch[1];

  return '';
}

function normalizeDriveIdInput(value: string): { displayValue: string; driveId: string } {
  const raw = (value || '').trim().replace(/^["']+|["']+$/g, '').trim();
  if (!raw) return { displayValue: '', driveId: '' };

  const strict = extractGoogleDriveIdStrict(raw);
  if (strict) {
    return { displayValue: strict, driveId: strict };
  }

  if (raw.includes('/') || raw.startsWith('http')) {
    return { displayValue: raw, driveId: '' };
  }

  return { displayValue: raw, driveId: raw };
}

function buildDriveUrls(driveId: string) {
  return {
    urlPublica: `https://drive.google.com/uc?export=download&id=${driveId}`,
    linkVisualizacao: `https://drive.google.com/file/d/${driveId}/view?usp=drivesdk`,
    linkDownload: `https://drive.google.com/uc?export=download&id=${driveId}`
  };
}

export const CatalogsR2: React.FC = () => {
  const queryClient = useQueryClient();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const modalFileInputRef = useRef<HTMLInputElement>(null);
  const editDriveInputRef = useRef<HTMLInputElement>(null);
  const newDriveInputRef = useRef<HTMLInputElement>(null);

  // Estados principais
  const [selectedChaveForUpload, setSelectedChaveForUpload] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [notification, setNotification] = useState<{
    msg: string;
    type: 'success' | 'error' | 'loading';
  } | null>(null);

  // Busca e Filtros
  const [searchTerm, setSearchTerm] = useState('');
  const [channelFilter, setChannelFilter] = useState<'Todos' | 'Cliente' | 'Revenda'>('Todos');

  // Modais
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Dados dos modais
  const [catalogToEdit, setCatalogToEdit] = useState<CatalogPDF | null>(null);
  const [catalogToDelete, setCatalogToDelete] = useState<CatalogPDF | null>(null);

  // Formulário de Criação
  const [newTitle, setNewTitle] = useState('');
  const [newCanal, setNewCanal] = useState<'Cliente' | 'Revenda'>('Cliente');
  const [newChave, setNewChave] = useState('');
  const [isChaveCustom, setIsChaveCustom] = useState(false);
  const [newFile, setNewFile] = useState<File | null>(null);
  const [showAdvancedNew, setShowAdvancedNew] = useState(false);
  const [newDriveId, setNewDriveId] = useState('');
  const [newUrlPublica, setNewUrlPublica] = useState('');
  const [newLinkVisualizacao, setNewLinkVisualizacao] = useState('');
  const [newLinkDownload, setNewLinkDownload] = useState('');

  // Formulário de Edição
  const [editTitle, setEditTitle] = useState('');
  const [editCanal, setEditCanal] = useState<'Cliente' | 'Revenda'>('Cliente');
  const [editFilename, setEditFilename] = useState('');
  const [editDriveId, setEditDriveId] = useState('');
  const [editLinkVisualizacao, setEditLinkVisualizacao] = useState('');
  const [editLinkDownload, setEditLinkDownload] = useState('');
  const [editUrlPublica, setEditUrlPublica] = useState('');

  // Consulta da lista de catálogos
  const { data: catalogos = [], isLoading, isFetching, refetch } = useQuery({
    queryKey: ['catalogos_r2'],
    queryFn: () => api.getCatalogs()
  });

  // Mutação: Upload/Substituição de Arquivo
  const uploadMutation = useMutation({
    mutationFn: ({ chave, file }: { chave: string; file: File }) =>
      api.uploadCatalog(chave, file),
    onMutate: () => {
      setNotification({
        msg: 'Enviando arquivo PDF diretamente para o Cloudflare R2...',
        type: 'loading'
      });
    },
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['catalogos_r2'] });
      setNotification({
        msg: `Arquivo do catálogo "${variables.chave}" atualizado com sucesso (${(data.tamanho_bytes / 1024 / 1024).toFixed(2)} MB)!`,
        type: 'success'
      });
      setTimeout(() => setNotification(null), 5000);
    },
    onError: (err: any) => {
      setNotification({
        msg: `Falha no upload do arquivo: ${err.message}`,
        type: 'error'
      });
    }
  });

  // Mutação: Criar Catálogo
  const createMutation = useMutation({
    mutationFn: async () => {
      const chaveFinal = newChave.trim() || slugify(newTitle, newCanal);
      if (!newTitle.trim()) {
        throw new Error('O título do catálogo é obrigatório.');
      }
      if (!chaveFinal) {
        throw new Error('A chave de identificação é obrigatória.');
      }

      const driveIdFinal =
        extractGoogleDriveIdStrict(newUrlPublica) ||
        extractGoogleDriveIdStrict(newLinkDownload) ||
        extractGoogleDriveIdStrict(newLinkVisualizacao) ||
        (newDriveId.trim() && !newDriveId.includes('/') ? newDriveId.trim() : '');

      // 1. Cria o catálogo
      const res = await api.createCatalog({
        chave: chaveFinal,
        titulo: newTitle.trim(),
        canal: newCanal,
        nome_arquivo: newFile ? newFile.name : undefined,
        google_drive_id: driveIdFinal || undefined,
        url_publica: newUrlPublica.trim() || undefined,
        link_visualizacao: newLinkVisualizacao.trim() || undefined,
        link_download: newLinkDownload.trim() || undefined
      });

      // 2. Se anexou arquivo, faz upload na hora
      if (newFile) {
        setNotification({
          msg: 'Catálogo registrado! Enviando arquivo PDF para o R2...',
          type: 'loading'
        });
        await api.uploadCatalog(chaveFinal, newFile);
      }

      return res;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalogos_r2'] });
      setIsAddModalOpen(false);
      resetAddForm();
      setNotification({
        msg: 'Novo catálogo cadastrado com sucesso!',
        type: 'success'
      });
      setTimeout(() => setNotification(null), 5000);
    },
    onError: (err: any) => {
      setNotification({
        msg: `Erro ao criar catálogo: ${err.message}`,
        type: 'error'
      });
    }
  });

  // Mutação: Editar Catálogo
  const editMutation = useMutation({
    mutationFn: async () => {
      if (!catalogToEdit) return;
      const driveIdFinal =
        extractGoogleDriveIdStrict(editUrlPublica) ||
        extractGoogleDriveIdStrict(editLinkVisualizacao) ||
        extractGoogleDriveIdStrict(editLinkDownload) ||
        (editDriveId.trim() && !editDriveId.includes('/') ? editDriveId.trim() : '');

      return await api.updateCatalog(catalogToEdit.chave, {
        titulo: editTitle.trim(),
        canal: editCanal,
        nome_arquivo: editFilename.trim() || undefined,
        google_drive_id: driveIdFinal || undefined,
        link_visualizacao: editLinkVisualizacao.trim() || undefined,
        link_download: editLinkDownload.trim() || undefined,
        url_publica: editUrlPublica.trim() || undefined
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalogos_r2'] });
      setIsEditModalOpen(false);
      setCatalogToEdit(null);
      setNotification({
        msg: 'Catálogo atualizado com sucesso!',
        type: 'success'
      });
      setTimeout(() => setNotification(null), 5000);
    },
    onError: (err: any) => {
      setNotification({
        msg: `Erro ao salvar edições: ${err.message}`,
        type: 'error'
      });
    }
  });

  // Mutação: Excluir Catálogo
  const deleteMutation = useMutation({
    mutationFn: (chave: string) => api.deleteCatalog(chave),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['catalogos_r2'] });
      setIsDeleteModalOpen(false);
      setCatalogToDelete(null);
      setNotification({
        msg: 'Catálogo excluído com sucesso!',
        type: 'success'
      });
      setTimeout(() => setNotification(null), 5000);
    },
    onError: (err: any) => {
      setNotification({
        msg: `Erro ao excluir catálogo: ${err.message}`,
        type: 'error'
      });
    }
  });

  // Reset do formulário de criação
  const resetAddForm = () => {
    setNewTitle('');
    setNewCanal('Cliente');
    setNewChave('');
    setIsChaveCustom(false);
    setNewFile(null);
    setShowAdvancedNew(false);
    setNewDriveId('');
    setNewUrlPublica('');
    setNewLinkVisualizacao('');
    setNewLinkDownload('');
  };

  // Atualiza os 3 links do Google Drive automaticamente pelo ID (Novo Catálogo)
  const handleNewDriveIdChange = (rawValue: string) => {
    const { displayValue, driveId } = normalizeDriveIdInput(rawValue);
    setNewDriveId(displayValue);
    if (driveId) {
      const urls = buildDriveUrls(driveId);
      setNewUrlPublica(urls.urlPublica);
      setNewLinkVisualizacao(urls.linkVisualizacao);
      setNewLinkDownload(urls.linkDownload);
    }
  };

  // Atualiza os 3 links do Google Drive automaticamente pelo ID (Editar Catálogo)
  const handleEditDriveIdChange = (rawValue: string) => {
    const { displayValue, driveId } = normalizeDriveIdInput(rawValue);
    setEditDriveId(displayValue);
    if (driveId) {
      const urls = buildDriveUrls(driveId);
      setEditUrlPublica(urls.urlPublica);
      setEditLinkVisualizacao(urls.linkVisualizacao);
      setEditLinkDownload(urls.linkDownload);
    }
  };

  // Abrir modal de edição
  const handleOpenEdit = (cat: CatalogPDF) => {
    setCatalogToEdit(cat);
    setEditTitle(cat.titulo);
    setEditCanal(cat.canal);
    setEditFilename(cat.nome_arquivo || '');
    const detectedDriveId =
      extractGoogleDriveIdStrict(cat.url_publica) ||
      extractGoogleDriveIdStrict(cat.link_visualizacao) ||
      extractGoogleDriveIdStrict(cat.link_download) ||
      cat.google_drive_id ||
      '';
    setEditDriveId(detectedDriveId);
    setEditLinkVisualizacao(cat.link_visualizacao || '');
    setEditLinkDownload(cat.link_download || '');
    setEditUrlPublica(cat.url_publica || '');
    setIsEditModalOpen(true);
  };

  // Abrir modal de exclusão
  const handleOpenDelete = (cat: CatalogPDF) => {
    setCatalogToDelete(cat);
    setIsDeleteModalOpen(true);
  };

  // Trigger para seleção de arquivo de troca
  const handleTriggerUpload = (chave: string) => {
    setSelectedChaveForUpload(chave);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && selectedChaveForUpload) {
      uploadMutation.mutate({ chave: selectedChaveForUpload, file });
    }
  };

  const handleModalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setNewFile(file);
    }
  };

  const handleCopyUrl = (url: string, chave: string) => {
    navigator.clipboard.writeText(url);
    setCopiedKey(chave);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const formatBytes = (bytes?: number) => {
    if (!bytes || bytes === 0) return 'Sem arquivo';
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  // Filtragem e busca
  const filteredCatalogs = useMemo(() => {
    return catalogos.filter(cat => {
      const matchCanal = channelFilter === 'Todos' || cat.canal === channelFilter;
      const term = searchTerm.toLowerCase().trim();
      const matchSearch =
        !term ||
        cat.titulo.toLowerCase().includes(term) ||
        cat.chave.toLowerCase().includes(term) ||
        (cat.nome_arquivo && cat.nome_arquivo.toLowerCase().includes(term));
      return matchCanal && matchSearch;
    });
  }, [catalogos, channelFilter, searchTerm]);

  // Contadores
  const totalCliente = catalogos.filter(c => c.canal === 'Cliente').length;
  const totalRevenda = catalogos.filter(c => c.canal === 'Revenda').length;
  const totalBytes = catalogos.reduce((acc, curr) => acc + (curr.tamanho_bytes || 0), 0);

  return (
    <div className="space-y-6">
      {/* Hidden File Input para Troca Direta de PDF */}
      <input
        type="file"
        ref={fileInputRef}
        onChange={handleFileChange}
        accept="application/pdf"
        className="hidden"
      />

      {/* Banner Principal com Visão Geral e Ação de Adicionar */}
      <div className="p-6 lg:p-8 rounded-3xl bg-gradient-to-r from-vinho-darker/90 via-slate-900 to-slate-900 border border-vinho-light/30 shadow-2xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-96 bg-dourado/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-dourado-light text-xs font-bold uppercase tracking-wider">
              <HardDrive className="w-4 h-4" />
              Armazenamento R2 & Distribuição Global
            </div>
            <h2 className="text-2xl lg:text-3xl font-extrabold text-white tracking-tight">
              Gerenciador de Catálogos em PDF
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 max-w-2xl leading-relaxed">
              Adicione novos catálogos, envie ou substitua arquivos PDF hospedados no Cloudflare R2 e gerencie o material disponibilizado para clientes e revendedores no WhatsApp.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                resetAddForm();
                setIsAddModalOpen(true);
              }}
              className="px-5 py-3 rounded-2xl bg-gradient-to-r from-dourado to-dourado-light hover:from-dourado-light hover:to-dourado text-slate-950 font-bold text-sm shadow-lg shadow-dourado/20 hover:shadow-dourado/40 transition-all flex items-center gap-2 group cursor-pointer"
            >
              <Plus className="w-5 h-5 text-slate-950 group-hover:scale-110 transition-transform" />
              <span>Adicionar Catálogo</span>
            </button>

            <button
              onClick={() => refetch()}
              disabled={isFetching}
              className="p-3 rounded-2xl bg-slate-950/70 hover:bg-slate-800 text-slate-300 border border-slate-800 hover:border-slate-700 transition-colors"
              title="Recarregar dados"
            >
              <RefreshCw className={`w-5 h-5 ${isFetching ? 'animate-spin text-dourado-light' : ''}`} />
            </button>
          </div>
        </div>

        {/* Estatísticas Rápidas */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 pt-6 border-t border-slate-800/80">
          <div className="bg-slate-950/50 rounded-2xl p-3 border border-slate-800/60">
            <div className="text-xs text-slate-400 font-medium">Total de Catálogos</div>
            <div className="text-xl font-extrabold text-white mt-0.5">{catalogos.length}</div>
          </div>
          <div className="bg-slate-950/50 rounded-2xl p-3 border border-slate-800/60">
            <div className="text-xs text-blue-400 font-medium">Canal Cliente</div>
            <div className="text-xl font-extrabold text-blue-300 mt-0.5">{totalCliente}</div>
          </div>
          <div className="bg-slate-950/50 rounded-2xl p-3 border border-slate-800/60">
            <div className="text-xs text-purple-400 font-medium">Canal Revenda</div>
            <div className="text-xl font-extrabold text-purple-300 mt-0.5">{totalRevenda}</div>
          </div>
          <div className="bg-slate-950/50 rounded-2xl p-3 border border-slate-800/60">
            <div className="text-xs text-dourado-light font-medium">Armazenamento Total</div>
            <div className="text-xl font-extrabold text-dourado-light mt-0.5">{formatBytes(totalBytes)}</div>
          </div>
        </div>
      </div>

      {/* Alerta de Notificação / Feedback de Ações */}
      {notification && (
        <div
          className={`p-4 rounded-2xl border text-sm font-semibold flex items-center justify-between gap-3 shadow-lg transition-all animate-fadeIn ${
            notification.type === 'loading'
              ? 'bg-blue-500/10 border-blue-500/30 text-blue-300'
              : notification.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <div className="flex items-center gap-3">
            {notification.type === 'loading' ? (
              <RefreshCw className="w-5 h-5 animate-spin text-blue-400" />
            ) : notification.type === 'success' ? (
              <Check className="w-5 h-5 text-emerald-400" />
            ) : (
              <AlertCircle className="w-5 h-5 text-rose-400" />
            )}
            <span>{notification.msg}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            className="p-1 hover:bg-white/10 rounded-lg text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Barra de Filtros e Busca */}
      <div className="glass-panel p-4 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Campo de Busca */}
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome, chave ou arquivo..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-9 py-2 rounded-xl bg-slate-950/80 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-dourado transition-colors"
          />
          {searchTerm && (
            <button
              onClick={() => setSearchTerm('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Filtro por Canal */}
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-950/80 border border-slate-800 w-full sm:w-auto">
          {(['Todos', 'Cliente', 'Revenda'] as const).map(canal => (
            <button
              key={canal}
              onClick={() => setChannelFilter(canal)}
              className={`flex-1 sm:flex-initial px-4 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                channelFilter === canal
                  ? 'bg-vinho text-white shadow-md'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              {canal}
            </button>
          ))}
        </div>
      </div>

      {/* Grid de Catálogos */}
      {isLoading ? (
        <div className="glass-panel rounded-3xl p-16 text-center border border-slate-800 space-y-3">
          <RefreshCw className="w-8 h-8 animate-spin text-dourado mx-auto" />
          <p className="text-slate-400 text-sm">Carregando catálogos do banco de dados...</p>
        </div>
      ) : filteredCatalogs.length === 0 ? (
        <div className="glass-panel rounded-3xl p-16 text-center border border-slate-800 space-y-4">
          <FileText className="w-12 h-12 text-slate-600 mx-auto" />
          <h4 className="text-lg font-bold text-white">Nenhum catálogo encontrado</h4>
          <p className="text-slate-400 text-xs max-w-sm mx-auto">
            {searchTerm || channelFilter !== 'Todos'
              ? 'Tente ajustar os filtros ou o termo de busca para encontrar o catálogo desejado.'
              : 'Não há catálogos cadastrados no momento. Clique no botão acima para adicionar um novo catálogo.'}
          </p>
          {(searchTerm || channelFilter !== 'Todos') && (
            <button
              onClick={() => {
                setSearchTerm('');
                setChannelFilter('Todos');
              }}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors"
            >
              Limpar Filtros
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredCatalogs.map(cat => {
            const hasFile = Boolean(cat.tamanho_bytes && cat.tamanho_bytes > 0);
            const isCurrentlyUploading =
              uploadMutation.isPending && selectedChaveForUpload === cat.chave;

            return (
              <div
                key={cat.chave}
                className="glass-panel rounded-2xl p-5 border border-slate-700/80 hover:border-vinho-light/60 transition-all flex flex-col justify-between space-y-4 shadow-lg group relative overflow-hidden"
              >
                {/* Linha decorativa de topo baseada no canal */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1 ${
                    cat.canal === 'Cliente'
                      ? 'bg-gradient-to-r from-blue-500 to-cyan-400'
                      : 'bg-gradient-to-r from-purple-500 to-pink-500'
                  }`}
                />

                {/* Topo do Card */}
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-vinho/30 to-vinho-dark/40 border border-vinho-light/30 flex items-center justify-center text-dourado-light shadow-md">
                      <FileText className="w-5 h-5" />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          cat.canal === 'Cliente'
                            ? 'bg-blue-500/10 text-blue-300 border-blue-500/30'
                            : 'bg-purple-500/10 text-purple-300 border-purple-500/30'
                        }`}
                      >
                        {cat.canal}
                      </span>

                      {/* Botão de Editar */}
                      <button
                        onClick={() => handleOpenEdit(cat)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-dourado transition-colors border border-slate-800"
                        title="Editar metadados"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>

                      {/* Botão de Excluir */}
                      <button
                        onClick={() => handleOpenDelete(cat)}
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/50 text-slate-400 hover:text-rose-400 transition-colors border border-slate-800 hover:border-rose-900"
                        title="Excluir catálogo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-base font-bold text-white group-hover:text-dourado-light transition-colors line-clamp-1">
                    {cat.titulo}
                  </h3>
                  <div className="text-xs font-mono text-slate-400 mt-1 flex items-center gap-1.5">
                    <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Chave:</span>
                    <span className="text-slate-300 font-semibold truncate bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
                      {cat.chave}
                    </span>
                  </div>

                  {/* Detalhes do Arquivo */}
                  <div className="mt-3.5 p-3 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-400">
                      <span>Arquivo:</span>
                      <span className="font-mono text-[11px] text-slate-200 font-semibold truncate max-w-[170px]" title={cat.nome_arquivo}>
                        {cat.nome_arquivo || 'Sem nome definido'}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-slate-400">
                      <span>Tamanho:</span>
                      <span
                        className={`font-mono font-bold text-[11px] ${
                          hasFile
                            ? 'text-emerald-400'
                            : cat.google_drive_id || cat.url_publica?.includes('drive.google.com')
                            ? 'text-sky-400'
                            : 'text-amber-400'
                        }`}
                      >
                        {hasFile
                          ? formatBytes(cat.tamanho_bytes)
                          : cat.google_drive_id || cat.url_publica?.includes('drive.google.com')
                          ? 'Google Drive'
                          : formatBytes(cat.tamanho_bytes)}
                      </span>
                    </div>

                    {(() => {
                      const driveIdCard =
                        extractGoogleDriveIdStrict(cat.url_publica) ||
                        extractGoogleDriveIdStrict(cat.link_visualizacao) ||
                        extractGoogleDriveIdStrict(cat.link_download) ||
                        cat.google_drive_id;
                      return driveIdCard ? (
                        <div className="flex items-center justify-between text-slate-400">
                          <span>ID Drive:</span>
                          <span
                            className="font-mono text-[10px] text-dourado-light truncate max-w-[170px]"
                            title={driveIdCard}
                          >
                            {driveIdCard}
                          </span>
                        </div>
                      ) : null;
                    })()}

                    {cat.atualizado_em && (
                      <div className="flex items-center justify-between text-slate-500 text-[10px]">
                        <span>Atualizado:</span>
                        <span className="font-mono">{cat.atualizado_em}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Ações do Card */}
                <div className="space-y-2 pt-2 border-t border-slate-800/90">
                  {/* Botão de Substituir / Fazer Upload no R2 */}
                  <button
                    onClick={() => handleTriggerUpload(cat.chave)}
                    disabled={isCurrentlyUploading}
                    className="w-full py-2.5 px-3 rounded-xl bg-slate-800/90 hover:bg-vinho text-slate-200 hover:text-white border border-slate-700 hover:border-vinho-light/60 text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm disabled:opacity-50"
                  >
                    {isCurrentlyUploading ? (
                      <RefreshCw className="w-4 h-4 animate-spin text-dourado" />
                    ) : (
                      <CloudUpload className="w-4 h-4 text-dourado group-hover:scale-110 transition-transform" />
                    )}
                    <span>
                      {isCurrentlyUploading ? 'Enviando PDF...' : 'Trocar Arquivo PDF (R2)'}
                    </span>
                  </button>

                  {/* Ações Secundárias (Visualizar / Baixar e Copiar URL) */}
                  <div className="flex items-center gap-2">
                    <a
                      href={cat.link_visualizacao || cat.url_publica}
                      target="_blank"
                      rel="noreferrer"
                      className="flex-1 py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-300 hover:text-white flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5 text-slate-400" />
                      <span>Visualizar / Baixar</span>
                    </a>

                    <button
                      onClick={() => handleCopyUrl(cat.url_publica || cat.link_download || '', cat.chave)}
                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 hover:text-dourado transition-colors"
                      title="Copiar URL pública do catálogo"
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
            );
          })}
        </div>
      )}

      {/* =========================================================================
          MODAL: ADICIONAR NOVO CATÁLOGO
         ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel w-full max-w-lg rounded-3xl border border-slate-700/80 p-6 sm:p-7 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            {/* Fechar */}
            <button
              onClick={() => setIsAddModalOpen(false)}
              className="absolute right-5 top-5 p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-vinho/30 border border-vinho-light/40 flex items-center justify-center text-dourado-light">
                <FileUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Novo Catálogo em PDF</h3>
                <p className="text-xs text-slate-400">Cadastre um catálogo para atendimento e WhatsApp</p>
              </div>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                createMutation.mutate();
              }}
              className="space-y-4"
            >
              {/* Título do Catálogo */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Título do Catálogo *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Catálogo Especial de Páscoa"
                  value={newTitle}
                  onChange={e => {
                    const val = e.target.value;
                    setNewTitle(val);
                    if (!isChaveCustom) {
                      setNewChave(slugify(val, newCanal));
                    }
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-dourado transition-colors"
                />
              </div>

              {/* Canal de Atendimento */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Canal de Destino *
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setNewCanal('Cliente');
                      if (!isChaveCustom) {
                        setNewChave(slugify(newTitle, 'Cliente'));
                      }
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      newCanal === 'Cliente'
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300 shadow-sm'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Canal Cliente (Varejo)
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setNewCanal('Revenda');
                      if (!isChaveCustom) {
                        setNewChave(slugify(newTitle, 'Revenda'));
                      }
                    }}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      newCanal === 'Revenda'
                        ? 'bg-purple-600/20 border-purple-500 text-purple-300 shadow-sm'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Canal Revenda (Atacado)
                  </button>
                </div>
              </div>

              {/* Chave Identificadora */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Chave do Catálogo (Slug) *
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setIsChaveCustom(false);
                      setNewChave(slugify(newTitle, newCanal));
                    }}
                    className="text-[10px] text-dourado hover:underline"
                  >
                    Gerar Automaticamente
                  </button>
                </div>
                <input
                  type="text"
                  required
                  placeholder="ex: pascoa_cliente"
                  value={newChave}
                  onChange={e => {
                    setIsChaveCustom(true);
                    setNewChave(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, '_'));
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-xs text-white focus:outline-none focus:border-dourado transition-colors"
                />
                <p className="text-[10px] text-slate-500 mt-1">
                  Identificador único que o bot usa nas buscas (ex: doces_cliente, bolos_revenda).
                </p>
              </div>

              {/* Upload do Arquivo PDF */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Arquivo PDF (Cloudflare R2)
                </label>
                <input
                  type="file"
                  ref={modalFileInputRef}
                  onChange={handleModalFileChange}
                  accept="application/pdf"
                  className="hidden"
                />
                <div
                  onClick={() => modalFileInputRef.current?.click()}
                  className={`p-4 rounded-2xl border-2 border-dashed cursor-pointer text-center transition-all ${
                    newFile
                      ? 'border-emerald-500/50 bg-emerald-500/5'
                      : 'border-slate-700 hover:border-dourado/50 bg-slate-950/60'
                  }`}
                >
                  {newFile ? (
                    <div className="flex items-center justify-center gap-3">
                      <FileText className="w-6 h-6 text-emerald-400" />
                      <div className="text-left">
                        <div className="text-xs font-bold text-white truncate max-w-[280px]">
                          {newFile.name}
                        </div>
                        <div className="text-[10px] text-emerald-400 font-mono">
                          {(newFile.size / 1024 / 1024).toFixed(2)} MB selecionado
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setNewFile(null);
                        }}
                        className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-rose-400 ml-auto"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <CloudUpload className="w-6 h-6 text-slate-400 mx-auto" />
                      <div className="text-xs font-medium text-slate-300">
                        Clique para anexar arquivo PDF
                      </div>
                      <div className="text-[10px] text-slate-500">
                        O arquivo será enviado para o R2 automaticamente.
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Opções Avançadas de Links (Opcional) */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdvancedNew(!showAdvancedNew)}
                  className="text-xs font-semibold text-slate-400 hover:text-slate-200 flex items-center gap-1.5 transition-colors"
                >
                  {showAdvancedNew ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  <span>Links do Google Drive / Externos (Opcional)</span>
                </button>

                {showAdvancedNew && (
                  <div className="mt-3 p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 space-y-3">
                    <div className="p-3 rounded-xl bg-slate-900/90 border border-dourado/30 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <label className="text-[11px] font-bold text-dourado-light flex items-center gap-1.5">
                          <Link2 className="w-3.5 h-3.5" />
                          <span>ID do Arquivo (Google Drive)</span>
                        </label>
                        {newDriveId.trim() &&
                          !newDriveId.includes('/') &&
                          extractGoogleDriveIdStrict(newUrlPublica) === newDriveId.trim() &&
                          extractGoogleDriveIdStrict(newLinkVisualizacao) === newDriveId.trim() &&
                          extractGoogleDriveIdStrict(newLinkDownload) === newDriveId.trim() && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                              <Check className="w-3 h-3" />
                              3 links preenchidos
                            </span>
                          )}
                      </div>
                      <div className="relative">
                        <input
                          ref={newDriveInputRef}
                          type="text"
                          placeholder="Cole o ID (ex: 1ubv5NMDDE9JsXrWFk52dcGYyzv_NoGFp) ou link do Drive"
                          value={newDriveId}
                          onChange={e => handleNewDriveIdChange(e.target.value)}
                          className="w-full pl-3 pr-8 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-dourado font-mono"
                        />
                        {newDriveId && (
                          <button
                            type="button"
                            onClick={() => {
                              setNewDriveId('');
                              newDriveInputRef.current?.focus();
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                            title="Limpar ID"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <p className="text-[10px] text-slate-400">
                        Ao colar o ID ou o link do Google Drive, os 3 campos abaixo são preenchidos automaticamente.
                      </p>
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">
                        URL Pública Canônica (Opcional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://drive.google.com/uc?export=download&id=..."
                        value={newUrlPublica}
                        onChange={e => setNewUrlPublica(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-dourado font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">
                        Link de Visualização no Navegador (Opcional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://drive.google.com/file/d/.../view"
                        value={newLinkVisualizacao}
                        onChange={e => setNewLinkVisualizacao(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-dourado font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-slate-400 mb-1">
                        Link de Download Direto (Opcional)
                      </label>
                      <input
                        type="url"
                        placeholder="https://drive.google.com/uc?export=download&id=..."
                        value={newLinkDownload}
                        onChange={e => setNewLinkDownload(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white focus:outline-none focus:border-dourado font-mono"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Botões do Rodapé */}
              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAddModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-5 py-2.5 rounded-xl bg-vinho hover:bg-vinho-light text-white text-xs font-bold transition-all shadow-lg shadow-vinho/30 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {createMutation.isPending ? (
                    <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <Plus className="w-4 h-4 text-white" />
                  )}
                  <span>{createMutation.isPending ? 'Salvando...' : 'Salvar Catálogo'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: EDITAR METADADOS DO CATÁLOGO
         ========================================================================= */}
      {isEditModalOpen && catalogToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel w-full max-w-lg rounded-3xl border border-slate-700/80 p-6 sm:p-7 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsEditModalOpen(false)}
              className="absolute right-5 top-5 p-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-vinho/30 border border-vinho-light/40 flex items-center justify-center text-dourado-light">
                <Pencil className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Editar Catálogo</h3>
                <p className="text-xs text-slate-400 font-mono">Chave: {catalogToEdit.chave}</p>
              </div>
            </div>

            <form
              onSubmit={e => {
                e.preventDefault();
                editMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Título do Catálogo *
                </label>
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white focus:outline-none focus:border-dourado"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Canal
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setEditCanal('Cliente')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      editCanal === 'Cliente'
                        ? 'bg-blue-600/20 border-blue-500 text-blue-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Cliente
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditCanal('Revenda')}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                      editCanal === 'Revenda'
                        ? 'bg-purple-600/20 border-purple-500 text-purple-300'
                        : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    Revenda
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Nome do Arquivo
                </label>
                <input
                  type="text"
                  value={editFilename}
                  onChange={e => setEditFilename(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-xs text-white focus:outline-none focus:border-dourado"
                />
              </div>

              {/* Atalho de Troca Rápida por ID do Google Drive */}
              <div className="p-3.5 rounded-2xl bg-slate-950/90 border border-dourado/30 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-dourado-light flex items-center gap-1.5">
                    <Link2 className="w-3.5 h-3.5" />
                    <span>ID do Arquivo (Google Drive)</span>
                  </label>
                  {editDriveId.trim() &&
                    !editDriveId.includes('/') &&
                    extractGoogleDriveIdStrict(editUrlPublica) === editDriveId.trim() &&
                    extractGoogleDriveIdStrict(editLinkVisualizacao) === editDriveId.trim() &&
                    extractGoogleDriveIdStrict(editLinkDownload) === editDriveId.trim() && (
                      <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                        <Check className="w-3 h-3" />
                        3 links sincronizados
                      </span>
                    )}
                </div>
                <div className="relative">
                  <input
                    ref={editDriveInputRef}
                    type="text"
                    placeholder="Cole o novo ID (ex: 1ubv5NMDDE9JsXrWFk52dcGYyzv_NoGFp) ou link do Drive..."
                    value={editDriveId}
                    onChange={e => handleEditDriveIdChange(e.target.value)}
                    className="w-full pl-3.5 pr-9 py-2.5 rounded-xl bg-slate-900 border border-slate-700 font-mono text-xs text-white placeholder-slate-500 focus:outline-none focus:border-dourado"
                  />
                  {editDriveId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditDriveId('');
                        editDriveInputRef.current?.focus();
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                      title="Limpar ID para colar outro"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Cole apenas o ID do Google Drive (ou o link completo) para atualizar os 3 links abaixo automaticamente.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  URL Pública Canônica
                </label>
                <input
                  type="text"
                  value={editUrlPublica}
                  onChange={e => setEditUrlPublica(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-xs text-white focus:outline-none focus:border-dourado"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Link de Visualização (Navegador)
                </label>
                <input
                  type="text"
                  value={editLinkVisualizacao}
                  onChange={e => setEditLinkVisualizacao(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-xs text-white focus:outline-none focus:border-dourado"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Link de Download Direto
                </label>
                <input
                  type="text"
                  value={editLinkDownload}
                  onChange={e => setEditLinkDownload(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-xs text-white focus:outline-none focus:border-dourado"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={editMutation.isPending}
                  className="px-5 py-2 rounded-xl bg-vinho hover:bg-vinho-light text-white text-xs font-bold transition-all shadow-lg shadow-vinho/30 flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {editMutation.isPending && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editMutation.isPending ? 'Salvando...' : 'Salvar Alterações'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: CONFIRMAÇÃO DE EXCLUSÃO
         ========================================================================= */}
      {isDeleteModalOpen && catalogToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fadeIn">
          <div className="glass-panel w-full max-w-md rounded-3xl border border-rose-900/50 p-6 sm:p-7 shadow-2xl relative">
            <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center text-rose-400 mb-4 mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>

            <div className="text-center space-y-2 mb-6">
              <h3 className="text-lg font-bold text-white">Excluir Catálogo?</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                Você está prestes a excluir o catálogo{' '}
                <strong className="text-white">"{catalogToDelete.titulo}"</strong> (chave:{' '}
                <span className="font-mono text-rose-300">{catalogToDelete.chave}</span>).
              </p>
              <p className="text-[11px] text-slate-400">
                Esta ação removerá o catálogo do sistema e o arquivo PDF do Cloudflare R2. Não será possível desfazê-la.
              </p>
            </div>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => deleteMutation.mutate(catalogToDelete.chave)}
                disabled={deleteMutation.isPending}
                className="flex-1 py-2.5 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all shadow-lg shadow-rose-600/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {deleteMutation.isPending ? (
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                ) : (
                  <Trash2 className="w-4 h-4 text-white" />
                )}
                <span>{deleteMutation.isPending ? 'Excluindo...' : 'Sim, Excluir'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
