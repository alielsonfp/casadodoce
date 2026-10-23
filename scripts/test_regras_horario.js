// Testes da regra de horário (hoje/amanhã, entrega/retirada, período capitalizado)
// Uso: npx tsx scripts/test_regras_horario.js
import assert from 'node:assert';
import { avisoHorarioEntrega, periodoDoHorario, validarDataHorarioPedido } from '../backend/src/business.ts';

const RealDate = Date;
// fixa "agora" (UTC == São Paulo+3h; obterDataSaoPaulo subtrai 3h do UTC). 2026-09-23 (quarta) 
function comAgora(isoSaoPaulo, fn) {
  const [d, h] = isoSaoPaulo.split(' ');
  const [hh, mm] = h.split(':').map(Number);
  const fixo = new RealDate(`${d}T00:00:00Z`).getTime() + (hh + 3) * 3600000 + mm * 60000;
  globalThis.Date = class extends RealDate {
    constructor(...a) { a.length ? super(...a) : super(fixo); }
    static now() { return fixo; }
  };
  try { fn(); } finally { globalThis.Date = RealDate; }
}
const v = (o) => { const r = validarDataHorarioPedido(o); if (process.env.DBG) console.log(new Date().toISOString(), JSON.stringify(o), JSON.stringify(r)); return r; };
const HOJE = '2026-09-23', AMANHA = '2026-09-24', DEPOIS = '2026-09-25';

