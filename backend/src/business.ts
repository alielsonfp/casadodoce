// Utilitários e Regras de Negócio da Casa do Doce
import type { Pedido } from './types.js';

export function normalizeText(text: string): string {
  if (!text) return '';
  return text
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function formatarMoeda(valor: number): string {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function parsePreco(str: string | number): number {
  if (typeof str === 'number') return str;
  if (!str) return 0.0;
  const limpo = str.toString()
    .replace(/[R$\s]/g, '')
    .replace(',', '.');
  const num = parseFloat(limpo);
  return isNaN(num) ? 0.0 : num;
}

export function parseQuantidade(val: any, padrao: number = 1): number {
  if (val === null || val === undefined || val === '') return padrao;
  if (typeof val === 'number') return isNaN(val) ? padrao : val;
  const limpo = String(val).replace(',', '.').trim();
  const num = parseFloat(limpo);
  return isNaN(num) ? padrao : num;
}

// Lê a quantidade de um item do carrinho preservando decimais (produtos
// vendidos por kg, tipo 0.5 kg). parseInt("0.5") retornava 0 antes - por
// isso essa função existe separada, usando parseFloat e aceitando vírgula
// também. Diferencia "não informado" (usa 1 como padrão) de "informado
// mas inválido" (zero, negativo, texto que não é número) - esse segundo
// caso não vira 1 escondido, ele fica marcado como inválido pra quem
// chamar decidir bloquear.
export function parseQuantidadeItem(valorBruto: any): { valor: number; valida: boolean; informada: boolean } {
  if (valorBruto === undefined || valorBruto === null || valorBruto === '') {
    return { valor: 1, valida: true, informada: false };
  }
  const normalizado = String(valorBruto).trim().replace(',', '.');
  const num = parseFloat(normalizado);
  if (isNaN(num) || num <= 0) {
    return { valor: 0, valida: false, informada: true };
  }
  return { valor: num, valida: true, informada: true };
}

// --- regras de horário e fechamento: constantes compartilhadas ---
export const HORARIO_LOJA = {
  segunda_a_sexta: { abertura: '07:00', fechamento: '18:00' },
  sabado: { abertura: '08:00', fechamento: '12:00' },
  domingo: null
};

export const FERIADOS_LOJA = [
  '2026-01-01',
  '2026-04-03',
  '2026-04-21',
  '2026-05-01',
  '2026-06-04',
  '2026-09-07',
  '2026-10-12',
  '2026-11-02',
  '2026-11-15',
  '2026-12-25'
];

// Retorna um Date cujos getters locais (getHours, getDate...) refletem o
// horário de parede de America/Sao_Paulo, qualquer que seja o fuso da máquina.
export function obterDataSaoPaulo(): Date {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Sao_Paulo',
    hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit'
  }).formatToParts(new Date());
  const v = (tipo: string) => Number(partes.find(p => p.type === tipo)?.value || 0);
  return new Date(v('year'), v('month') - 1, v('day'), v('hour'), v('minute'), v('second'));
}

export interface StatusAtendimento {
  aberto_agora: boolean;
  horario_atual: string;
  dia_semana: string;
  mensagem: string;
  proxima_abertura: string;
}

