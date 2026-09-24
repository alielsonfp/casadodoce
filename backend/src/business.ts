// Utilitários e Regras de Negócio da Casa do Doce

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

export function obterDataSaoPaulo(): Date {
  const agora = new Date();
  const utc = agora.getTime() + (agora.getTimezoneOffset() * 60000);
  // GMT-3 (São Paulo)
  return new Date(utc - (3 * 3600000));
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
    // Domingo fechado
    aberto = false;
    mensagem = 'Aos Domingos nossa loja está fechada. Retornamos Segunda-feira às 07:00.';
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
  mensagem?: string;
}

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
  const anoHoje = agora.getFullYear();
  const mesHoje = String(agora.getMonth() + 1).padStart(2, '0');
  const diaHoje = String(agora.getDate()).padStart(2, '0');
  const hojeIso = `${anoHoje}-${mesHoje}-${diaHoje}`;

  if (!data_encomenda) {
    return {
      valido: false,
      codigo: 'ATENDIMENTO_HUMANO_NECESSARIO',
      atendimento_humano: true,
      mensagem: 'Não foi possível identificar a data do pedido. É necessário verificar com um atendente.'
    };
  }

  const dataStr = String(data_encomenda).slice(0, 10);
  const partesData = dataStr.split('-');
  if (partesData.length !== 3 || partesData.some((p) => isNaN(Number(p)))) {
    return {
      valido: false,
      codigo: 'ATENDIMENTO_HUMANO_NECESSARIO',
      atendimento_humano: true,
      mensagem: 'Data do pedido em formato inválido (esperado AAAA-MM-DD). É necessário verificar com um atendente.'
    };
  }
  const [anoP, mesP, diaP] = partesData.map(Number);
  const diaSemana = new Date(anoP, mesP - 1, diaP).getDay();

  // dia em que a loja não funciona: domingo (HORARIO_LOJA.domingo = null) ou feriado
  const ehDomingo = diaSemana === 0;
  const ehFeriado = FERIADOS_LOJA.includes(dataStr);
  if (ehDomingo || ehFeriado) {
    return {
      valido: false,
      codigo: 'DATA_LOJA_FECHADA',
      mensagem: 'A loja não funciona nessa data (domingo ou feriado). Por favor, escolha outra data para retirada/entrega.'
    };
  }

  const tipoEntrega = (retirada_ou_entrega || '').toLowerCase();
  const ehEntrega = tipoEntrega === 'entrega';
  const periodo = (periodo_entrega || '').toLowerCase();

  if (ehEntrega) {
    const horarioValido = /^([01]\d|2[0-3]):[0-5]\d$/.test(horario_entrega || '');
    if ((periodo !== 'manha' && periodo !== 'tarde') || !horarioValido) {
      return {
        valido: false,
        codigo: 'HORARIO_ENTREGA_NECESSARIO',
        mensagem: 'Para entrega, é necessário informar o período (manhã ou tarde) e o horário de entrega (HH:mm).'
      };
    }
  }

  // limite de horário só vale para pedido de ENTREGA feito para HOJE
  const ehHoje = dataStr === hojeIso;
  if (ehHoje && ehEntrega) {
    const tempoMinutosAgora = agora.getHours() * 60 + agora.getMinutes();
    const limiteMinutos = periodo === 'manha' ? 8 * 60 : 11 * 60;
    if (tempoMinutosAgora >= limiteMinutos) {
      return {
        valido: false,
        codigo: 'PEDIDO_MESMO_DIA_FORA_LIMITE',
        atendimento_humano: true,
        mensagem: 'O horário limite para esse pedido já passou. É necessário verificar a possibilidade com um atendente.'
      };
    }
  }

  return { valido: true };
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
