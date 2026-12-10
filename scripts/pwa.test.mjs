import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { describe, expect, it } from 'vitest';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');

function createSwHarness() {
  const swCode = fs.readFileSync(path.join(PUBLIC_DIR, 'sw.js'), 'utf8');
  const listeners = new Map();
  const cacheStore = new Map();
  const networkCalls = [];
  const cachePuts = [];

  const cachesApi = {
    async open(name) {
      if (!cacheStore.has(name)) {
        cacheStore.set(name, new Map());
      }
      const bucket = cacheStore.get(name);
      return {
        async addAll(urls) {
          for (const url of urls) {
            const fullUrl = new URL(url, 'https://spendly.app').href;
            bucket.set(fullUrl, new Response(`cached:${url}`, { status: 200 }));
          }
        },
        async match(req) {
          const url = typeof req === 'string' ? new URL(req, 'https://spendly.app').href : req.url;
          return bucket.get(url) ?? undefined;
        },
        async put(req, res) {
          const url = typeof req === 'string' ? new URL(req, 'https://spendly.app').href : req.url;
          cachePuts.push({ cache: name, url });
          bucket.set(url, res);
        },
      };
    },
    async keys() {
      return Array.from(cacheStore.keys());
    },
    async delete(name) {
      return cacheStore.delete(name);
    },
  };

  let networkResponder = async (req) => new Response(`network:${req.url}`, { status: 200 });

  const sandbox = {
    URL,
    Response,
    Request,
    Headers,
    Set,
    Promise,
    caches: cachesApi,
    fetch: async (req) => {
      const requestObj = typeof req === 'string' ? new Request(req) : req;
      networkCalls.push(requestObj.url);
      return networkResponder(requestObj);
    },
    self: null,
  };

  sandbox.self = {
    location: new URL('https://spendly.app/sw.js'),
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    skipWaiting: async () => undefined,
    clients: {
      claim: async () => undefined,
    },
  };

  vm.runInNewContext(swCode, sandbox);

  return {
    listeners,
    cacheStore,
    networkCalls,
    cachePuts,
    setNetworkResponder(fn) {
      networkResponder = fn;
    },
    async triggerInstall() {
      let waitPromise = Promise.resolve();
      listeners.get('install')({
        waitUntil(p) {
          waitPromise = p;
        },
      });
      await waitPromise;
    },
    async triggerActivate() {
      let waitPromise = Promise.resolve();
      listeners.get('activate')({
        waitUntil(p) {
          waitPromise = p;
        },
      });
      await waitPromise;
    },
    async triggerFetch(request) {
      let responded = false;
      let responsePromise = null;
      listeners.get('fetch')({
        request,
        respondWith(p) {
          responded = true;
          responsePromise = p;
        },
      });
      const response = responded ? await responsePromise : null;
      return { responded, response };
    },
  };
}

