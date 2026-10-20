import React from 'react';
import { Order } from '../types';
import { Printer, X } from 'lucide-react';
import { quandoDoPedido } from '../utils/pedido';

interface ThermalReceiptModalProps {
  order: Order | null;
  onClose: () => void;
}

export const ThermalReceiptModal: React.FC<ThermalReceiptModalProps> = ({ order, onClose }) => {
  if (!order) return null;
  const quando = quandoDoPedido(order);

  const handlePrint = () => {
    window.print();
  };

  const dataHoraFormatada = new Date(order.data_hora).toLocaleString('pt-BR', {
    dateStyle: 'short',
    timeStyle: 'short'
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111827] border border-slate-700/80 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-[#161f30]">
          <div className="flex items-center gap-2 text-dourado">
            <Printer className="w-5 h-5" />
            <h3 className="font-semibold text-white">Comanda de Impressão Térmica (80mm)</h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body - Visualização da Comanda em Papel */}
        <div className="p-6 overflow-y-auto flex-1 flex justify-center bg-slate-950/60">
          <div
            id="thermal-receipt"
            className="bg-white text-black p-4 rounded shadow font-mono text-xs w-[80mm] max-w-[80mm] border border-gray-300 leading-tight select-all"
          >
            {/* Cabeçalho da Loja */}
            <div className="text-center pb-2 border-b border-dashed border-gray-400 mb-2">
              <div className="font-bold text-base tracking-wider uppercase">CASA DO DOCE</div>
              <div className="text-[10px] text-gray-700">Doces, Tortas e Bolos Artesanais</div>
              <div className="text-[10px] text-gray-700">Tel: (11) 98888-7777</div>
            </div>

            {/* Identificação do Pedido */}
            <div className="mb-2 pb-2 border-b border-dashed border-gray-400">
              <div className="font-bold text-sm">PEDIDO: {order.id_pedido}</div>
              <div>DATA: {dataHoraFormatada}</div>
              <div>CANAL: {order.criado_por || 'Chatbot WhatsApp'}</div>
              <div className="font-bold text-xs uppercase mt-1">
                TIPO: {order.retirada_ou_entrega === 'Entrega' ? '🛵 ENTREGA' : '🏪 RETIRADA EM LOJA'}
              </div>
              {order.loja && <div>LOJA: {order.loja}</div>}
              {quando.texto && <div>PARA: {quando.texto}</div>}
              {quando.aproximado && <div className="text-[10px]">HORÁRIO APROXIMADO (ROTA DO MOTOBOY)</div>}
            </div>

            {/* Dados do Cliente */}
            <div className="mb-2 pb-2 border-b border-dashed border-gray-400">
              <div className="font-semibold">CLIENTE: {order.cliente}</div>
              <div>FONE: {order.telefone}</div>
              {order.retirada_ou_entrega === 'Entrega' && (
                <div className="mt-0.5">
                  <span className="font-semibold">END: </span>
                  {order.endereco || 'A combinar'}
                </div>
              )}
            </div>

            {/* Itens do Pedido */}
            <div className="mb-2 pb-2 border-b border-dashed border-gray-400">
              <div className="font-bold uppercase text-[11px] mb-1">ITENS DO PEDIDO</div>
              <pre className="whitespace-pre-wrap font-mono text-[11px] leading-tight text-black">
                {order.itens_lista}
              </pre>
            </div>

            {/* Total */}
            <div className="mb-2 pb-2 border-b border-dashed border-gray-400 text-right">
              <div className="text-sm font-bold">
                TOTAL: R$ {order.total_final.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
              </div>
              <div className="text-[10px] text-gray-600">Status: {order.status}</div>
            </div>

            {/* Observações */}
            {order.observacoes && (
              <div className="mb-2 pb-2 border-b border-dashed border-gray-400 text-[10px]">
                <span className="font-bold">OBS: </span>
                {order.observacoes}
              </div>
            )}

            {/* Rodapé do Cupom */}
            <div className="text-center text-[9px] text-gray-600 pt-1">
              <div>*** DOCUMENTO NÃO FISCAL ***</div>
              <div>Obrigado pela preferência!</div>
              <div className="mt-1">--------------------------------</div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-800 bg-[#161f30] flex items-center justify-between">
          <span className="text-xs text-slate-400">
            Pressione Imprimir ou Ctrl+P para enviar à impressora térmica.
          </span>
          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
            >
              Fechar
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-2 px-5 py-2 text-sm font-semibold text-slate-900 bg-gradient-to-r from-dourado to-dourado-light hover:brightness-110 rounded-lg shadow-lg shadow-dourado/20 transition-all active:scale-95"
            >
              <Printer className="w-4 h-4" />
              Imprimir Comanda (80mm)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
