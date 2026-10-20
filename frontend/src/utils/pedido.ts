import { Order } from '../types';

// Quando o pedido é para: "20/10 · tarde · 14:00". Na entrega por motoboy o
// horário é a preferência do cliente para a rota, não garantia: vem marcado
// como aproximado. Na retirada é o horário combinado na loja.
export function quandoDoPedido(p: Pick<Order, 'data_encomenda' | 'periodo_entrega' | 'horario_entrega' | 'retirada_ou_entrega'>) {
  const [ano, mes, dia] = (p.data_encomenda || '').split('-');
  const data = ano && mes && dia ? `${dia}/${mes}` : (p.data_encomenda || '');
  const periodo = (p.periodo_entrega || '').toLowerCase();
  const horario = (p.horario_entrega || '').trim();
  const aproximado = (p.retirada_ou_entrega || '').toLowerCase() === 'entrega' && !!horario;
  const texto = [data, periodo, horario && (aproximado ? `~${horario}` : horario)].filter(Boolean).join(' · ');
  return { texto, aproximado };
}
