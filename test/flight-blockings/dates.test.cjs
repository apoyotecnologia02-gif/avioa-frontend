require('../offers-manager/register.cjs');
const assert = require('node:assert/strict');
const test = require('node:test');
const {
  formatFlightDate, flightDateToCalendar, calendarToFlightDate,
  matchesFlightDateRange,
} = require('../../lib/flight-blockings/dates.ts');

const dates = ['2026-12-31', '2027-01-01', '2027-01-15', '2027-01-31', '2027-02-01'];
test('el rango de salida incluye ambos límites y respeta el cambio de año', () => {
  assert.deepEqual(dates.filter(d => matchesFlightDateRange(d, '2027-01-01', '2027-01-31')),
    ['2027-01-01', '2027-01-15', '2027-01-31']);
  assert.deepEqual(dates.filter(d => matchesFlightDateRange(d, '2026-12-31', '2027-01-01')),
    ['2026-12-31', '2027-01-01']);
});
test('se puede filtrar desde, hasta o un único día y limpiar ambos límites', () => {
  assert.deepEqual(dates.filter(d => matchesFlightDateRange(d, '2027-01-31')), ['2027-01-31', '2027-02-01']);
  assert.deepEqual(dates.filter(d => matchesFlightDateRange(d, '', '2027-01-01')), ['2026-12-31', '2027-01-01']);
  assert.deepEqual(dates.filter(d => matchesFlightDateRange(d, '2027-01-15', '2027-01-15')), ['2027-01-15']);
  assert.deepEqual(dates.filter(d => matchesFlightDateRange(d)), dates);
});
test('un rango invertido o una fecha inválida no amplían los resultados', () => {
  assert.equal(matchesFlightDateRange('2027-01-15', '2027-01-31', '2027-01-01'), false);
  assert.equal(matchesFlightDateRange('2027-01-15', '2027-02-30'), false);
  assert.equal(matchesFlightDateRange('fecha inválida', '2027-01-01'), false);
  assert.equal(formatFlightDate('2027-02-29'), '—');
  assert.equal(formatFlightDate('2028-02-29'), '29/02/2028');
});
test('el formato y la selección del calendario conservan el día en distintas zonas horarias', () => {
  const previous = process.env.TZ;
  try {
    for (const zone of ['America/Bogota', 'America/Los_Angeles', 'Pacific/Auckland', 'UTC']) {
      process.env.TZ = zone;
      for (const date of ['2026-12-31', '2027-01-01', '2028-02-29']) {
        assert.equal(calendarToFlightDate(flightDateToCalendar(date)), date, zone);
      }
      assert.equal(formatFlightDate('2027-01-01'), '01/01/2027', zone);
    }
  } finally {
    if (previous === undefined) delete process.env.TZ;
    else process.env.TZ = previous;
  }
});