export function calcularStatusAtendimento(configHorarios?: any, feriadosLista?: string[]): StatusAtendimento {
  const agora = obterDataSaoPaulo();
  const diaSemana = agora.getDay(); // 0 = Dom, 1 = Seg, ..., 6 = Sab
  const hora = agora.getHours();
  const minuto = agora.getMinutes();
  const tempoMinutos = hora * 60 + minuto;

  const nomesDias = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];
  const diaNome = nomesDias[diaSemana];

  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  const dataIso = `${ano}-${mes}-${dia}`;

  // Verificar feriado
  const feriados = feriadosLista || FERIADOS_LOJA;

  const ehFeriado = feriados.includes(dataIso);

  let aberto = false;
  let mensagem = '';
  let proximaAbertura = '';

  if (ehFeriado) {
    aberto = false;
    mensagem = 'Hoje é feriado! Nosso atendimento humano está em recesso, mas você pode consultar nossos produtos e adiantar seu pedido normalmente por aqui!';
    proximaAbertura = 'Próximo dia útil às 07:00';
  } else if (diaSemana >= 1 && diaSemana <= 5) {
    // Segunda a Sexta: 07:00 (420) às 18:00 (1080)
    if (tempoMinutos >= 7 * 60 && tempoMinutos < 18 * 60) {
      aberto = true;
      mensagem = 'Estamos abertos agora! Atendimento ativo de Segunda a Sexta das 07:00 às 18:00.';
      proximaAbertura = 'Hoje até as 18:00';
    } else if (tempoMinutos < 7 * 60) {
      aberto = false;
      mensagem = 'Ainda não abrimos hoje. Nosso atendimento inicia às 07:00.';
      proximaAbertura = `Hoje às 07:00`;
    } else {
      aberto = false;
      mensagem = 'Já encerramos o expediente de hoje. Retornamos amanhã às 07:00.';
      proximaAbertura = diaSemana === 5 ? 'Amanhã (Sábado) às 08:00' : 'Amanhã às 07:00';
    }
  } else if (diaSemana === 6) {
    // Sábado: 08:00 (480) às 12:00 (720)
    if (tempoMinutos >= 8 * 60 && tempoMinutos < 12 * 60) {
      aberto = true;
      mensagem = 'Estamos abertos hoje! Atendimento de Sábado das 08:00 às 12:00.';
      proximaAbertura = 'Hoje até as 12:00';
    } else if (tempoMinutos < 8 * 60) {
      aberto = false;
      mensagem = 'Ainda não abrimos. Atendimento de Sábado inicia às 08:00.';
      proximaAbertura = 'Hoje às 08:00';
    } else {
      aberto = false;
      mensagem = 'Já encerramos o atendimento deste Sábado. Retornamos Segunda-feira às 07:00.';
      proximaAbertura = 'Segunda-feira às 07:00';
    }
  } else {
    // Domingo: a loja abre (pronta entrega), mas o setor de encomendas não atende
    aberto = false;
    mensagem = 'Aos domingos nosso setor de encomendas não tem atendimento. Retornamos segunda-feira às 07:00.';
    proximaAbertura = 'Segunda-feira às 07:00';
  }

  const horaFormatada = `${String(hora).padStart(2, '0')}:${String(minuto).padStart(2, '0')}`;

  return {
    aberto_agora: aberto,
    horario_atual: horaFormatada,
    dia_semana: diaNome,
    mensagem,
    proxima_abertura: proximaAbertura
  };
}

// --- regra de horário/fechamento: valida a data e o horário do pedido ---
// Executar SEMPRE antes de gravar um pedido. Ela é a autoridade: o agente
// não deve calcular nada disso sozinho, só repassar o que ela retornar.
export interface ValidacaoHorarioResultado {
  valido: boolean;
  codigo?: string;
  atendimento_humano?: boolean;
  erro?: string;
  mensagem?: string;
}

const MENSAGEM_EXPEDIENTE = 'Entregas: segunda a sábado das 09:00 às 18:00. Retiradas na loja: segunda a sábado das 08:30 às 20:30 e domingo das 09:00 às 20:30. Feriados não têm encomendas.';
// Domingo (Graciele, 02/12): não tem produção, mas o cliente retira no domingo o que encomendou
// até sábado às 11:00. Num domingo o setor de encomendas não atende: para o mesmo dia, só a
// pronta entrega da loja.
export const MENSAGEM_DOMINGO = 'Aos domingos nosso setor de encomendas não tem atendimento. Mas a loja tem vários itens a pronta entrega: você pode passar lá para escolher, das 09:00 às 20:30. Se quiser, já deixo sua encomenda feita para outro dia.';
export const MENSAGEM_DOMINGO_FORA_PRAZO = 'Para retirar no domingo, a encomenda precisa ser feita até sábado às 11:00, porque domingo não tem produção. Vou passar para nossa equipe ver se consegue encaixar seu pedido.';
export const MENSAGEM_ENTREGA_DOMINGO = 'Entrega no domingo depende de disponibilidade. Vou passar para nossa equipe verificar.';

