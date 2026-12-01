// Effective original algorithm, with explicit JSON-boundary types. No legacy HTML execution.
// EXT-00209 piDelimited
// END PRODUCT RESULT LIST
// BEGIN PRODUCT IMPORT
// Local readers: XLSX (OOXML only), CSV and tab-separated copied Excel rows.
function piDelimited(text: any, delimiter: any = '\t'): any {
    const rows: any = [];
    let row: any = [], cell: any = '', quoted: any = false;
    const s: any = String(text).replace(/^\ufeff/, '');
    for (let i: any = 0; i < s.length; i++) {
        const ch: any = s[i];
        if (ch === '"') {
            if (quoted && s[i + 1] === '"') {
                cell += '"';
                i++;
            }
            else if (!cell || quoted)
                quoted = !quoted;
            else
                cell += ch;
        }
        else if (!quoted && (ch === delimiter || ch === '\n' || ch === '\r')) {
            row.push(cell);
            cell = '';
            if (ch !== delimiter) {
                if (ch === '\r' && s[i + 1] === '\n')
                    i++;
                rows.push(row);
                row = [];
            }
        }
        else
            cell += ch;
    }
    if (quoted)
        throw Error('Hay una celda con comillas sin cerrar. Copia de nuevo las filas completas.');
    if (cell || row.length) {
        row.push(cell);
        rows.push(row);
    }
    return rows;
}
// EXT-00210 piRowsToRecords
function piRowsToRecords(rows: any, format: any, file: any): any {
    const norm: any = (s: any) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    let header: any = -1, map: any = null;
    for (let i: any = 0; i < Math.min(12, rows.length); i++) {
        const rr: any = Array.from(rows[i], norm);
        const content: any = rr.findIndex((x: any) => /^(texto|contenido|mensaje|descripcion)( comercial| del plan| de la oferta)?$/.test(x.trim()));
        if (content >= 0) {
            header = i;
            const find: any = (rx: any) => rr.findIndex((x: any) => rx.test(x));
            map = { title: find(/titulo|nombre.*oferta|^destino$/), text: content, dates: find(/^fecha|^salidas?$|^fechas de salida$/), payment: find(/separ[ae]|pago/), assembly: find(/arma|armado|ensamb/), origin: find(/^origen$|ciudad.*(?:origen|salida)/) };
            break;
        }
    }
    if (!map)
        map = format === 'bot' ? { origin: 0, title: 1, text: 2, dates: 3, payment: 5, assembly: 6 } : { title: 0, text: 1, dates: 2, payment: 3, assembly: 4, origin: 5 };
    const origins: any = { medellin: 'MDE', mde: 'MDE', bogota: 'BOG', bog: 'BOG', cali: 'CLO', clo: 'CLO', cartagena: 'CTG', ctg: 'CTG' };
    return rows.flatMap((row: any, i: any) => { if (i <= header)
        return []; const get: any = (k: any) => String(row[map[k]] ?? ''); const text: any = get('text'); if (!text.trim() || /^(contenido|texto|mensaje|descripcion)$/i.test(text.trim()))
        return []; if (format === 'bot' && header < 0 && i < 3 && /titulo|contenido|actualiza|informacion|mensaje|descripcion/i.test(row.join(' ')) && !/\$|incluye|desde/i.test(text))
        return []; return [{ title: get('title'), text, dates: get('dates'), payment: get('payment'), assembly: get('assembly'), origin: origins[norm(get('origin')).trim()] || '', file, row: i + 1 }]; });
}
// EXT-00211 piReadXLSX
async function piReadXLSX(buffer: any): Promise<any> {
    const bytes: any = new Uint8Array(buffer), view: any = new DataView(buffer);
    let end: any = -1;
    for (let i: any = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--)
        if (view.getUint32(i, true) === 0x06054b50) {
            end = i;
            break;
        }
    if (end < 0)
        throw Error('No se pudo leer el Excel. Usa un archivo .xlsx sin contraseña.');
    const count: any = view.getUint16(end + 10, true), files: any = new Map();
    let pos: any = view.getUint32(end + 16, true);
    if (count > 2000)
        throw Error('El Excel contiene demasiados componentes. Copia solo la hoja de Producto.');
    for (let i: any = 0; i < count; i++) {
        if (view.getUint32(pos, true) !== 0x02014b50)
            throw Error('Estructura del Excel inválida.');
        const nameLen: any = view.getUint16(pos + 28, true), extra: any = view.getUint16(pos + 30, true), comment: any = view.getUint16(pos + 32, true);
        const name: any = new TextDecoder().decode(bytes.slice(pos + 46, pos + 46 + nameLen));
        files.set(name, { method: view.getUint16(pos + 10, true), compressed: view.getUint32(pos + 20, true), size: view.getUint32(pos + 24, true), offset: view.getUint32(pos + 42, true) });
        pos += 46 + nameLen + extra + comment;
    }
    let expanded: any = 0;
    async function read(name: any): Promise<any> { const f: any = files.get(name); if (!f)
        return null; if (f.size > 12000000 || expanded + f.size > 30000000)
        throw Error('El contenido del Excel es demasiado grande. Divide las ofertas en lotes.'); expanded += f.size; const off: any = f.offset; if (view.getUint32(off, true) !== 0x04034b50)
        throw Error('Componente del Excel inválido.'); const start: any = off + 30 + view.getUint16(off + 26, true) + view.getUint16(off + 28, true), chunk: any = bytes.slice(start, start + f.compressed); let data: any; if (f.method === 0)
        data = chunk;
    else if (f.method === 8) {
        const reader: any = new Blob([chunk]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), parts: any = [];
        let total: any = 0;
        for (;;) {
            const { done, value } = await reader.read();
            if (done)
                break;
            total += value.length;
            if (total > f.size || total > 12000000) {
                await reader.cancel();
                throw Error('El contenido descomprimido del Excel excede el límite.');
            }
            parts.push(value);
        }
        data = new Uint8Array(total);
        let at: any = 0;
        for (const p of parts) {
            data.set(p, at);
            at += p.length;
        }
    }
    else
        throw Error('Este Excel usa una compresión no compatible. Guarda una copia como .xlsx.'); return new TextDecoder().decode(data); }
    const xml: any = (s: any) => { const doc: any = new DOMParser().parseFromString(s || '', 'application/xml'); if (doc.querySelector('parsererror'))
        throw Error('Una hoja del Excel contiene datos inválidos.'); return doc; };
    const stringsXML: any = await read('xl/sharedStrings.xml');
    const strings: any = stringsXML ? [...xml(stringsXML).getElementsByTagName('si')].map((si: any) => [...si.getElementsByTagName('t')].map((t: any) => t.textContent).join('')) : [];
    const wb: any = xml(await read('xl/workbook.xml')), rels: any = xml(await read('xl/_rels/workbook.xml.rels'));
    const relationships: any = new Map([...rels.getElementsByTagName('Relationship')].map((r: any) => [r.getAttribute('Id'), r.getAttribute('Target')]));
    const sheets: any = [];
    for (const sh of wb.getElementsByTagName('sheet')) {
        const target: any = relationships.get(sh.getAttribute('r:id'));
        if (!target)
            continue;
        const path: any = target.startsWith('/') ? target.slice(1) : 'xl/' + target.replace(/^\.\//, '');
        const raw: any = await read(path);
        if (!raw)
            continue;
        const rows: any = [];
        for (const row of xml(raw).getElementsByTagName('row')) {
            const values: any = [];
            for (const cell of row.getElementsByTagName('c')) {
                const letters: any = (cell.getAttribute('r') || 'A1').replace(/\d/g, '');
                let column: any = 0;
                for (const ch of letters)
                    column = column * 26 + ch.charCodeAt(0) - 64;
                let value: any = cell.getElementsByTagName('v')[0]?.textContent || '';
                if (cell.getAttribute('t') === 's')
                    value = strings[Number(value)] || '';
                else if (cell.getAttribute('t') === 'inlineStr')
                    value = [...cell.getElementsByTagName('t')].map((t: any) => t.textContent).join('');
                values[column - 1] = value;
            }
            const rn: any = Number(row.getAttribute('r')) || rows.length + 1;
            if (rn > 100000)
                throw Error('La hoja contiene demasiadas filas. Copia solo las ofertas en un archivo nuevo.');
            while (rows.length < rn - 1)
                rows.push([]);
            rows.push(values);
        }
        sheets.push({ name: sh.getAttribute('name'), rows });
    }
    if (!sheets.length)
        throw Error('No se encontraron hojas legibles en el Excel.');
    return sheets;
}
export { piDelimited, piRowsToRecords, piReadXLSX };
