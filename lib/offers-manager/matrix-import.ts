// Effective original algorithm, with explicit JSON-boundary types. No legacy HTML execution.
import { clone, unique } from './offer-draft';
import { datePretty } from './format';
// EXT-00081 normalizeHotel
function normalizeHotel(s: any): any { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim(); }
// EXT-00082 readImportDate
function readImportDate(value: any): any { const s: any = String(value || '').trim(); let y: any, m: any, d: any; if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    [y, m, d] = s.split('-').map(Number);
}
else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(s)) {
    [d, m, y] = s.split('/').map(Number);
}
else
    return null; const x: any = new Date(Date.UTC(y, m - 1, d)) as any; if (x.getUTCFullYear() !== y || x.getUTCMonth() !== m - 1 || x.getUTCDate() !== d)
    return null; return [y, String(m).padStart(2, '0'), String(d).padStart(2, '0')].join('-'); }
// EXT-00083 readImportPrice
function readImportPrice(value: any): any {
    let s: any = String(value || '').trim().replace(/[\s$]/g, '').replace(/cop/ig, '');
    if (!s)
        return null;
    // COP anunciado como 3'999.000, 3.999.000, 3’999.000 o 3,999,000.
    if (/^\d{1,3}(?:[.'’]\d{3})+(?:,\d{1,2})?$/.test(s))
        s = s.replace(/[.'’]/g, '').replace(',', '.');
    else if (/^\d{1,3}(?:,\d{3})+(?:\.\d{1,2})?$/.test(s))
        s = s.replace(/,/g, '');
    else if (/^\d+[,]\d{1,2}$/.test(s))
        s = s.replace(',', '.');
    if (!/^\d+(?:\.\d+)?$/.test(s))
        return null;
    const n: any = Number(s);
    return Number.isFinite(n) && n > 0 ? n : null;
}
// EXT-00084 matchingTemplate
function matchingTemplate(o: any, tpl: any, hotel: any): any { let pool: any = o.variants.filter((v: any) => v.periodId === tpl.id && normalizeHotel(v.hotel || v.name) === normalizeHotel(hotel)); if (!pool.length)
    pool = o.variants.filter((v: any) => v.periodId === tpl.id && normalizeHotel(v.name) === normalizeHotel(hotel)); return pool; }
// EXT-00085 previewBulk
function previewBulk(o: any, text: any, templatePlanId: any): any {
    let errors: any = [], warnings: any = [], rows: any = [];
    const tpl: any = o.periods.find((p: any) => p.id === templatePlanId);
    if (!tpl)
        return { errors: ['Selecciona un plan modelo con duración definida.'], rows: [], updates: 0, creates: 0, newPeriods: 0 };
    const lines: any = String(text || '').trim().split(/\r?\n/).filter((x: any) => x.trim());
    let seen: any = new Set();
    for (let i: any = 0; i < lines.length; i++) {
        const line: any = lines[i], parts: any = line.includes('\t') ? line.split('\t') : line.split(';');
        if (i === 0 && /salida|fecha/i.test(parts[0]) && /regreso|retorno/i.test(parts[1] || ''))
            continue;
        if (parts.length !== 4) {
            errors.push(`Fila ${i + 1}: se necesitan cuatro columnas (Salida, Regreso, Hotel, Precio).`);
            continue;
        }
        const [a, b, c, d] = parts.map((x: any) => x.trim());
        const start: any = readImportDate(a), end: any = readImportDate(b), hotel: any = c, price: any = readImportPrice(d);
        if (!start || !end) {
            errors.push(`Fila ${i + 1}: fecha inválida; utiliza DD/MM/AAAA o AAAA-MM-DD.`);
            continue;
        }
        const nights: any = Math.round((Date.parse(end + 'T00:00:00Z') - Date.parse(start + 'T00:00:00Z')) / 86400000);
        if (nights !== Number(tpl.nights) || nights <= 0) {
            errors.push(`Fila ${i + 1}: ${nights} noches no coincide con el plan modelo (${tpl.nights} noches).`);
            continue;
        }
        if (!hotel || hotel.length > 160) {
            errors.push(`Fila ${i + 1}: escribe un hotel válido (máx. 160 caracteres).`);
            continue;
        }
        if (price === null) {
            errors.push(`Fila ${i + 1}: precio inválido o no positivo.`);
            continue;
        }
        const key: any = start + '|' + end + '|' + normalizeHotel(hotel);
        if (seen.has(key)) {
            errors.push(`Fila ${i + 1}: hotel y fechas duplicados dentro de la tabla pegada.`);
            continue;
        }
        seen.add(key);
        let exPeriod: any = o.periods.find((p: any) => !p.flexible && p.start === start && p.end === end);
        let target: any = exPeriod ? o.variants.filter((v: any) => v.periodId === exPeriod.id && normalizeHotel(v.hotel || v.name) === normalizeHotel(hotel)) : [];
        if (target.length > 1) {
            errors.push(`Fila ${i + 1}: hay varias variantes del hotel «${hotel}» para esas fechas. Usa Edición detallada.`);
            continue;
        }
        const model: any = matchingTemplate(o, tpl, hotel);
        if (!target.length && model.length > 1) {
            errors.push(`Fila ${i + 1}: el plan modelo tiene varias opciones para «${hotel}». Especifica otra variante en Edición detallada.`);
            continue;
        }
        if (!target.length && !model.length)
            warnings.push(`Fila ${i + 1}: «${hotel}» no coincide con un hotel del plan modelo. Se creará como nuevo, con alimentación por confirmar.`);
        rows.push({ line: i + 1, start, end, nights, hotel, price, currency: (target[0] || model[0] || {}).currency || 'COP', action: target.length ? 'Actualizar precio' : exPeriod ? 'Agregar hotel a salida' : 'Crear salida / tarifa', existingPeriodId: exPeriod?.id || null, existingVariantId: target[0]?.id || null, modelVariantId: model[0]?.id || null });
    }
    if (!rows.length && !errors.length)
        errors.push('Pega al menos una fila con fechas, hotel y precio.');
    const upd: any = rows.filter((x: any) => x.existingVariantId).length;
    const newP: any = new Set(rows.filter((x: any) => !x.existingPeriodId).map((x: any) => x.start + '|' + x.end)).size;
    return { errors, warnings, rows, updates: upd, creates: rows.length - upd, newPeriods: newP, templatePlanId: tpl.id };
}
// EXT-00086 createVariantFromModel
function createVariantFromModel(model: any, periodId: any, hotel: any, price: any): any { if (model) {
    return { ...clone(model), id: unique('var'), periodId, name: model.name, hotel: model.hotel || hotel, price, availability: 'POR_CONFIRMAR' };
} return { id: unique('var'), periodId, name: hotel, hotel, room: '', price, currency: 'COP', basis: 'POR_PERSONA', occupancy: 'DOBLE', meal: 'POR_CONFIRMAR', kind: 'HOTEL', notes: 'Nuevo hotel importado: completar alimentación y condiciones antes de aprobar.', availability: 'POR_CONFIRMAR' }; }
// EXT-00087 copyPromotionLinks
function copyPromotionLinks(o: any, origVarId: any, newVarId: any): any { if (!origVarId)
    return; o.promos.forEach((p: any) => { if (p.variantIds.includes(origVarId) && !p.variantIds.includes(newVarId))
    p.variantIds.push(newVarId); }); }
// EXT-00088 applyBulk
function applyBulk(o: any, preview: any): any { if (preview.errors.length)
    return; let madePlans: any = new Map(); for (const r of preview.rows) {
    let p: any = r.existingPeriodId ? o.periods.find((x: any) => x.id === r.existingPeriodId) : null;
    if (!p) {
        let k: any = r.start + '|' + r.end;
        p = madePlans.get(k) || o.periods.find((x: any) => !x.flexible && x.start === r.start && x.end === r.end);
        if (!p) {
            p = { id: unique('plan'), label: `${r.nights + 1} días / ${r.nights} noches · ${datePretty(r.start)}`, nights: r.nights, start: r.start, end: r.end, flexible: false, recommended: false };
            o.periods.push(p);
        }
        madePlans.set(k, p);
    }
    let target: any = r.existingVariantId ? o.variants.find((x: any) => x.id === r.existingVariantId) : null;
    if (target) {
        target.price = r.price;
        continue;
    }
    const model: any = o.variants.find((v: any) => v.id === r.modelVariantId);
    const v: any = createVariantFromModel(model, p.id, r.hotel, r.price);
    o.variants.push(v);
    copyPromotionLinks(o, model?.id, v.id);
} o.priceConfirmed = false; o.availabilityConfirmed = false; }
// EXT-00089 duplicateQuickPeriod
function duplicateQuickPeriod(o: any, id: any): any { const p: any = o.periods.find((x: any) => x.id === id); if (!p)
    return; const cp: any = { ...clone(p), id: unique('plan'), label: (p.departureBaseLabel || p.label || 'Plan') + ' · nueva tarifa', start: '', end: '', partialStart: '', partialEnd: '', departureDateIssue: '', extraDates: [], sourceDates: [], flexible: false, recommended: false }; o.periods.splice(o.periods.findIndex((x: any) => x.id === id) + 1, 0, cp); let source: any = o.variants.filter((v: any) => v.periodId === id); for (const v of source) {
    let next: any = { ...clone(v), id: unique('var'), periodId: cp.id, price: null, availability: 'POR_CONFIRMAR' };
    o.variants.push(next);
    copyPromotionLinks(o, v.id, next.id);
} o.priceConfirmed = false; o.availabilityConfirmed = false; return cp.id; }
export { normalizeHotel, readImportDate, readImportPrice, previewBulk, applyBulk, duplicateQuickPeriod, createVariantFromModel, copyPromotionLinks };