function invalido(codigo: string, erro: string, atendimento_humano = false, mensagem?: string): ValidacaoHorarioResultado {
  return { valido: false, codigo, atendimento_humano, erro, mensagem: mensagem || erro };
}

function paraIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Janelas de entrega e de retirada, separadas do atendimento humano
// (calcularStatusAtendimento, o chat fecha às 18:00):
// - entrega: seg-sáb 09:00-18:00 (18:00 incluso);
// - retirada (ou tipo ainda não informado): seg-sáb 08:30-20:30, domingo 09:00-20:30 (20:30 exclusivo).
// Entrega no domingo vai para a equipe (ENTREGA_DOMINGO). Prazo do domingo e feriados ficam com quem chama.
// Recebe data AAAA-MM-DD e horário HH:mm já validados.
export function validarJanelaHorario(data_encomenda: string, horario_entrega: string, retirada_ou_entrega?: string | null): ValidacaoHorarioResultado {
  const min = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
  const [ano, mes, dia] = data_encomenda.slice(0, 10).split('-').map(Number);
  const diaSemana = new Date(ano, mes - 1, dia).getDay();
  const minutosSolicitado = min(horario_entrega);
  if (/entrega/i.test(retirada_ou_entrega || '')) {
    if (diaSemana === 0) return invalido('ENTREGA_DOMINGO', 'Entrega no domingo depende de disponibilidade: a equipe verifica.', true, MENSAGEM_ENTREGA_DOMINGO);
    if (minutosSolicitado < min('09:00') || minutosSolicitado > min('18:00')) {
      return invalido('HORARIO_FORA_DO_EXPEDIENTE', 'O horário de entrega está fora da janela de entregas.', false, MENSAGEM_EXPEDIENTE);
    }
    return { valido: true };
  }
  // loja de Cocal do Sul (Graciele, 18/11): seg-sáb 08:30-20:30, sem fechar ao meio-dia; domingo 09:00-20:30
  const abertura = min(diaSemana === 0 ? '09:00' : '08:30');
  if (minutosSolicitado < abertura || minutosSolicitado >= min('20:30')) {
    return invalido('HORARIO_FORA_DO_EXPEDIENTE', 'O horário de retirada está fora da janela de retiradas.', false, MENSAGEM_EXPEDIENTE);
  }
  return { valido: true };
}

// Período de um horário HH:mm: antes das 12:00 é manhã. '' se o horário não é válido.
export function periodoDoHorario(horario?: string | null): string {
  const m = /^([01]\d|2[0-3]):[0-5]\d$/.exec((horario || '').trim());
  if (!m) return '';
  return Number(m[1]) < 12 ? 'manhã' : 'tarde';
}

