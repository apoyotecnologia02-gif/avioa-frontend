require('./register.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { ProductOfferCard } = require('../../components/offers-manager/gallery/ProductOfferCard.tsx');
const { MessagePreviewStep } = require('../../components/offers-manager/offers/editor/MessagePreviewStep.tsx');
const base = {
  id: 'p_QlVMTEVUSU4', code: 'BULLETIN', title: 'Ofertas del día', description: 'Hola, viajer@ 🤗 NACIONALES Santa Marta $699.000* INTERNACIONALES Punta Cana $2.099.000',
  origin: { codigo: 'MDE', nombre: 'Medellín' }, destination: { codigo: null, nombre: 'Varios destinos' },
  type: 'otro', photoUrl: null, hotels: [], hotelCount: 0, durations: [], regimes: [], prices: [], optionCount: 0,
  totalOptions: 0, nextDeparture: null, updatedAt: '2026-12-09T14:00:00Z', category: 'Otros', hasPaymentPlan: false, hasAssembly: false,
};
const render = offer => renderToStaticMarkup(React.createElement(ProductOfferCard, { offer, onOpen() {} }));
test('la tarjeta del boletín muestra título, texto y acceso al mensaje completo sin tarifa ficticia', () => {
  const html = render({ ...base, format: 'boletin' });
  for (const content of ['Ofertas del día', 'Boletín', 'Varios destinos', 'Santa Marta', 'Punta Cana', 'Ver boletín']) assert.ok(html.includes(content));
  for (const misleading of ['Fechas disponibles', '0 opciones disponibles', 'Desde ·', 'Por confirmar']) assert.ok(!html.includes(misleading));
});
test('las tarjetas de planes individuales conservan su precio, ocupación, fechas y acceso al plan', () => {
  const html = render({ ...base, code: 'REGULAR', title: 'Santa Marta', prices: [{ valor: 899000, moneda: 'COP', unidad: 'por_persona', ocupacion_base: 2 }], optionCount: 1, totalOptions: 1 });
  for (const content of ['899.000', 'COP', '2 adultos', 'Fechas disponibles', '1 opciones disponibles', 'Ver plan']) assert.ok(html.includes(content));
  assert.ok(!html.includes('Ver boletín'));
});
test('Producto puede editar el texto completo sin elegir una variante inexistente', () => {
  const html = renderToStaticMarkup(React.createElement(MessagePreviewStep, {
    offer: { ...base, generalPromotion: true, commercialMessage: base.description, periods: [], variants: [], promos: [], charges: [], includes: [], excludes: [], conditions: [], itinerary: [] },
    mutate() {}, disabled: false,
  }));
  assert.ok(html.includes('Texto completo del boletín'));
  assert.ok(html.includes('Santa Marta'));
  assert.ok(!html.includes('Variante seleccionada'));
  assert.ok(!html.includes('Formato del mensaje completo'));
});
