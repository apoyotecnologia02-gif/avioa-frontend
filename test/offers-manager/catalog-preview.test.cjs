require('./register.cjs');
const { test } = require('node:test'), assert = require('node:assert/strict');
const { renderToStaticMarkup } = require('react-dom/server');
const React = require('react');
const { catalogPreviewRate, catalogPreviewDates, catalogCaptureDate } = require('../../lib/offers-manager/catalog-preview.ts');
const { catalogDefaults } = require('../../lib/offers-manager/catalog-view.ts');
const { CatalogHotelCard } = require('../../components/offers-manager/catalog/CatalogHotelCard.tsx');
const now = Date.parse('2026-12-09T17:00:00Z');
const rate = (id, patch = {}) => ({ id, origen: 'MDE', regimen: 'DESAYUNO', ida: '2027-01-31', regreso: '2027-02-03', fecha_consulta: '2026-12-09', moneda: 'COP', precio_paquete_persona: 2000000, _avioa_selection: { current: true, recommended: true, capture: '2026-12-09' }, ...patch });
const hotel = (rows) => ({ hotel_id: 'FIXTURE', nombre: 'Hotel sintético', destino: 'Aruba', catalogRows: rows, v2Paquetes: rows });

test('Preview price and both dates belong to the same recommended filtered tariff', () => {
  const cheap = rate(2, { precio_paquete_persona: 1500000, ida: '2027-03-02', regreso: '2027-03-05' });
  const rows = [rate(1), cheap, rate(3, { precio_paquete_persona: 1, _avioa_selection: { current: true, recommended: false, capture: '2026-12-09' } }), rate(4, { fecha_consulta: '2026-12-05', precio_paquete_persona: 2 })];
  const selected = catalogPreviewRate(hotel(rows), catalogDefaults(), now);
  assert.equal(selected.id, 2);
  const dates = catalogPreviewDates(selected);
  assert.match(dates.travel, /2.*mar.*2027.*5.*mar.*2027/);
  assert.match(dates.capture, /9.*dic.*2026/);
  const html = renderToStaticMarkup(React.createElement(CatalogHotelCard, { hotel: hotel(rows), filters: catalogDefaults(), now, onOpen() {} }));
  assert(html.includes('1.500.000 COP')); assert(html.includes(dates.travel)); assert(html.includes(dates.capture));
  assert(!html.includes('31 ene')); assert(!html.includes('4.000.000'));
});
test('Origin, regime, capture selection and the 72-hour cutoff are respected together', () => {
  const old = rate(9, { fecha_consulta: '2026-12-08', precio_paquete_persona: 1000000, _avioa_selection: { current: false, recommended: true, capture: '2026-12-08' } });
  const bog = rate(8, { origen: 'BOG', regimen: 'TODO INCLUIDO', precio_paquete_persona: 1200000 });
  const h = hotel([rate(1), old, bog]);
  assert.equal(catalogPreviewRate(h, { ...catalogDefaults(), origen: 'BOG', regimen: 'TODO INCLUIDO' }, now).id, 8);
  assert.equal(catalogPreviewRate(h, { ...catalogDefaults(), captura: '2026-12-08' }, now).id, 9);
  assert.equal(catalogPreviewRate(h, { ...catalogDefaults(), origen: 'BOG', captura: '2026-12-08' }, now), null);
  assert.equal(catalogPreviewRate(hotel([old]), { ...catalogDefaults(), captura: '2026-12-08' }, Date.parse('2026-12-11T05:00:00Z')), null);
});
test('Capture dates preserve naive date and convert zoned instants to Bogotá without fabricating a time', () => {
  assert.equal(catalogCaptureDate('2026-12-09 02:30:00'), catalogCaptureDate('2026-12-09'));
  assert.equal(catalogCaptureDate('2026-12-09T02:30:00Z'), catalogCaptureDate('2026-12-08'));
  assert.equal(catalogCaptureDate('2026-12-09T02:30:00-05:00'), catalogCaptureDate('2026-12-09'));
  assert.equal(catalogCaptureDate('2026-02-30'), null); assert.equal(catalogCaptureDate('unknown'), null);
  assert.equal(catalogCaptureDate('2026-02-30T12:00:00Z'), null);
  const dates = catalogPreviewDates(rate(1, { ida: '2027-02-30', regreso: '', fecha_consulta: '', _avioa_selection: { capture: '2026-12-08' } }));
  assert.equal(dates.travel, 'Salida por confirmar al Regreso por confirmar'); assert.equal(dates.capture, catalogCaptureDate('2026-12-08'));
});
test('A hotel without an eligible price never receives fabricated preview dates', () => {
  const html = renderToStaticMarkup(React.createElement(CatalogHotelCard, { hotel: hotel([]), filters: catalogDefaults(), now, onOpen() {} }));
  assert(html.includes('Sin precio')); assert(!html.includes('catalog-card-travel')); assert(!html.includes('catalog-card-capture'));
});
