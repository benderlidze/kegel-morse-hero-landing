// Single source of truth for localized URLs. Used by build-blog.mjs (hreflang on English pages + sitemap),
// build-ru.mjs and build-i18n.mjs (hreflang + language switcher on localized pages).
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isPublished } from '../lib/publish.mjs';
import { data as workoutsData, PUBLISH as WORKOUTS_PUBLISHED, loadTr as loadWorkoutsTr, programPath, exercisePath, hubPath } from '../lib/workouts-data.mjs';

export const site = 'https://kegelmorsehero.com';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

export const LANGS = {
  ru: { name: 'Русский', locale: 'ru-RU', og: 'ru_RU' },
  pl: { name: 'Polski', locale: 'pl-PL', og: 'pl_PL' },
  de: { name: 'Deutsch', locale: 'de-DE', og: 'de_DE' },
  es: { name: 'Español', locale: 'es-ES', og: 'es_ES' },
  fr: { name: 'Français', locale: 'fr-FR', og: 'fr_FR' },
  uk: { name: 'Українська', locale: 'uk-UA', og: 'uk_UA' }
};

// Localized slug of the hand-built translation of "how many kegels a day" (ASCII, primary keyword first).
export const ARTICLE_SLUGS = {
  ru: 'uprazhneniya-kegelya-muzhchinam-skolko-v-den',
  pl: 'cwiczenia-kegla-dla-mezczyzn-ile-razy-dziennie',
  de: 'kegel-uebungen-fuer-maenner-wie-oft-taeglich',
  es: 'ejercicios-de-kegel-para-hombres-cuantas-veces-al-dia',
  fr: 'exercices-de-kegel-homme-combien-par-jour',
  uk: 'vpravy-kegelya-dlya-cholovikiv-skilky-raziv-na-den'
};

export const EN_ARTICLE = '/articles/how-many-kegels-a-day-for-men/';
export const HAND_BUILT_ARTICLE = 'how-many-kegels-a-day-for-men';