export function ehEntrega(retirada_ou_entrega?: string | null): boolean {
  return (retirada_ou_entrega || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase() === 'entrega';
}

// Entrega não tem horário exato (pedido da loja, 13/11): só manhã (09:00-12:00) ou
// tarde (12:00-18:00). Para validar janela, domingo e prazo, o período vale por um
// horário de referência dentro dele.
export function horarioDoPeriodo(periodo?: string | null): string {
  const p = (periodo || '').normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
  return p === 'manha' ? '10:00' : p === 'tarde' ? '15:00' : '';
}

// Entrega por motoboy: só o período, nunca horário
export function avisoHorarioEntrega(retirada_ou_entrega?: string | null, horario_entrega?: string | null, periodo_entrega?: string | null) {
  if (!ehEntrega(retirada_ou_entrega)) return {};
  const periodo = (periodo_entrega || '').trim() || periodoDoHorario(horario_entrega);
  if (!periodo && !(horario_entrega || '').trim()) return {};
  return {
    horario_aproximado: true,
    aviso_horario: `Entrega não tem horário exato: diga ao cliente só o período${periodo ? ` (${periodo})` : ' (manhã ou tarde)'}. Nunca confirme nem pergunte horário de entrega.`
  };
}

// Executar SEMPRE antes de gravar um pedido. Ela é a autoridade: o agente
// não deve calcular nada disso sozinho, só repassar o que ela retornar.
// Ordem:data -> feriado -> período -> horário HH:mm -> limite do mesmo dia
// (11h) -> janela de pedido/entrega/retirada -> horário no passado ->
// limite do dia seguinte (18h).
export function validarDataHorarioPedido({
  data_encomenda,
  retirada_ou_entrega,
  periodo_entrega,
  horario_entrega
}: {
  data_encomenda?: string | null;
  retirada_ou_entrega?: string | null;
  periodo_entrega?: string | null;
  horario_entrega?: string | null;
}): ValidacaoHorarioResultado {
  const agora = obterDataSaoPaulo();
  const hojeIso = paraIso(agora);

  if (!data_encomenda) {
    return invalido('ATENDIMENTO_HUMANO_NECESSARIO', 'Não foi possível identificar a data do pedido. É necessário verificar com um atendente.', true);
  }

  const dataStr = String(data_encomenda).slice(0, 10);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataStr);
  const dataPedido = m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  if (!m || !dataPedido || paraIso(dataPedido) !== dataStr) {
    return invalido('DATA_INVALIDA', 'Data do pedido inválida ou inexistente (esperado AAAA-MM-DD).');
  }
  // Feriados permanecem fechados.
  if (FERIADOS_LOJA.includes(dataStr)) {
    return invalido('DATA_LOJA_FECHADA', 'A loja não funciona nessa data (feriado). Por favor, escolha outra data para retirada/entrega.');
  }
  // Domingo (Graciele, 02/12): sem produção nem setor de encomendas. Retirada no domingo só do
  // que foi encomendado até sábado às 11:00; depois disso a equipe vê se encaixa. Entrega no
  // domingo depende de disponibilidade (equipe). Pedido para o próprio domingo, feito no domingo:
  // só a pronta entrega da loja, sem passar para a equipe.
  if (dataPedido.getDay() === 0) {
    if (dataStr === hojeIso) {
      return invalido('DOMINGO_SEM_ENCOMENDA', 'Domingo o setor de encomendas não atende: para hoje, só a pronta entrega da loja.', false, MENSAGEM_DOMINGO);
    }
    if (ehEntrega(retirada_ou_entrega)) {
      return invalido('ENTREGA_DOMINGO', 'Entrega no domingo depende de disponibilidade: a equipe verifica.', true, MENSAGEM_ENTREGA_DOMINGO);
    }
    const sabadoIso = paraIso(new Date(dataPedido.getFullYear(), dataPedido.getMonth(), dataPedido.getDate() - 1));
    const minutosAgoraDomingo = agora.getHours() * 60 + agora.getMinutes();
    if (dataStr > hojeIso && (hojeIso > sabadoIso || (hojeIso === sabadoIso && minutosAgoraDomingo >= 11 * 60))) {
      return invalido('PEDIDO_DOMINGO_FORA_PRAZO', 'Pedido para domingo só até sábado às 11:00. A equipe vê se consegue encaixar.', true, MENSAGEM_DOMINGO_FORA_PRAZO);
    }
  }

  // período: só manhã/tarde (aceita "Manhã"/"Tarde"); qualquer outro valor é rejeitado, nunca convertido.
  // Sem período, vale o do horário ("às 14h" = tarde).
  const periodoBruto = (periodo_entrega || '').trim() || periodoDoHorario(horario_entrega);
  const periodo = periodoBruto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (periodoBruto && periodo !== 'manha' && periodo !== 'tarde') {
    return invalido('PERIODO_ENTREGA_INVALIDO', 'O período deve ser somente manhã ou tarde.');
  }
  // Entrega: só o período conta; o horário (se o cliente disse) só serve para deduzir o período
  let horario = horario_entrega || '';
  if (ehEntrega(retirada_ou_entrega)) {
    if (!periodo) {
      return invalido('PERIODO_ENTREGA_NECESSARIO', 'Entrega não tem horário exato. Pergunte ao cliente se prefere a entrega de manhã (09:00 às 12:00) ou à tarde (12:00 às 18:00) e envie periodo_entrega "manhã" ou "tarde". Não pergunte horário.');
    }
    horario = horarioDoPeriodo(periodo);
  }
  const horarioValido = /^([01]\d|2[0-3]):[0-5]\d$/.test(horario);
  if (!periodo || !horarioValido) {
    return invalido('HORARIO_ENTREGA_NECESSARIO', 'Informe o horário no formato HH:mm (o período manhã/tarde é deduzido do horário).');
  }

  const [hh, mm] = horario.split(':').map(Number);
  const minutosSolicitado = hh * 60 + mm;
  const minutosAgora = agora.getHours() * 60 + agora.getMinutes();
  const ehHoje = dataStr === hojeIso;
  const ehAmanha = dataStr === paraIso(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + 1));

  // Pedido para o mesmo dia (entrega ou retirada): depois das 11:00
  // não é mais possível solicitar o mesmo dia, independentemente do período.
  if (ehHoje && minutosAgora >= 11 * 60) {
    return invalido('PEDIDO_MESMO_DIA_FORA_LIMITE', 'Pedidos para o mesmo dia podem ser feitos até 11:00. Depois desse horário, escolha outra data ou fale com a equipe.', true);
  }

  // O horário solicitado precisa estar dentro da janela de retirada/entrega da data escolhida.
  const janela = validarJanelaHorario(dataStr, horario, retirada_ou_entrega);
  if (!janela.valido) return janela;

  if (dataStr < hojeIso || (ehHoje && minutosSolicitado <= minutosAgora)) {
    return invalido('HORARIO_PASSADO', 'A data/horário solicitado já passou. Informe uma data e horário futuros.');
  }

  // amanhã (entrega ou retirada): só até as 18:00 de hoje
  if (ehAmanha && minutosAgora >= 18 * 60) {
    return invalido('PEDIDO_DIA_SEGUINTE_FORA_PRAZO', 'O prazo para pedidos do dia seguinte (até as 18:00) já passou. É necessário verificar a possibilidade com um atendente.', true);
  }

  return { valido: true };
}


