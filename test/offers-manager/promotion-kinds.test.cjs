require('./register.cjs');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const { formFields } = require('../../lib/offers-manager/form-fields.ts');
const { promotionUsesChildFields } = require('../../lib/offers-manager/promotion-conditions.ts');

// Execute the real component with inert UI components; inspect the props passed to Fields.
const filename = path.resolve(__dirname, '../../components/offers-manager/offers/editor/PromotionsStep.tsx');
const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  fileName: filename,
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
}).outputText;
const element = (type, props) => ({ type, props });
const Fields = function Fields() {};
const moduleFixture = { exports: {} };
const imports = {
  'react/jsx-runtime': { jsx: element, jsxs: element, Fragment: 'Fragment' },
  '@/components/ui/button': { Button: 'Button' },
  '../../shared/OfferFields': { Panel: 'Panel', Fields, Check: 'Check' },
  '../../shared/ConfirmButton': { ConfirmButton: 'ConfirmButton' },
  '@/lib/offers-manager/form-fields': { formFields },
  '@/lib/offers-manager/promotion-conditions': { promotionUsesChildFields },
  '@/lib/offers-manager/offer-draft': { newPromo() { throw new Error('Unexpected promotion creation'); } },
  '@/lib/offers-manager/format': { money: String },
};
vm.runInNewContext(code, { module: moduleFixture, exports: moduleFixture.exports, require(name) {
  assert(name in imports, 'Unexpected import: ' + name);
  return imports[name];
} }, { filename });
const { PromotionsStep } = moduleFixture.exports;
function fieldsFor(offer, disabled = false) {
  const root = PromotionsStep({ offer, disabled, selected: 'p', select() {}, mutate(fn) { fn(offer); } });
  const queue = [root];
  while (queue.length) {
    const item = queue.shift();
    if (!item || typeof item !== 'object') continue;
    if (Array.isArray(item)) { queue.push(...item); continue; }
    if (item.type === Fields) return item.props;
    queue.push(item.props?.children);
  }
  throw new Error('Fields not rendered');
}
const childrenKeys = ['maxChildren', 'maxAge', 'childFlightFrom'];
for (const kind of ['NOCHE_GRATIS', 'DESCUENTO', 'OTRO']) {
  test(kind + ' hides child inputs even when old values are present', () => {
    const offer = { promos: [{ id: 'p', kind, title: 'Beneficio', variantIds: [], maxChildren: 2, maxAge: 12, childFlightFrom: 250000 }], variants: [] };
    const before = JSON.stringify(offer);
    const props = fieldsFor(offer);
    const keys = props.definitions.map(f => f.key);
    for (const key of childrenKeys) assert(!keys.includes(key));
    for (const key of ['title', 'kind', 'minAdults', 'notes']) assert(keys.includes(key));
    assert.equal(JSON.stringify(offer), before);
  });
}
test('switching types updates visible fields and retains the promotion and variant IDs', () => {
  const offer = { promos: [{ id: 'p', kind: 'ALOJAMIENTO_GRATIS', title: 'Beneficio', variantIds: ['v'], maxChildren: 2, maxAge: 12 }], variants: [] };
  for (const key of childrenKeys) assert(fieldsFor(offer).definitions.some(f => f.key === key));
  fieldsFor(offer).update('kind', 'NOCHE_GRATIS');
  assert(!fieldsFor(offer).definitions.some(f => childrenKeys.includes(f.key)));
  fieldsFor(offer).update('notes', 'La cuarta noche ya está incluida en la tarifa.');
  assert.equal(offer.promos[0].notes, 'La cuarta noche ya está incluida en la tarifa.');
  fieldsFor(offer).update('kind', 'ALOJAMIENTO_GRATIS');
  assert.equal(offer.promos[0].maxAge, 12);
  assert.deepEqual(offer.promos[0].variantIds, ['v']);
  assert.equal(offer.promos[0].id, 'p');
});
test('historical child promotion without kind still exposes its child inputs', () => {
  const offer = { promos: [{ id: 'p', title: 'Niños gratis', variantIds: [] }], variants: [] };
  for (const key of childrenKeys) assert(fieldsFor(offer).definitions.some(f => f.key === key));
});
test('read-only state remains disabled', () => {
  const offer = { promos: [{ id: 'p', kind: 'NOCHE_GRATIS', title: 'Cuarta noche gratis', variantIds: [] }], variants: [] };
  assert.equal(fieldsFor(offer, true).disabled, true);
});
