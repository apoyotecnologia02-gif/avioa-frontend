// Prueba local del módulo real con datos sintéticos. No utiliza una API de producción.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { createHmac } = require('node:crypto');
const { spawn } = require('node:child_process');
const { chromium } = require('playwright');

const root = path.resolve(__dirname, '../..');
const output = process.env.FLIGHT_BLOCKINGS_TEST_OUTPUT || path.join(os.tmpdir(), 'avioa-flight-blockings-dates');
const base = process.env.FLIGHT_BLOCKINGS_BASE_URL || 'http://127.0.0.1:3381';
assert.ok(['127.0.0.1', 'localhost'].includes(new URL(base).hostname), 'El ejecutor solo admite un servidor local.');
fs.mkdirSync(output, { recursive: true });

const user = { id: 'dates-fixture', userId: 'dates-fixture', name: 'Prueba de fechas', email: 'fixture@example.invalid', role: 'ADMIN', area: 'COMERCIAL', modulePermissions: [], twoFactorEnabled: false };
const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
const unsigned = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ userId: user.userId, role: user.role, modulePermissions: [], exp: Math.floor(Date.now() / 1000) + 3600 })}`;
const token = `${unsigned}.${createHmac('sha256', 'flight-blockings-local-fixture-only').update(unsigned).digest('base64url')}`;

const block = (code, departDate, returnDate, destination, capacity, sold) => ({
  id: code, code, title: destination === 'PUJ' ? 'Punta Cana' : destination === 'ADZ' ? 'San Andrés' : 'Cartagena',
  departDate, returnDate, origin: 'MDE', destination, flight: '', departTime: '09:08', returnTime: '13:40',
  capacity, sold, netSold: sold, available: capacity - sold, oversold: false, inventoryUnresolved: 0,
  source: 'manual', aliases: [], notes: '', revision: 1, unresolved: 0, reservations: 0,
  paidAt: null, paidBy: null, namesAt: null, namesBy: null, namesComplete: false,
  paymentDue: '2026-12-22', namesDue: '2026-12-31', paymentAlert: false, namesAlert: false, signature: '[]',
  drive: { inventoryMode: 'total', available: capacity, price: 1100000, at: '2026-12-22T12:00:00Z', prior: {} },
});
const board = {
  admin: true, edit: true, today: '2026-12-22', blocks: [
    block('PAST01', '2026-12-20', '2026-12-23', 'PUJ', 4, 0),
    block('TEST01', '2026-12-25', '2026-12-28', 'PUJ', 6, 6),
    block('TEST02', '2026-12-31', '2027-01-03', 'ADZ', 2, 2),
    block('TEST03', '2027-01-01', '2027-01-04', 'PUJ', 1, 0),
    block('TEST04', '2027-01-15', '2027-01-17', 'CTG', 10, 4),
    block('TEST05', '2027-01-31', '2027-02-02', 'PUJ', 4, 0),
    block('TEST06', '2027-02-01', '2027-02-04', 'PUJ', 9, 9),
  ], services: [], unmatched: [], references: [], alerts: [], files: [], events: [],
  drive: { checkedAt: '2026-12-22T12:00:00Z', source: 'Fixture local', error: null },
  sync: { configured: false, pending: false, lastSuccess: null, error: null },
};
const results = [];
const errors = [];
let writes = 0;
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

(async () => {
  let server, browser;
  const log = fs.openSync(path.join(output, 'next.log'), 'w');
  try {
    if (!process.env.FLIGHT_BLOCKINGS_BASE_URL) {
      server = spawn(process.execPath, [path.join(root, 'node_modules/next/dist/bin/next'), 'start', '-H', '127.0.0.1', '-p', '3381'], {
        cwd: root, env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' }, stdio: ['ignore', log, log],
      });
    }
    let ready = false;
    for (let n = 0; n < 100; n++) {
      try { if ((await fetch(base + '/login')).status < 500) { ready = true; break; } } catch {}
      await wait(200);
    }
    assert.ok(ready, 'No inició el frontend local. Ejecuta npm run build antes de esta prueba.');
    browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_PATH || undefined, args: ['--no-sandbox', '--disable-dev-shm-usage'] });

    async function client(mobile = false) {
      const context = await browser.newContext({
        viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 1000 },
        locale: mobile ? 'en-US' : 'es-CO', timezoneId: mobile ? 'Pacific/Auckland' : 'America/Bogota',
      });
      await context.addCookies([{ name: 'portal_access_token', value: token, url: base }]);
      await context.addInitScript(({ token, user }) => {
        localStorage.setItem('portal_access_token', token);
        localStorage.setItem('portal_user', JSON.stringify(user));
      }, { token, user });
      await context.routeWebSocket('**/*', socket => socket.close());
      await context.route('**/*', async route => {
        const request = route.request(), url = new URL(request.url());
        if (!['127.0.0.1', 'localhost'].includes(url.hostname)) return route.abort();
        if (url.pathname.startsWith('/api/')) {
          if (url.pathname.startsWith('/api/flight-blockings') && request.method() !== 'GET') writes++;
          const data = url.pathname === '/api/flight-blockings' ? board : /\/(me|profile)$/.test(url.pathname) ? user : [];
          return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(data) });
        }
        return route.continue();
      });
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      await page.goto(base + '/comercial/FlightBlocking');
      await page.getByRole('heading', { name: 'Bloqueos JetSMART' }).waitFor();
      await page.locator('[data-slot="card"]').filter({ hasText: 'TEST03' }).waitFor();
      return { page, context };
    }
    const cards = page => page.locator('[data-slot="card"]').filter({ has: page.locator('[data-slot="badge"]') });
    async function codes(page) {
      return cards(page).locator('[data-slot="badge"]').filter({ hasText: /^(TEST|PAST)\d+$/ }).allTextContents();
    }
    async function selectDate(page, label, year, month, day) {
      await page.getByRole('button', { name: new RegExp('^' + label + ':') }).click();
      await page.getByRole('combobox', { name: 'Año', exact: true }).selectOption(String(year));
      await page.getByRole('combobox', { name: 'Mes', exact: true }).selectOption(String(month - 1));
      const dataDay = await page.evaluate(([y, m, d]) => new Date(y, m - 1, d).toLocaleDateString(), [year, month, day]);
      await page.locator('[data-slot="calendar"] button[data-day="' + dataDay + '"]').click();
      await page.locator('[data-slot="calendar"]').waitFor({ state: 'hidden' });
    }
    async function check(name, fn) {
      await fn(); results.push({ name, status: 'passed' }); console.log('OK: ' + name);
    }

    const desktop = await client();
    const page = desktop.page;
    await check('formato dd/mm/aaaa y vista inicial conservada', async () => {
      assert.deepEqual(await codes(page), ['TEST01', 'TEST02', 'TEST03', 'TEST04', 'TEST05', 'TEST06']);
      const card = cards(page).filter({ hasText: 'TEST03' });
      assert.ok((await card.innerText()).includes('01/01/2027'));
      assert.ok((await card.innerText()).includes('04/01/2027'));
      assert.equal(await page.getByRole('button', { name: 'Limpiar fechas' }).isDisabled(), true);
    });
    await check('rango inclusivo de salida, año nuevo y límite superior', async () => {
      await selectDate(page, 'Salida desde', 2027, 1, 1);
      assert.deepEqual(await codes(page), ['TEST03', 'TEST04', 'TEST05', 'TEST06']);
      await selectDate(page, 'Salida hasta', 2027, 1, 31);
      assert.deepEqual(await codes(page), ['TEST03', 'TEST04', 'TEST05']);
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(output, 'desktop.png'), fullPage: true });
    });
    await check('combinación con destino, noches y búsqueda; limpiar fechas conserva los demás filtros', async () => {
      await page.getByRole('combobox').first().click();
      await page.getByRole('option', { name: 'Punta Cana', exact: true }).click();
      assert.deepEqual(await codes(page), ['TEST03', 'TEST05']);
      await page.getByRole('combobox').nth(1).click();
      await page.getByRole('option', { name: '3 noches', exact: true }).click();
      assert.deepEqual(await codes(page), ['TEST03']);
      await page.getByPlaceholder('Buscar código, destino...').fill('TEST03');
      await page.getByRole('button', { name: 'Limpiar fechas' }).click();
      assert.deepEqual(await codes(page), ['TEST03']);
      await page.getByPlaceholder('Buscar código, destino...').fill('');
      assert.deepEqual(await codes(page), ['TEST01', 'TEST03', 'TEST06']);
    });
    await desktop.context.close();

    const mobile = await client(true);
    await check('móvil e idioma inglés: el calendario mantiene el día y el formato español', async () => {
      await selectDate(mobile.page, 'Salida desde', 2027, 1, 1);
      await selectDate(mobile.page, 'Salida hasta', 2027, 1, 1);
      assert.deepEqual(await codes(mobile.page), ['TEST03']);
      assert.equal(await mobile.page.getByRole('button', { name: 'Salida desde: 01/01/2027', exact: true }).count(), 1);
      assert.ok((await cards(mobile.page).filter({ hasText: 'TEST03' }).innerText()).includes('01/01/2027'));
      assert.ok(await mobile.page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'El filtro no debe provocar desbordamiento horizontal.');
      await mobile.page.evaluate(() => window.scrollTo(0, 0));
      await mobile.page.screenshot({ path: path.join(output, 'mobile.png'), fullPage: true });
    });
    await check('rango invertido muestra un aviso y se puede limpiar', async () => {
      await selectDate(mobile.page, 'Salida desde', 2027, 1, 31);
      await mobile.page.getByRole('alert').filter({ hasText: 'La fecha de salida desde' }).waitFor();
      assert.deepEqual(await codes(mobile.page), []);
      await mobile.page.getByRole('button', { name: 'Limpiar fechas' }).click();
      assert.deepEqual(await codes(mobile.page), ['TEST01', 'TEST02', 'TEST03', 'TEST04', 'TEST05', 'TEST06']);
    });
    await mobile.context.close();
    assert.equal(writes, 0, 'El filtro no debe escribir en la API.');
    assert.deepEqual(errors, [], 'Errores no controlados en el navegador.');
  } finally {
    if (browser) await browser.close();
    if (server) { server.kill('SIGTERM'); await new Promise(resolve => server.once('exit', resolve)); }
    fs.closeSync(log);
    fs.writeFileSync(path.join(output, 'results.json'), JSON.stringify({ results, pageErrors: errors, apiWrites: writes }, null, 2));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