// --- classificação de preço (coluna produtos.preco_tipo) ---
// fixo: valor fechado por unidade/embalagem
// estimado: vendido por kg (ajusta na pesagem) ou montagem (Monte Seu Presente)
// sob_consulta: sem preço definido, a equipe comercial orça
export type PrecoTipo = 'fixo' | 'estimado' | 'sob_consulta';

export const AVISO_PRECO_KG = 'Valor por kg. O peso final é ajustado na pesagem do dia da retirada/entrega, então o valor final pode variar.';
export const AVISO_PRECO_MONTAGEM = 'Valor estimado: o total depende dos produtos e da embalagem escolhidos e será confirmado pela equipe comercial.';
export const AVISO_PRECO_SOB_CONSULTA = 'O preço depende dos detalhes e será confirmado pela equipe comercial.';

export function classificarPreco(p: { preco_tipo?: string | null; sob_consulta?: number; unidade?: string | null }): PrecoTipo {
  const tipo = (p.preco_tipo || '').toLowerCase();
  if (tipo === 'fixo' || tipo === 'estimado' || tipo === 'sob_consulta') return tipo;
  // produto/item sem preco_tipo gravado: deduz pelos campos antigos
  if (p.sob_consulta === 1) return 'sob_consulta';
  if ((p.unidade || '').toLowerCase() === 'kg') return 'estimado';
  return 'fixo';
}

