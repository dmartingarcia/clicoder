import { readFile } from 'node:fs/promises';

const CDN = 'https://cdn.tailwindcss.com/';
const LOCAL = new URL('../../out/tailwind-cdn.js', import.meta.url);
const cache = new Map();

const servir = async (route) => {
  const url = route.request().url();
  try {
    if (!cache.has(url)) {
      const r = await fetch(url);
      cache.set(url, {
        status: r.status,
        headers: { 'content-type': r.headers.get('content-type') ?? 'application/javascript' },
        body: Buffer.from(await r.arrayBuffer()),
      });
    }
    await route.fulfill(cache.get(url));
  } catch {
    await route.abort();
  }
};

export default async (v, lib, args = {}, ctx = {}) => {
  const { page } = v;
  const base = args.url ?? process.env.BACKEND_URL ?? 'http://localhost:4000';
  switch (args.accion) {
    case 'preparar':
      await page.route(`${CDN}**`, servir);
      await fetch(CDN).then(async (r) => cache.set(CDN, {
        status: r.status,
        headers: { 'content-type': r.headers.get('content-type') ?? 'application/javascript' },
        body: Buffer.from(await r.arrayBuffer()),
      })).catch(async () => {
        const body = await readFile(LOCAL).catch(() => null);
        if (body) cache.set(CDN, { status: 200, headers: { 'content-type': 'application/javascript' }, body });
      });
      return;
    case 'entrar': {
      const ctxo = await page.context().browser().newContext({ viewport: { width: 1920, height: 1080 } });
      const p = await ctxo.newPage();
      await p.route(`${CDN}**`, servir);
      await p.goto(`${base}/admin/login`, { waitUntil: 'load' });
      await p.locator('input[name="session[email]"]').fill(process.env.DEMO_EMAIL);
      await p.locator('input[name="session[password]"]').fill(process.env.DEMO_PASSWORD);
      await p.locator('button[type="submit"]').click();
      await p.waitForURL('**/admin/**', { timeout: 30000 });
      await page.context().addCookies(await ctxo.cookies());
      await page.addInitScript(() => {
        if (!location.pathname.startsWith('/admin')) return;
        const st = document.createElement('style');
        st.textContent = 'html{opacity:0!important}';
        document.documentElement.appendChild(st);
        const quitar = () => setTimeout(() => st.remove(), 250);
        const o = new MutationObserver(() => {
          if (document.querySelector('.phx-connected')) { o.disconnect(); quitar(); }
        });
        o.observe(document, { childList: true, subtree: true, attributes: true });
        setTimeout(() => { o.disconnect(); st.remove(); }, 8000);
      });
      await ctxo.close();
      return;
    }
    case 'rellenar_login':
      await page.locator('input[type="email"]').fill(ctx.vars.email);
      await page.locator('input[type="password"]').fill(ctx.vars.password);
      return;
    case 'resumidor': {
      const ctxo = await page.context().browser().newContext({ viewport: { width: 1920, height: 1080 } });
      const p = await ctxo.newPage();
      await p.route(`${CDN}**`, servir);
      await p.goto(`${base}/admin/login`, { waitUntil: 'load' });
      await p.locator('input[name="session[email]"]').fill(process.env.DEMO_EMAIL);
      await p.locator('input[name="session[password]"]').fill(process.env.DEMO_PASSWORD);
      await p.locator('button[type="submit"]').click();
      await p.waitForURL('**/admin/**', { timeout: 30000 });
      await p.goto(`${base}/admin/settings`, { waitUntil: 'load' });
      await p.waitForSelector('.phx-connected', { timeout: 30000 });
      await p.locator('label:has(input[name="model"][value="gemma4"])').click();
      await p.locator('label:has(input[name="mode"][value="summary"])').click();
      await p.locator('button:has-text("Aplicar y recargar modelo")').click();
      await p.locator('text=Summarizer recargado correctamente').waitFor({ timeout: 90000 });
      await ctxo.close();
      return;
    }
    case 'informe_previo': {
      const ctxo = await page.context().browser().newContext({ viewport: { width: 1920, height: 1080 }, locale: 'es-ES' });
      await ctxo.addInitScript(() => {
        try { localStorage.setItem('cie10_locale', 'es'); } catch {}
      });
      const p = await ctxo.newPage();
      p.setDefaultTimeout(60000);
      await p.goto(`${v.base}/app`, { waitUntil: 'load' });
      await p.locator('input[type="email"]').fill(ctx.vars.email);
      await p.locator('input[type="password"]').fill(ctx.vars.password);
      await p.locator('button[type="submit"]').click();
      await p.getByRole('button', { name: /cerrar sesión/i }).waitFor();
      await p.getByRole('button', { name: /nuevo análisis/i }).first().click();
      await p.locator('[placeholder*="informe" i]').fill(ctx.vars.informe_previo);
      await p.getByRole('button', { name: /analizar/i }).click();
      await p.getByRole('button', { name: /^validar/i }).first().waitFor({ timeout: 120000 });
      await p.waitForTimeout(1500);
      await ctxo.close();
      return;
    }
    case 'ocultar_correos':
      await page.addStyleTag({ content: 'td:nth-child(2),th:nth-child(2){filter:blur(7px)}tbody tr:nth-child(n+6){display:none}' });
      return;
    default:
      throw new Error(`admin.mjs: acción desconocida "${args.accion}"`);
  }
};
