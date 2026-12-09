require('./register.cjs');
const { test } = require('node:test'), assert = require('node:assert/strict');
const { galleryLoadView, shouldRefreshGallery } = require('../../lib/offers-manager/gallery-refresh.ts');
const page = { revision: 7, total: 1, page: 1, limit: 12, pageCount: 1, items: [{ id: 'p_fixture' }], facets: { destinations: [], origins: [], regimes: [], types: [] } };
const result = { key: 'initial', queryKey: 'todos-page-1', data: page };
test('la carga inicial mantiene el indicador de carga hasta recibir ofertas', () => {
  const view = galleryLoadView('todos-page-1', 'initial', null, null);
  assert.equal(view.data, null); assert.equal(view.busy, true); assert.equal(view.refreshing, false);
});
test('actualizar los mismos filtros conserva las tarjetas y permite avisar en segundo plano', () => {
  const view = galleryLoadView('todos-page-1', 'refresh-1', result, null);
  assert.equal(view.data, page); assert.equal(view.pending, true);
  assert.equal(view.busy, false); assert.equal(view.refreshing, true);
  assert.equal(view.data.items[0], page.items[0]);
});
test('un fallo al actualizar conserva las últimas tarjetas de esos filtros', () => {
  const view = galleryLoadView('todos-page-1', 'refresh-1', result, { key: 'refresh-1', message: 'Red no disponible' });
  assert.equal(view.data, page); assert.equal(view.error, 'Red no disponible');
  assert.equal(view.busy, false); assert.equal(view.pending, false);
});
test('al cambiar filtros o página no muestra tarjetas del filtro anterior', () => {
  for (const query of ['caribe-page-1', 'todos-page-2']) {
    const view = galleryLoadView(query, 'new-filter', result, null);
    assert.equal(view.data, null); assert.equal(view.busy, true);
  }
});
test('un error antiguo no cancela el indicador de una consulta nueva', () => {
  const view = galleryLoadView('todos-page-1', 'refresh-2', result, { key: 'refresh-1', message: 'Error antiguo' });
  assert.equal(view.error, ''); assert.equal(view.refreshing, true); assert.equal(view.data, page);
});
test('una consulta terminada muestra sus resultados sin carga ni error anterior', () => {
  const view = galleryLoadView('todos-page-1', 'initial', result, { key: 'old', message: 'Anterior' });
  assert.equal(view.pending, false); assert.equal(view.busy, false); assert.equal(view.refreshing, false); assert.equal(view.error, '');
});
test('recuperar el foco respeta visibilidad, petición pendiente e intervalo mínimo', () => {
  assert.equal(shouldRefreshGallery(true, false, 100_000, 130_000), true);
  for (const [visible, pending, now] of [[true, false, 129_999], [false, false, 200_000], [true, true, 200_000], [true, false, 99_999]]) {
    assert.equal(shouldRefreshGallery(visible, pending, 100_000, now), false);
  }
});