comAgora(`${HOJE} 07:00`, () => {
  assert.equal(v({ data_encomenda: HOJE, retirada_ou_entrega: 'Retirada', periodo_entrega: 'Manhã', horario_entrega: '07:30' }).valido, true);
  assert.equal(v({ data_encomenda: HOJE, retirada_ou_entrega: 'Retirada' }).codigo, 'HORARIO_ENTREGA_NECESSARIO');
  assert.equal(v({ data_encomenda: HOJE, retirada_ou_entrega: 'Entrega', periodo_entrega: 'Manhã', horario_entrega: '10:00' }).valido, true);
});
comAgora(`${HOJE} 09:00`, () => {
  assert.equal(v({ data_encomenda: HOJE, retirada_ou_entrega: 'Retirada', periodo_entrega: 'manha', horario_entrega: '10:00' }).valido, true);
  assert.equal(v({ data_encomenda: HOJE, retirada_ou_entrega: 'Entrega', periodo_entrega: 'tarde', horario_entrega: '15:00' }).valido, true);
});
comAgora(`${HOJE} 11:00`, () => {
  for (const tipo of ['Retirada', 'Entrega']) {
    const r = v({ data_encomenda: HOJE, retirada_ou_entrega: tipo, periodo_entrega: 'tarde', horario_entrega: '15:00' });
    assert.equal(r.codigo, 'PEDIDO_MESMO_DIA_FORA_LIMITE'); assert.equal(r.atendimento_humano, true);
    assert.match(r.mensagem, /até 11:00/);
  }
});
comAgora(`${HOJE} 17:59`, () => {
  assert.equal(v({ data_encomenda: AMANHA, retirada_ou_entrega: 'Retirada', periodo_entrega: 'manha', horario_entrega: '10:00' }).valido, true);
});
comAgora(`${HOJE} 18:00`, () => {
  for (const tipo of ['Retirada', 'Entrega']) {
    const r = v({ data_encomenda: AMANHA, retirada_ou_entrega: tipo, periodo_entrega: 'Manhã', horario_entrega: '10:00' });
    assert.equal(r.codigo, 'PEDIDO_DIA_SEGUINTE_FORA_PRAZO'); assert.equal(r.atendimento_humano, true);
  }
  // além de amanhã: sem limite de corte, mas período e horário continuam obrigatórios
  assert.equal(v({ data_encomenda: DEPOIS, retirada_ou_entrega: 'Retirada', periodo_entrega: 'tarde', horario_entrega: '15:00' }).valido, true);
});
// retirada/entrega sem período ou horário (ou horário inválido), em qualquer data
comAgora(`${HOJE} 07:00`, () => {
  for (const data of [HOJE, AMANHA, DEPOIS]) {
    for (const tipo of ['Retirada', 'Entrega']) {
      assert.equal(v({ data_encomenda: data, retirada_ou_entrega: tipo }).codigo, 'HORARIO_ENTREGA_NECESSARIO');
      assert.equal(v({ data_encomenda: data, retirada_ou_entrega: tipo, periodo_entrega: 'tarde' }).codigo, 'HORARIO_ENTREGA_NECESSARIO');
      // só o horário: o período sai dele (15:00 = tarde)
      assert.equal(v({ data_encomenda: data, retirada_ou_entrega: tipo, horario_entrega: '15:00' }).valido, true);
      assert.equal(v({ data_encomenda: data, retirada_ou_entrega: tipo, periodo_entrega: 'tarde', horario_entrega: '25:99' }).codigo, 'HORARIO_ENTREGA_NECESSARIO');
    }
  }
});
// expediente, sábado, período inválido, passado e data inexistente (agora = quarta 10:00)
comAgora(`${HOJE} 10:00`, () => {
  const TERCA = '2026-09-29', SABADO = '2026-09-26', DOMINGO = '2026-09-27';
  const base = (data, periodo, horario) => v({ data_encomenda: data, retirada_ou_entrega: 'Retirada', periodo_entrega: periodo, horario_entrega: horario });
  assert.equal(base(TERCA, 'manha', '10:00').valido, true);
  assert.equal(base(TERCA, 'tarde', '17:59').valido, true);
  assert.equal(base(TERCA, 'tarde', '18:00').valido, true);
  assert.equal(base(TERCA, 'tarde', '20:00').valido, true);
  assert.equal(base(TERCA, 'tarde', '20:30').codigo, 'HORARIO_FORA_DO_EXPEDIENTE');
  assert.equal(base(TERCA, 'manha', '06:59').codigo, 'HORARIO_FORA_DO_EXPEDIENTE');
  assert.equal(base(SABADO, 'manha', '11:59').valido, true);
  assert.equal(base(SABADO, 'manha', '12:00').valido, true);
  assert.equal(base(SABADO, 'tarde', '14:00').valido, true);
  assert.equal(base(SABADO, 'tarde', '20:29').valido, true);
  assert.equal(base(SABADO, 'tarde', '20:30').codigo, 'HORARIO_FORA_DO_EXPEDIENTE');
  assert.equal(base(SABADO, 'manha', '07:59').codigo, 'HORARIO_FORA_DO_EXPEDIENTE');
  assert.equal(base(DOMINGO, 'manha', '10:00').valido, true);
  assert.equal(base(DOMINGO, 'tarde', '20:29').valido, true);
  assert.equal(base(DOMINGO, 'tarde', '20:30').codigo, 'HORARIO_FORA_DO_EXPEDIENTE');
  assert.equal(base('2026-10-12', 'manha', '10:00').codigo, 'DATA_LOJA_FECHADA');
  assert.equal(base(TERCA, 'noite', '20:00').codigo, 'PERIODO_ENTREGA_INVALIDO');
  assert.equal(base(TERCA, 'Tarde/Noite', '15:00').codigo, 'PERIODO_ENTREGA_INVALIDO');
  assert.equal(base(TERCA, undefined, '10:00').valido, true);
  assert.equal(base(TERCA, '', '14:00').valido, true);
  assert.equal(base(TERCA, undefined, '06:30').codigo, 'HORARIO_FORA_DO_EXPEDIENTE');
  assert.equal(base(TERCA, 'manha', undefined).codigo, 'HORARIO_ENTREGA_NECESSARIO');
  assert.equal(base('2026-09-31', 'manha', '10:00').codigo, 'DATA_INVALIDA');
  assert.equal(base('2026-09-22', 'manha', '10:00').codigo, 'HORARIO_PASSADO');
  assert.equal(base(HOJE, 'tarde', '09:00').codigo, 'HORARIO_PASSADO');
});
// entrega: segunda a sábado 09:00-18:00, sem domingo; retirada segue a janela acima (agora = quarta 10:00)
comAgora(`${HOJE} 10:00`, () => {
  const TERCA = '2026-09-29', SABADO = '2026-09-26', DOMINGO = '2026-09-27';
  const ent = (data, horario) => v({ data_encomenda: data, retirada_ou_entrega: 'Entrega', horario_entrega: horario });
  for (const data of [TERCA, SABADO]) {
    assert.equal(ent(data, '09:00').valido, true, data);
    assert.equal(ent(data, '18:00').valido, true, data);
    assert.equal(ent(data, '08:59').codigo, 'HORARIO_FORA_DO_EXPEDIENTE', data);
    assert.equal(ent(data, '18:01').codigo, 'HORARIO_FORA_DO_EXPEDIENTE', data);
    assert.equal(ent(data, '18:01').atendimento_humano, false, data);
  }
  const dom = ent(DOMINGO, '10:00');
  assert.equal(dom.codigo, 'ENTREGA_DOMINGO');
  assert.equal(dom.atendimento_humano, true);
  assert.match(dom.mensagem, /domingo/);
  assert.match(ent(TERCA, '20:00').mensagem, /Entregas: segunda a sábado das 09:00 às 18:00/);
  // retirada no domingo e até 20:29 continua valendo
  assert.equal(v({ data_encomenda: DOMINGO, retirada_ou_entrega: 'Retirada', horario_entrega: '20:29' }).valido, true);
  assert.equal(v({ data_encomenda: TERCA, retirada_ou_entrega: 'Retirada', horario_entrega: '07:00' }).valido, true);
});
// período deduzido do horário e aviso de horário aproximado na entrega
assert.equal(periodoDoHorario('07:00'), 'manhã');
assert.equal(periodoDoHorario('11:59'), 'manhã');
assert.equal(periodoDoHorario('12:00'), 'tarde');
assert.equal(periodoDoHorario('20:15'), 'tarde');
assert.equal(periodoDoHorario('14h'), '');
assert.equal(periodoDoHorario(undefined), '');
assert.equal(avisoHorarioEntrega('Entrega', '14:00').horario_aproximado, true);
assert.match(avisoHorarioEntrega('entrega', '14:00').aviso_horario, /aproximado \(14:00\)/);
assert.deepEqual(avisoHorarioEntrega('Retirada', '14:00'), {});
assert.deepEqual(avisoHorarioEntrega('Entrega', ''), {});
console.log('OK: regras de horário');