const frontMatter = (file) => {
  const text = readFileSync(file, 'utf8').replace(/^﻿/, '').replace(/\r\n/g, '\n');
  const match = text.match(/^---\n([\s\S]*?)\n---/);
  const data = {};
  for (const line of (match ? match[1] : '').split('\n')) {
    const field = line.match(/^([a-z_]+):\s*(.*)$/);
    if (field) data[field[1]] = field[2].trim().replace(/^["']|["']$/g, '');
  }
  return data;
};

// English source articles in order (content/articles/NN-*.md).
// Only articles that are already published (publish_date <= today, see lib/publish.mjs); scheduled ones are not built yet.
export const EN_ARTICLES = readdirSync(path.join(root, 'content', 'articles')).filter((f) => /^\d{2}-.*\.md$/.test(f)).sort().map((file) => {
  const data = frontMatter(path.join(root, 'content', 'articles', file));
  return { ...data, file, slug: data.slug.replace(/^\/articles\//, '').replace(/\/$/, '') };
}).filter(isPublished);

// Translated markdown articles: content/i18n/<lang>/*.md with front matter "en: <english slug>" and "slug: <localized slug>".
export const MD_TRANSLATIONS = {}; // enSlug -> { lang: { slug, file } }
for (const lang of Object.keys(LANGS)) {
  const dir = path.join(root, 'content', 'i18n', lang);
  if (!existsSync(dir)) continue;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
    const data = frontMatter(path.join(dir, file));
    if (!data.en || !data.slug) continue;
    (MD_TRANSLATIONS[data.en] ||= {})[lang] = { slug: data.slug, file: path.join(dir, file) };
  }
}
// Local-only articles (front matter `localization: "local-only"`, no `en:`): written for one language only, no English source,
// no hreflang alternates. Built by build-i18n.mjs into /<lang>/articles/<slug>/ and listed in that language's hub and the sitemap.
export const LOCAL_ARTICLES = {}; // lang -> [{ slug, file, ...front matter }]
for (const lang of Object.keys(LANGS)) {
  const dir = path.join(root, 'content', 'i18n', lang);
  if (!existsSync(dir)) continue;
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.md')).sort()) {
    const data = frontMatter(path.join(dir, file));
    if (data.localization !== 'local-only' || data.en || !data.slug) continue;
    if (!isPublished(data)) continue;
    (LOCAL_ARTICLES[lang] ||= []).push({ ...data, file: path.join(dir, file) });
  }
}
// Brand entity for JSON-LD: one Organization (#org) and one Person author (#author), referenced by @id from every article.
export const ORG_ID = `${site}/#org`;
export const PERSON_ID = `${site}/#author`;
export const AUTHOR_NAME = 'Sergei Prostokishyn';
export const ORG_SAME_AS = [
  'https://apps.apple.com/us/app/kegel-morse-hero-pelvic-floor/id6761460873',
  'https://play.google.com/store/apps/details?id=com.serhii.KegelMorseHero',
  'https://www.tiktok.com/@kegelmorsehero',
  'https://www.threads.com/@kegel_morse_hero_app',
  'https://bsky.app/profile/kegelmorsehero.com',
  'https://kegelmorsehero.tumblr.com/'
]; // no YouTube channel URL is known yet: add it here when the channel exists (never a placeholder)
// The publisher is the studio "KMH Apps" (visible in the footer as "© 2026 KMH Apps" and on /about/); the product keeps the name Kegel Morse Hero.
export const STUDIO_NAME = 'KMH Apps';
export const ORG_NODE = { '@type': 'Organization', '@id': ORG_ID, name: 'Kegel Morse Hero', alternateName: [STUDIO_NAME], url: `${site}/`, logo: { '@type': 'ImageObject', url: `${site}/assets/logo.png`, width: 300, height: 300 }, founder: { '@id': PERSON_ID }, sameAs: ORG_SAME_AS };
export const PERSON_NODE = { '@type': 'Person', '@id': PERSON_ID, name: AUTHOR_NAME, url: `${site}/about/`, jobTitle: 'Independent iOS developer', worksFor: { '@id': ORG_ID }, sameAs: ['https://x.com/SergiuszBuilds', 'https://www.threads.com/@sergio_mrpl'] };

// Key guides linked from every home page (EN + translations). Home links are the strongest crawl signal we control.
export const HOME_GUIDES = ['kegel-exercises-to-last-longer-in-bed', 'increase-male-sensitivity', 'reverse-kegels-for-men', 'do-kegels-help-premature-ejaculation', 'kegels-erectile-dysfunction', 'kegels-after-prostate-surgery', 'dribbling-after-peeing-men', 'how-many-kegels-a-day-for-men', 'best-kegel-apps-for-men', 'am-i-doing-kegels-wrong'];

// Localized [{ href, title }] for HOME_GUIDES. The hand-built article has no Markdown file, so its title is passed in.
export function homeGuideLinks(code, handBuiltTitle) {
  return HOME_GUIDES.map((enSlug) => {
    if (enSlug === HAND_BUILT_ARTICLE) return { href: `/${code}/articles/${ARTICLE_SLUGS[code]}/`, title: handBuiltTitle };
    const t = MD_TRANSLATIONS[enSlug]?.[code];
    if (!t) return null;
    const title = readFileSync(t.file, 'utf8').match(/^#\s+(.+)$/m)?.[1]?.trim() || frontMatter(t.file).meta_title;
    return { href: `/${code}/articles/${t.slug}/`, title };
  }).filter(Boolean);
}

// Articles merged into a stronger page (2026-11-22): sources were removed; build-blog.mjs writes redirect pages
// (meta refresh + canonical + noindex) from the old EN, /blog/ and localized URLs to the target article.
export const MERGED_ARTICLES = {
  'how-long-do-kegels-take-to-work-men': {
    to: 'how-long-do-kegels-take-to-work-for-men',
    old: { de: 'wann-wirken-kegel-uebungen-zeitplan-8-wochen', es: 'cuando-empiezan-a-funcionar-los-kegel-8-semanas', fr: 'quand-les-kegel-commencent-a-fonctionner-8-semaines', pl: 'kiedy-cwiczenia-kegla-zaczynaja-dzialac-8-tygodni', ru: 'kogda-nachinayut-rabotat-uprazhneniya-kegelya-8-nedel', uk: 'koly-pochynayut-pratsiuvaty-vpravy-kegelya-8-tyzhniv' }
  },
  'how-to-remember-to-do-kegels': {
    to: 'how-to-remember-to-do-kegels-every-day',
    old: { de: 'kegel-uebungen-nicht-vergessen-7-tricks', es: 'como-acordarte-de-hacer-kegel-7-trucos', fr: 'penser-a-ses-kegel-7-astuces', pl: 'jak-pamietac-o-cwiczeniach-kegla-7-trikow', ru: 'kak-ne-zabyvat-delat-uprazhneniya-kegelya-7-priemov', uk: 'yak-ne-zabuvaty-vpravy-kegelya-7-pryyomiv' }
  }
};

export const localizedSlug = (enSlug, lang) => (enSlug === HAND_BUILT_ARTICLE ? ARTICLE_SLUGS[lang] : MD_TRANSLATIONS[enSlug]?.[lang]?.slug);

// English path -> function(lang) returning the localized path (or undefined when that language has no version).
const PAGES = {
  '/': (l) => `/${l}/`,
  '/articles/': (l) => `/${l}/articles/`,
  '/about/': (l) => `/${l}/about/`,
  '/editorial-policy/': (l) => `/${l}/editorial-policy/`,
  '/medical-disclaimer/': (l) => `/${l}/medical-disclaimer/`,
  '/features.html': (l) => `/${l}/features/`,
  '/how-to-use.html': (l) => `/${l}/how-to-use/`,
  '/faq.html': (l) => `/${l}/faq/`,
  '/privacy.html': (l) => `/${l}/privacy/`
};
for (const article of EN_ARTICLES) {
  PAGES[`/articles/${article.slug}/`] = (l) => (localizedSlug(article.slug, l) ? `/${l}/articles/${localizedSlug(article.slug, l)}/` : undefined);
}

// /workouts/ section: a language has pages only when content/workouts/i18n/<lang>.json exists (and the section is published).
if (WORKOUTS_PUBLISHED) {
  const has = (l) => !!loadWorkoutsTr(l);
  PAGES['/workouts/'] = (l) => (has(l) ? hubPath(l) : undefined);
  for (const p of workoutsData.programs) PAGES[`/workouts/${p.slug}/`] = (l) => (has(l) ? programPath(l, p.slug) : undefined);
  for (const id of Object.keys(workoutsData.exercises)) PAGES[exercisePath('en', id)] = (l) => (has(l) ? exercisePath(l, id) : undefined);
}

export const alternatesFor = (enPath) => {
  if (!PAGES[enPath]) return null;
  const entries = Object.keys(LANGS).map((l) => [l, PAGES[enPath](l)]).filter(([, href]) => href);
  return entries.length ? Object.fromEntries(entries) : null;
};

export const hreflangTags = (enPath) => {
  const alt = alternatesFor(enPath);
  if (!alt) return '';
  return `<link rel="alternate" hreflang="en" href="${site}${enPath}">`
    + Object.entries(alt).map(([l, p]) => `<link rel="alternate" hreflang="${l}" href="${site}${p}">`).join('')
    + `<link rel="alternate" hreflang="x-default" href="${site}${enPath}">`;
};

// Footer language switcher for a localized page: links to the same page in every other language.
export const langRow = (enPath, current) => {
  const alt = alternatesFor(enPath) || {};
  const items = [['en', 'English', enPath], ...Object.entries(LANGS).map(([l, v]) => [l, v.name, alt[l]])]
    .filter(([l, , href]) => l !== current && href);
  return `<p class="lang-row" style="display:flex;flex-wrap:wrap;gap:.35rem .9rem;margin:.6rem 0 0;font-size:.85rem">${items.map(([l, name, href]) => `<a href="${href}" hreflang="${l}" lang="${l}">${name}</a>`).join('')}</p>`;
};

export const localizedPaths = () => [...Object.keys(LANGS).flatMap((l) => Object.values(PAGES).map((f) => f(l))).filter(Boolean),
  ...Object.entries(LOCAL_ARTICLES).flatMap(([l, list]) => list.map((a) => `/${l}/articles/${a.slug}/`))];

// Header language dropdown. No per-page plumbing: a tiny script builds the list from the page's own hreflang <link> tags,
// so every page links to the same page in the other languages. Without JS it degrades to a link to /languages/.
export const LANG_MENU = `<details class="lang-menu"><summary aria-label="Language">🌐 <span data-lang-current>EN</span></summary><div class="lang-menu-list" data-lang-menu><a href="/languages/">All languages</a></div></details><script>(function(){var box=document.querySelector('[data-lang-menu]');if(!box)return;var names={en:'English',ru:'Русский',pl:'Polski',de:'Deutsch',es:'Español',fr:'Français',uk:'Українська'};var cur=(document.documentElement.lang||'en').slice(0,2);var cs=document.querySelector('[data-lang-current]');if(cs)cs.textContent=cur.toUpperCase();var list=[].slice.call(document.querySelectorAll('link[rel=alternate][hreflang]')).filter(function(l){return names[l.getAttribute('hreflang')]}).map(function(l){return{l:l.getAttribute('hreflang'),h:l.getAttribute('href').replace(/^https?:\\/\\/[^/]+/,'')}});if(!list.length){list=Object.keys(names).map(function(k){return{l:k,h:k==='en'?'/':'/'+k+'/'}})}box.innerHTML=list.map(function(x){return'<a href="'+x.h+'" hreflang="'+x.l+'" lang="'+x.l+'"'+(x.l===cur?' aria-current="true"':'')+'>'+names[x.l]+'</a>'}).join('')+'<a href="/languages/">…</a>'})()</script>`;