describe('Spendly PWA manifest, icons, and HTML metadata', () => {
  it('provides a valid installable manifest with Midnight Banking branding and separated icon purposes', () => {
    const raw = fs.readFileSync(path.join(PUBLIC_DIR, 'manifest.webmanifest'), 'utf8');
    const manifest = JSON.parse(raw);

    expect(manifest.name).toBe('Spendly — Personal Finance');
    expect(manifest.short_name).toBe('Spendly');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.background_color).toBe('#0B1420');
    expect(manifest.theme_color).toBe('#0B1420');
    expect(manifest.icons.length).toBeGreaterThanOrEqual(4);

    for (const icon of manifest.icons) {
      expect(icon.purpose).not.toBe('any maskable');
      const iconPath = path.join(PUBLIC_DIR, icon.src.replace(/^\//, ''));
      expect(fs.existsSync(iconPath)).toBe(true);
      const data = fs.readFileSync(iconPath);
      // Verify PNG signature bytes
      expect(Array.from(data.subarray(0, 8))).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    }
  });

  it('links manifest and icons in index.html without adding a custom install button', () => {
    const html = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(html).toContain('rel="apple-touch-icon"');
    expect(html).toContain('viewport-fit=cover');

    // Ensure no custom Install App prompt/button was added across src/
    const srcFiles = fs.readdirSync(path.join(ROOT_DIR, 'src'), { recursive: true });
    for (const file of srcFiles) {
      if (typeof file !== 'string' || !file.endsWith('.tsx')) continue;
      const content = fs.readFileSync(path.join(ROOT_DIR, 'src', file), 'utf8');
      expect(content).not.toContain('beforeinstallprompt');
      expect(content.toLowerCase()).not.toContain('install app');
    }
  });
});

describe('Spendly Service Worker privacy and caching policy', () => {
  it('precaches static shell assets on install and cleans obsolete caches on activate', async () => {
    const sw = createSwHarness();
    await sw.triggerInstall();

    const shellBucket = sw.cacheStore.get('spendly-shell-dev');
    expect(shellBucket).toBeDefined();
    expect(shellBucket.has('https://spendly.app/index.html')).toBe(true);
    expect(shellBucket.has('https://spendly.app/manifest.webmanifest')).toBe(true);

    // Seed an outdated cache and verify activate deletes it
    sw.cacheStore.set('spendly-shell-old', new Map());
    await sw.triggerActivate();
    expect(sw.cacheStore.has('spendly-shell-old')).toBe(false);
    expect(sw.cacheStore.has('spendly-shell-dev')).toBe(true);
  });

  it('never intercepts or caches Supabase REST/Auth endpoints, credentialed requests, or mutations', async () => {
    const sw = createSwHarness();
    await sw.triggerInstall();

    const sensitiveRequests = [
      new Request('https://abcxyz.supabase.co/rest/v1/transactions?select=*', {
        method: 'GET',
        headers: { apikey: 'anon-key', authorization: 'Bearer secret-jwt' },
      }),
      new Request('https://abcxyz.supabase.co/auth/v1/user', {
        method: 'GET',
        headers: { apikey: 'anon-key', authorization: 'Bearer secret-jwt' },
      }),
      new Request('https://abcxyz.supabase.co/auth/v1/token?grant_type=password', {
        method: 'POST',
      }),
      new Request('https://spendly.app/rest/v1/budgets', { method: 'GET' }),
      new Request('https://spendly.app/auth/v1/session', { method: 'GET' }),
      new Request('https://spendly.app/api/private-ledger', { method: 'GET' }),
      new Request('https://spendly.app/transactions', { method: 'POST' }),
      new Request('https://spendly.app/static/config.json', {
        method: 'GET',
        headers: { authorization: 'Bearer token' },
      }),
    ];

    for (const req of sensitiveRequests) {
      const result = await sw.triggerFetch(req);
      expect(result.responded).toBe(false);
    }

    expect(sw.cachePuts).toHaveLength(0);
  });

  it('keeps online navigation network-first without caching HTML and falls back offline to precached shell', async () => {
    const sw = createSwHarness();
    await sw.triggerInstall();

    const onlineNav = new Request('https://spendly.app/reset-password?code=pkce-123');
    Object.defineProperty(onlineNav, 'mode', { value: 'navigate' });

    const onlineResult = await sw.triggerFetch(onlineNav);
    expect(onlineResult.responded).toBe(true);
    expect(await onlineResult.response.text()).toBe(
      'network:https://spendly.app/reset-password?code=pkce-123'
    );
    expect(sw.cachePuts).toHaveLength(0);

    sw.setNetworkResponder(async () => {
      throw new Error('Offline');
    });

    const offlineNav = new Request('https://spendly.app/transactions');
    Object.defineProperty(offlineNav, 'mode', { value: 'navigate' });
    const offlineResult = await sw.triggerFetch(offlineNav);
    expect(offlineResult.responded).toBe(true);
    expect(await offlineResult.response.text()).toBe('cached:/index.html');
  });

  it('serves static /assets/* and /icons/* cache-first and rejects query-string or error caching', async () => {
    const sw = createSwHarness();
    await sw.triggerInstall();

    const assetReq = new Request('https://spendly.app/assets/index-abc123.js');
    const first = await sw.triggerFetch(assetReq);
    expect(first.responded).toBe(true);
    expect(first.response.status).toBe(200);
    expect(sw.cachePuts.some((p) => p.url === 'https://spendly.app/assets/index-abc123.js')).toBe(
      true
    );

    const callsBeforeHit = sw.networkCalls.length;
    const second = await sw.triggerFetch(assetReq);
    expect(second.responded).toBe(true);
    expect(sw.networkCalls.length).toBe(callsBeforeHit);

    // Query-string asset should not be cached by static handler
    const queryAsset = new Request('https://spendly.app/assets/export.json?token=abc');
    const queryResult = await sw.triggerFetch(queryAsset);
    expect(queryResult.responded).toBe(false);

    // Failed responses (404/500) must never be cached
    const putsBeforeError = sw.cachePuts.length;
    sw.setNetworkResponder(async () => new Response('Not Found', { status: 404 }));
    const missingAsset = new Request('https://spendly.app/assets/missing.js');
    const missingResult = await sw.triggerFetch(missingAsset);
    expect(missingResult.responded).toBe(true);
    expect(missingResult.response.status).toBe(404);
    expect(sw.cachePuts.length).toBe(putsBeforeError);
  });
});
