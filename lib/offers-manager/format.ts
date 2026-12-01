// Effective original algorithm, with explicit JSON-boundary types. No legacy HTML execution.
// EXT-00022 money
const money: any = (v: any, c: any = 'COP') => c === 'POR_CONFIRMAR' ? (v == null ? 'Por definir' : new Intl.NumberFormat('es-CO').format(Number(v)) + ' · moneda por confirmar') : (v === null || v === undefined || v === '') ? 'Por definir' : new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(Number(v)) + ' ' + c;
// EXT-00023 datePretty
const datePretty: any = (v: any) => { if (!v)
    return ''; let d: any = new Date(v + 'T12:00:00') as any; return Number.isNaN(d.valueOf()) ? v : d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short', year: 'numeric' }); };
// EXT-00043 fromPrice
function fromPrice(o: any): any { const vals: any = (o.variants || []).filter((v: any) => Number(v.price) > 0).map((v: any) => Number(v.price)); return vals.length ? Math.min(...vals) : null; }
// EXT-00044 offerFromLabel
function offerFromLabel(o: any): any { const prices: any = new Map(); for (const v of o.variants || []) {
    if (!(Number(v.price) > 0))
        continue;
    const c: any = v.currency || 'COP';
    prices.set(c, Math.min(prices.get(c) ?? Infinity, Number(v.price)));
} return [...prices].map(([c, p]: any) => money(p, c)).join(' / ') || 'Por definir'; }
export { money, datePretty, fromPrice, offerFromLabel };

// EXT-00098
export function mealName(m: string){return ({SEGUN_PLAN:'Alimentación según plan',ALIMENTACION_COMPLETA:'Alimentación completa',ALIMENTACION_COMPLETA_SNACKS_BAR:'Alimentación completa, snacks y bar abierto',TODO_INCLUIDO:'Todo incluido',DESAYUNO:'Desayuno',MEDIA_PENSION:'Media pensión',SOLO_HABITACION:'Solo alojamiento',NO_INDICADO:'Alimentación no indicada',POR_CONFIRMAR:'Alimentación por confirmar'} as Record<string,string>)[m]||m}