// Campos de preço que o agente recebe, para produto ou item de carrinho
export function camposPreco(p: { preco_tipo?: string | null; sob_consulta?: number; unidade?: string | null }) {
  const tipo = classificarPreco(p);
  const porKg = (p.unidade || '').toLowerCase() === 'kg';
  return {
    preco_tipo: tipo,
    preco_estimado: tipo === 'estimado',
    preco_sob_consulta: tipo === 'sob_consulta',
    aviso_preco: tipo === 'sob_consulta'
      ? AVISO_PRECO_SOB_CONSULTA
      : tipo === 'estimado'
        ? (porKg ? AVISO_PRECO_KG : AVISO_PRECO_MONTAGEM)
        : null
  };
}

// Produto como o chatbot deve ver: sem preço definido vira preco null
export function apresentarProduto<T extends Record<string, any>>(p: T) {
  const campos = camposPreco(p);
  const semPreco = campos.preco_sob_consulta || p.sob_consulta === 1 || !(Number(p.preco_numerico) > 0);
  return {
    ...p,
    preco: semPreco ? null : p.preco,
    preco_numerico: semPreco ? null : p.preco_numerico,
    ...campos,
    necessita_atendimento_humano: p.personalizado === 1 || semPreco
  };
}

// Resumo do total de um carrinho/pedido: se é estimado e se há item sem preço
export function resumoPrecoItens(itens: any[]) {
  const tipos = itens.map(i => classificarPreco(i));
  const possuiItemSemPreco = itens.some((i, idx) => tipos[idx] === 'sob_consulta' || !(Number(i.preco_numerico) > 0));
  const totalEstimado = possuiItemSemPreco || tipos.some(t => t === 'estimado');
  return {
    total_estimado: totalEstimado,
    possui_item_sem_preco: possuiItemSemPreco,
    aviso_total: possuiItemSemPreco
      ? 'Total parcial: há item sem preço definido, que será orçado pela equipe comercial. Itens por kg podem ter o valor ajustado na pesagem.'
      : totalEstimado
        ? 'Total estimado: itens vendidos por kg (ou montados) podem ter o valor final ajustado na pesagem do dia da retirada/entrega.'
        : null
  };
}

// Algoritmo de Páscoa e Datas Comemorativas Sazonais
function calcularDomingoPascoa(ano: number): Date {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31) - 1;
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes, dia);
}

export interface RecomendacaoSazonal {
  evento: string;
  data: string;
  dias_restantes: number;
  mensagem: string;
  catalogo_sugerido: string;
}

