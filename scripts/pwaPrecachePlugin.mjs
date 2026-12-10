import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

function collectDistFiles(dirPath, baseDir) {
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const results = [];

  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectDistFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      const rel = `/${path.relative(baseDir, fullPath).replace(/\\/g, '/')}`;
      results.push(rel);
    }
  }
  return results;
}

export function spendlyPwaPrecachePlugin() {
  let outDir = 'dist';

  return {
    name: 'spendly-pwa-precache',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const swPath = path.join(outDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const allFiles = collectDistFiles(outDir, outDir);
      const staticFiles = allFiles
        .filter(
          (file) =>
            file === '/index.html' ||
            file === '/manifest.webmanifest' ||
            file.startsWith('/assets/') ||
            file.startsWith('/icons/')
        )
        .sort();

      const precacheAssets = Array.from(new Set(['/', ...staticFiles]));
      const hash = crypto.createHash('sha256');
      for (const file of staticFiles) {
        const diskPath = path.join(outDir, file.slice(1));
        hash.update(file);
        hash.update(fs.readFileSync(diskPath));
      }
      const cacheVersion = `spendly-shell-${hash.digest('hex').slice(0, 12)}`;

      const swSource = fs.readFileSync(swPath, 'utf8');
      const updated = swSource
        .replace(
          /const CACHE_VERSION = '[^']*';/,
          `const CACHE_VERSION = '${cacheVersion}';`
        )
        .replace(
          /const PRECACHE_ASSETS = \[[\s\S]*?\];/,
          `const PRECACHE_ASSETS = ${JSON.stringify(precacheAssets, null, 2)};`
        );

      fs.writeFileSync(swPath, updated, 'utf8');
    },
  };
}
