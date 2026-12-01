// IndexNow ping (Bing, Yandex, Seznam, Naver; Google does not use IndexNow).
// Run it AFTER the site is deployed (the key file and the pages must be live), because search engines fetch the key file.
//
// Usage:
//   node scripts/indexnow.mjs --since 2026-12-01            dry run: list URLs whose sitemap <lastmod> >= date (nothing is sent)
//   node scripts/indexnow.mjs --since 2026-12-01 --submit   send those URLs
//   node scripts/indexnow.mjs https://kegelmorsehero.com/ https://kegelmorsehero.com/articles/ --submit
//   node scripts/indexnow.mjs --all --submit                every URL of the sitemap (batches of 10,000)
// Without --submit the script never contacts the API.
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST = 'kegelmorsehero.com';
const SITE = `https://${HOST}`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const BATCH = 10000;

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const explicitUrls = args.filter((a, i) => /^https?:\/\//.test(a) && args[i - 1] !== '--since');

// The key file is a 32-hex-char .txt file in the site root whose content equals its own name (IndexNow convention).
async function findKey() {
  for (const file of await readdir(root)) {
    const m = file.match(/^([a-f0-9]{32})\.txt$/i);
    if (!m) continue;
    const content = (await readFile(path.join(root, file), 'utf8')).trim();
    if (content === m[1]) return { key: m[1], keyLocation: `${SITE}/${file}` };
  }
  throw new Error('IndexNow key file not found in the site root (expected <32 hex>.txt containing its own name)');
}

async function sitemapEntries() {
  const xml = await readFile(path.join(root, 'sitemap.xml'), 'utf8');
  return [...xml.matchAll(/<url><loc>([^<]+)<\/loc>(?:<lastmod>([^<]+)<\/lastmod>)?/g)].map((m) => ({ url: m[1], lastmod: m[2] || '' }));
}

let urls;
if (explicitUrls.length) {
  urls = explicitUrls;
} else if (flag('--all')) {
  urls = (await sitemapEntries()).map((e) => e.url);
} else if (option('--since')) {
  const since = option('--since');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(since)) throw new Error('--since needs a date like 2026-12-01');
  urls = (await sitemapEntries()).filter((e) => e.lastmod >= since).map((e) => e.url);
} else {
  console.error('Give URLs, --since YYYY-MM-DD or --all (add --submit to really send). See the header of scripts/indexnow.mjs.');
  process.exit(1);
}
urls = [...new Set(urls)];
const foreign = urls.filter((u) => !u.startsWith(`${SITE}/`));
if (foreign.length) throw new Error(`Only ${SITE} URLs can be submitted, got: ${foreign[0]}`);
if (!urls.length) { console.log('No URLs match.'); process.exit(0); }

const { key, keyLocation } = await findKey();
console.log(`IndexNow: ${urls.length} URL(s), key file ${keyLocation}`);
if (!flag('--submit')) {
  console.log(urls.slice(0, 15).join('\n') + (urls.length > 15 ? `\n... and ${urls.length - 15} more` : ''));
  console.log('\nDry run: nothing was sent. Add --submit to POST to ' + ENDPOINT);
  process.exit(0);
}

for (let i = 0; i < urls.length; i += BATCH) {
  const chunk = urls.slice(i, i + BATCH);
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: HOST, key, keyLocation, urlList: chunk })
  });
  // 200 = accepted, 202 = accepted (key validation pending); 4xx = problem with key/URLs
  console.log(`batch ${i / BATCH + 1}: HTTP ${res.status} ${res.statusText} (${chunk.length} URLs)`);
  if (res.status >= 400) { console.error(await res.text().catch(() => '')); process.exitCode = 1; }
}