export function obterRecomendacaoSazonal(): RecomendacaoSazonal | null {
  const hoje = obterDataSaoPaulo();
  const ano = hoje.getFullYear();

  // Datas sazonais principais
  const pascoa = calcularDomingoPascoa(ano);
  
  // 2º Domingo de Maio (Dia das Mães)
  let diaDasMaes = new Date(ano, 4, 1);
  while (diaDasMaes.getDay() !== 0) diaDasMaes.setDate(diaDasMaes.getDate() + 1);
  diaDasMaes.setDate(diaDasMaes.getDate() + 7);

  // Dia dos Namorados (12 de Junho)
  const diaNamorados = new Date(ano, 5, 12);

  // 2º Domingo de Agosto (Dia dos Pais)
  let diaDosPais = new Date(ano, 7, 1);
  while (diaDosPais.getDay() !== 0) diaDosPais.setDate(diaDosPais.getDate() + 1);
  diaDosPais.setDate(diaDosPais.getDate() + 7);

  // Natal (25 de Dezembro)
  const natal = new Date(ano, 11, 25);

  const eventos = [
    { nome: 'Páscoa', data: pascoa, catalogo: 'linha_presente_cliente', diasAntes: 40 },
    { nome: 'Dia das Mães', data: diaDasMaes, catalogo: 'cestas_cliente', diasAntes: 30 },
    { nome: 'Dia dos Namorados', data: diaNamorados, catalogo: 'linha_presente_cliente', diasAntes: 25 },
    { nome: 'Dia dos Pais', data: diaDosPais, catalogo: 'cestas_cliente', diasAntes: 25 },
    { nome: 'Natal', data: natal, catalogo: 'linha_presente_cliente', diasAntes: 60 }
  ];

  for (const ev of eventos) {
    const diffTime = ev.data.getTime() - hoje.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays >= 0 && diffDays <= ev.diasAntes) {
      return {
        evento: ev.nome,
        data: ev.data.toLocaleDateString('pt-BR'),
        dias_restantes: diffDays,
        mensagem: `Faltam apenas ${diffDays} dias para o ${ev.nome}! Confira nossas opções especiais da Linha Presente e Cestas.`,
        catalogo_sugerido: ev.catalogo
      };
    }
  }

  return null;
}

export function gerarIdPedido(): string {
  const agora = obterDataSaoPaulo();
  const ano = agora.getFullYear();
  const mes = String(agora.getMonth() + 1).padStart(2, '0');
  const dia = String(agora.getDate()).padStart(2, '0');
  const random4 = Math.floor(1000 + Math.random() * 9000);
  return `PED-${ano}${mes}${dia}-${random4}`;
}

// Confirmação do pedido enviada pelo próprio sistema. A conversa vai em seguida
// para a etapa de pedido fechado (Finalizado, IA desligada), o que corta a resposta do agente.
export const mensagemPedidoFechado = (
  pedido: Pedido,
  itens: any[],
  { estimado, revisao, foraDoHorario }: { estimado: boolean; revisao: boolean; foraDoHorario: boolean }
) => {
  const qtd = (n: any) => String(n).replace('.', ',');
  const linhas = itens.map((i: any) => {
    const kg = (i.unidade || '').toLowerCase() === 'kg';
    const valor = classificarPreco(i) === 'sob_consulta' || !(Number(i.preco_numerico) > 0)
      ? 'preço a definir'
      : formatarMoeda(Number(i.subtotal) || 0);
    return `• ${kg ? `${qtd(i.quantidade)} kg de` : `${qtd(i.quantidade)}x`} ${i.nome}${i.tamanho ? ` (${i.tamanho})` : ''} - ${valor}`;
  });
  const [ano, mes, dia] = String(pedido.data_encomenda || '').slice(0, 10).split('-');
  const data = dia ? `${dia}/${mes}/${ano}` : '';
  const quando = pedido.horario_entrega || pedido.periodo_entrega || '';
  const entrega = pedido.retirada_ou_entrega === 'Entrega';
  const periodoEntrega = pedido.periodo_entrega || periodoDoHorario(pedido.horario_entrega);
  const recebimento = entrega
    ? `🛵 *Entrega:* ${data}${periodoEntrega ? `, no período da ${periodoEntrega}` : ''}`
    : `🏪 *Retirada:* ${data}${pedido.horario_entrega ? ` às ${pedido.horario_entrega}` : quando ? ` (${quando})` : ''}${pedido.loja ? ` em ${pedido.loja}` : ''}`;
  return [
    `✅ *Pedido ${pedido.id_pedido} registrado!*`,
    '',
    ...linhas,
    '',
    // na entrega o total é só dos produtos: a taxa depende da região e quem informa é a equipe (27/11)
    `💰 *Total${estimado ? ' estimado' : ''}${entrega ? ' dos produtos' : ''}:* ${formatarMoeda(pedido.total_final)}`,
    recebimento,
    ...(entrega && pedido.endereco ? [`📍 ${pedido.endereco}`] : []),
    ...(entrega ? ['', '🚚 A taxa de entrega depende da região e não está incluída no total. Nossa equipe informa o valor junto com o pagamento.'] : []),
    ...(estimado ? ['', 'Itens vendidos por kg têm o valor final ajustado na pesagem.'] : []),
    ...(revisao ? ['', 'Nossa equipe vai revisar os detalhes (personalização e/ou preço a definir) e confirmar o valor antes da produção.'] : []),
    '',
    foraDoHorario
      ? 'Nossa equipe confirma o pedido e o pagamento no próximo dia útil. Obrigado! 🧡'
      : 'Agora nossa equipe continua o atendimento com você para o pagamento. Obrigado! 🧡'
  ].join('\n');
};

