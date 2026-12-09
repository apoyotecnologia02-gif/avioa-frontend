require('./register.cjs');
const { test } = require('node:test'), assert = require('node:assert/strict');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { textLinkParts, textLinks } = require('../../lib/offers-manager/text-links.ts');
const { AssemblyText, AssemblyLinks } = require('../../components/offers-manager/shared/AssemblyText.tsx');
const { GeneralStep } = require('../../components/offers-manager/offers/editor/GeneralStep.tsx');
const url = 'https://viajes.example.test/es/idea/123/alojamiento?tripId=2&distribution=2-0#hotel';
const text = 'TIQUETES DIRECTOS · vuelo llega al día siguiente\nPT: ' + url + '\nNOTA: el plan incluye la noche anterior.';

test('conserva todo el texto y la URL con sus parámetros y fragmento', () => {
  const parts = textLinkParts(text);
  assert.equal(parts.map(part => part.text).join(''), text);
  assert.deepEqual(parts.filter(part => part.href).map(part => part.href), [url]);
});
test('la puntuación exterior no rompe el enlace y los paréntesis del URL se conservan', () => {
  const source = 'PT: (https://example.test/Hotel_(Centro)?tripId=2). Otra: https://example.test/b, fin.';
  assert.deepEqual(textLinks(source), ['https://example.test/Hotel_(Centro)?tripId=2', 'https://example.test/b']);
  assert.equal(textLinkParts(source).map(part => part.text).join(''), source);
});
test('admite varios enlaces HTTP y HTTPS y conserva su escritura', () => {
  const source = 'https://example.test/a\nHTTP://example.test/b?x=1\nhttps://example.test/a';
  assert.deepEqual(textLinks(source), ['https://example.test/a', 'HTTP://example.test/b?x=1']);
  assert.equal(textLinkParts(source).filter(part => part.href).length, 3);
});
test('deja como texto los protocolos ejecutables, URLs inválidos y credenciales embebidas', () => {
  const source = 'javascript:alert(1) data:text/html,test ftp://example.test/a https:// https://user:secret@example.test/a';
  assert.deepEqual(textLinks(source), []);
  assert.equal(textLinkParts(source).map(part => part.text).join(''), source);
});
test('el contenido interno se escapa como texto y los enlaces abren en otra pestaña', () => {
  const source = '<script>alert(1)</script>\n' + text;
  const html = renderToStaticMarkup(React.createElement(AssemblyText, { text: source }));
  assert.ok(html.includes('&lt;script&gt;'));
  assert.ok(!html.includes('<script>'));
  assert.ok(html.includes('target="_blank"'));
  assert.ok(html.includes('rel="noopener noreferrer"'));
  assert.ok(html.includes('tripId=2&amp;distribution=2-0#hotel'));
  assert.ok(html.includes('NOTA: el plan incluye la noche anterior.'));
});
test('la vista bajo el editor ofrece cada URL una vez', () => {
  const html = renderToStaticMarkup(React.createElement(AssemblyLinks, { text: url + '\n' + url }));
  assert.equal((html.match(/<a /g) || []).length, 1);
  assert.ok(html.includes('Enlaces de cómo se arma el plan'));
});
test('el formulario mantiene el texto editable y añade un enlace independiente', () => {
  const offer = { id: 'FIXTURE', title: 'Plan de prueba', commercialTitle: 'Plan de prueba', internalAssembly: text, internalPaymentPlan: 'Abonos de prueba', periods: [], variants: [], promos: [], charges: [], includes: [], excludes: [], conditions: [], itinerary: [] };
  const before = JSON.stringify(offer);
  const html = renderToStaticMarkup(React.createElement(GeneralStep, { offer, mutate() {}, disabled: false }));
  assert.match(html, /<textarea[^>]*internalAssembly/);
  assert.ok(html.includes('TIQUETES DIRECTOS · vuelo llega al día siguiente'));
  assert.ok(html.includes('Enlaces de cómo se arma el plan'));
  assert.ok(html.includes('href="https://viajes.example.test/'));
  assert.equal(JSON.stringify(offer), before);
});
test('sin URL no añade controles y una nota vacía mantiene el texto de información no registrada', () => {
  assert.equal(renderToStaticMarkup(React.createElement(AssemblyLinks, { text: 'Solo información del plan' })), '');
  assert.equal(renderToStaticMarkup(React.createElement(AssemblyLinks, { text: '' })), '');
  assert.ok(renderToStaticMarkup(React.createElement(AssemblyText, { text: '' })).includes('Información no registrada.'));
});
