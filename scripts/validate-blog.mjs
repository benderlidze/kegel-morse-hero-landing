import { readFile, readdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPublished, TODAY } from './lib/publish.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = path.join(root, 'content', 'articles');
const errors = [];
const allFiles = (await readdir(contentDir)).filter((file) => /^\d{2}-.*\.md$/.test(file)).sort();
// Date gate (scripts/lib/publish.mjs): scheduled articles must NOT exist in the build output; the rest are validated as usual.
const files = [];
const scheduled = [];
for (const file of allFiles) {
  const markdown = await readFile(path.join(contentDir, file), 'utf8');
  const data = { publish_date: markdown.match(/^publish_date:\s*["']?([^"'\r\n]+)/m)?.[1] };
  (isPublished(data) ? files : scheduled).push(file);
}
for (const file of scheduled) {
  const markdown = await readFile(path.join(contentDir, file), 'utf8');
  const slug = markdown.match(/^slug:\s*["']?\/articles\/([^"'\r\n]+)/m)?.[1]?.replace(/\/$/, '');
  for (const dir of ['articles', 'blog']) {
    try { await access(path.join(root, dir, slug, 'index.html')); errors.push(`${file}: scheduled for later but /${dir}/${slug}/ was built`); } catch {}
  }
}

const resolveInternal = (href) => {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean || clean === '/') return path.join(root, 'index.html');
  const relative = clean.replace(/^\//, '');
  if (path.extname(relative)) return path.join(root, relative);
  return path.join(root, relative, 'index.html');
};

for (const file of files) {
  const markdown = await readFile(path.join(contentDir, file), 'utf8');
  const slug = markdown.match(/^slug:\s*["']?\/articles\/([^"'\r\n]+)/m)?.[1]?.replace(/\/$/, '');
  if (!slug) { errors.push(`${file}: missing slug`); continue; }
  const categorySlug = markdown.match(/^category_slug:\s*["']?([^"'\r\n]+)/m)?.[1];
  if (!categorySlug) errors.push(`${file}: missing category_slug`);
  const outputPath = path.join(root, 'articles', slug, 'index.html');
  let html;
  try { html = await readFile(outputPath, 'utf8'); } catch { errors.push(`${file}: missing generated page`); continue; }

  const check = (condition, message) => { if (!condition) errors.push(`${file}: ${message}`); };
  check((html.match(/<h1\b/g) || []).length === 1, 'must contain exactly one H1');
  check(/<meta name="description" content="[^"]+">/.test(html), 'missing meta description');
  check(new RegExp(`<link rel="canonical" href="https://kegelmorsehero\\.com/articles/${slug}/">`).test(html), 'canonical mismatch');
  const reviewedDate = markdown.match(/^last_reviewed:\s*["']?([^"'\r\n]+)/m)?.[1];
  check(reviewedDate && html.includes(`<time datetime="${reviewedDate}">`), 'missing visible reviewed date');
  check(/rel="author"/.test(html), 'missing author link');
  check(/id="sources(?:-and-listings)?"/.test(html), 'missing sources heading');
  check(/not medical advice/i.test(html), 'missing visible medical disclaimer');
  check(/class="article-cover"/.test(html), 'missing article cover image');
  const articleBody = html.match(/<article class="article-body">([\s\S]*?)<\/article>/)?.[1] || '';
  check((markdown.match(/^#{2,3}\s+/gm) || []).length === (articleBody.match(/<h[23]\b/g) || []).length, 'heading count changed during rendering');
  check((markdown.match(/^\|.+\|\r?$/gm) || []).length === 0 || html.includes('<table>'), 'table was not rendered');
  check(!html.includes('nofollow'), 'editorial links must not use nofollow');
  check(!html.includes('[['), 'raw malformed Markdown remains');

  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  check(scripts.length === 1, 'expected one JSON-LD block');
  for (const script of scripts) {
    try {
      const data = JSON.parse(script[1]);
      const types = data['@graph']?.map((item) => item['@type']) || [];
      check(types.includes('Article'), 'JSON-LD missing Article');
      check(types.includes('BreadcrumbList'), 'JSON-LD missing BreadcrumbList');
    } catch { errors.push(`${file}: invalid JSON-LD`); }
  }

  for (const match of html.matchAll(/href="(\/[^"#]*)"/g)) {
    try { await access(resolveInternal(match[1])); } catch { errors.push(`${file}: unresolved internal link ${match[1]}`); }
  }

  // Legacy /blog/<slug>/ must still resolve and redirect forward to the new location.
  try {
    const legacy = await readFile(path.join(root, 'blog', slug, 'index.html'), 'utf8');
    check(legacy.includes(`url=/articles/${slug}/`), `legacy /blog/${slug}/ does not redirect to /articles/${slug}/`);
  } catch { errors.push(`${file}: missing legacy /blog/${slug}/ redirect page`); }
}

const sitemap = await readFile(path.join(root, 'sitemap.xml'), 'utf8');
const llmsText = (await readFile(path.join(root, 'llms.txt'), 'utf8')) + (await readFile(path.join(root, 'llms-full.txt'), 'utf8'));
for (const file of files) {
  const markdown = await readFile(path.join(contentDir, file), 'utf8');
  const canonical = markdown.match(/^canonical:\s*["']?([^"'\r\n]+)/m)?.[1];
  if (!sitemap.includes(`<loc>${canonical}</loc>`)) errors.push(`${file}: absent from sitemap`);
}

for (const file of scheduled) {
  const canonical = (await readFile(path.join(contentDir, file), 'utf8')).match(/^canonical:\s*["']?([^"'\r\n]+)/m)?.[1];
  if (canonical && (sitemap.includes(canonical) || llmsText.includes(canonical))) errors.push(`${file}: scheduled for later but listed in sitemap.xml or llms.txt`);
}

try {
  const blogIndex = await readFile(path.join(root, 'blog', 'index.html'), 'utf8');
  if (!blogIndex.includes('url=/articles/')) errors.push('/blog/ index does not redirect to /articles/');
} catch { errors.push('missing /blog/ redirect index'); }

const pe = await readFile(path.join(root, 'articles', 'do-kegels-help-premature-ejaculation', 'index.html'), 'utf8');
if (!pe.includes('apps.apple.com') || !pe.includes('article-cta')) errors.push('Premature-ejaculation article is missing the app promotion block');

if (files.length < 10) errors.push(`expected at least 10 Markdown files, found ${files.length}`);
if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`Publication date ${TODAY}: ${scheduled.length} scheduled articles correctly absent.`);
  console.log(`Validated ${files.length} article pages: metadata, categories, headings, sources, disclaimers, internal links, legacy redirects, sitemap, and JSON-LD.`);
}