// Mensagem que a API manda quando o fechamento pede cadastro: todos os dados de
// uma vez, sem IA. A Recepção assume a conversa e completa o que faltar.
// Endereço completo escrito pelo cliente (Graciele, 02/12): a busca pelo CEP preenchia a rua
// do CEP mesmo quando o cliente mandava o CEP de outra rua (caso da Amanda).
export const MENSAGEM_PEDIR_CADASTRO = [
  'Para finalizar seu pedido, preciso fazer seu cadastro (é só na primeira compra). Me envie, por favor:',
  '• Nome completo',
  '• CPF (ou CNPJ, se for empresa)',
  '• Data de nascimento',
  '• E-mail',
  '',
  'Endereço completo:',
  '• Rua e número',
  '• Bairro',
  '• Cidade',
  '• CEP',
  '• Se for prédio: nome do edifício, bloco e apartamento',
  '',
  'Seu carrinho fica guardado: assim que o cadastro estiver pronto, o pedido é fechado.'
].join('\n');

// Emergência é só reclamação de pedido já feito (faltou produto, não chegou, veio com
// problema). O agente às vezes escolhe a ferramenta de Emergência no lugar da Comercial
// (19/11: catálogo que não foi enviado; 25/11: cliente perguntando de uma foto do status)
// e o cliente recebe o número de emergência. Pelo motivo que o agente escreve, o que não
// for reclamação de pedido vai para o Comercial (também atendimento humano).
const RECLAMACAO_DE_PEDIDO = new RegExp([
  /\bfalt(?:ou|ando|aram|a)\b/,
  /\bnao (?:chegou|veio|recebi|recebeu|recebemos|entregaram|foi entregu)/,
  /\b(?:atras(?:ou|ado|ada)|demor(?:ou|ando))\b/,
  /\b(?:estragad|derretid|derreteu|derreteram|amassad|quebrad|mofad|azed|vencid|danificad|esmagad|violad)/,
  /\b(?:veio|vieram|chegou|chegaram|entregue|entregaram|mandaram) (?:errad|diferente|incomplet|faltando|sem|com defeito|com problema|estragad|amassad|quebrad|derretid)/,
  /\b(?:pedido|encomenda|entrega|produto|bolo|torta|doces?|salgados?|cesta|kit) (?:errad|incomplet|com problema|com defeito)/,
  /\bproblema (?:com|no|na) (?:o )?(?:pedido|encomenda|entrega|produto)/,
  /\b(?:reembolso|devolucao|devolver|estorno)\b/,
  /\b(?:intoxica|passou mal|cabelo|corpo estranho)/
].map(r => r.source).join('|'));
export function destinoDoEncaminhamento(destino: string, motivo: string): { destino: string; trocado: boolean } {
  if (destino !== 'emergencia') return { destino, trocado: false };
  const texto = normalizeText(motivo || '');
  if (RECLAMACAO_DE_PEDIDO.test(texto)) return { destino, trocado: false };
  return { destino: 'comercial', trocado: true };
}
