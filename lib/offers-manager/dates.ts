// Effective original algorithm, with explicit JSON-boundary types. No legacy HTML execution.
// EXT-00077 checkDepartureNights
function checkDepartureNights(p: any): any {
    if (!p.start || !p.end) {
        if (!p.partialStart || !p.partialEnd) {
            p.departureDateIssue = '';
            return;
        }
        const a: any = p.partialStart.split('/').map(Number), b: any = p.partialEnd.split('/').map(Number);
        if (a[1] === 2 || b[1] === 2) {
            p.departureDateIssue = '';
            return;
        }
        let x: any = Date.UTC(2001, a[1] - 1, a[0]), y: any = Date.UTC(2001, b[1] - 1, b[0]);
        if (y < x)
            y = Date.UTC(2002, b[1] - 1, b[0]);
        const n: any = (y - x) / 86400000;
        p.departureDateIssue = n !== Number(p.nights) ? `La salida abarca ${n} noches; el plan anuncia ${p.nights}. Reconfirmar duración y tarifa.` : '';
        return;
    }
    const n: any = ((new Date(p.end + 'T12:00:00Z') as any) - (new Date(p.start + 'T12:00:00Z') as any)) / 86400000;
    p.departureDateIssue = n !== Number(p.nights) ? `La salida abarca ${n} noches; el plan anuncia ${p.nights}. Reconfirmar duración y tarifa.` : '';
}
// EXT-00078: same date parsing and sourceDates transitions, explicit draft instead of DOM lookup.
export function updateDeparture(offer: any, planId: any, dateId: any, key: any, value: any): any {
    const plan: any = offer.periods.find((p: any) => p.id === planId);
    if (!plan)
        return;
    const p: any = dateId === plan.id ? plan : (plan.extraDates || []).find((d: any) => d.id === dateId);
    if (!p)
        return;
    p.nights = plan.nights;
    const partialKey: any = key === 'start' ? 'partialStart' : 'partialEnd', v: any = value.trim();
    const partial: any = v.match(/^(\d{1,2})\/(\d{1,2})$/), full: any = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (partial) {
        p[key] = '';
        p[partialKey] = partial[1].padStart(2, '0') + '/' + partial[2].padStart(2, '0');
    }
    else if (full) {
        p[key] = full[3] + '-' + full[2].padStart(2, '0') + '-' + full[1].padStart(2, '0');
        p[partialKey] = '';
    }
    else {
        p[key] = v;
        p[partialKey] = '';
    }
    plan.flexible = false;
    p.flexible = false;
    p.sourceDates = p.partialStart && p.partialEnd ? [{ id: p.id + '-source', departure: p.partialStart, return: p.partialEnd, year: '', endYear: '' }] : [];
    checkDepartureNights(p);
    if (p === plan && (!p.partialStart || !p.partialEnd))
        p.sourceDates = [];
    offer.availabilityConfirmed = false;
}
export { checkDepartureNights };
