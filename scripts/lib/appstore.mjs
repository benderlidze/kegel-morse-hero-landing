// App Store campaign tracking (single source of truth).
// APP_STORE_PT is the provider token from App Store Connect -> Analytics -> Campaigns -> "Generate a Campaign Link".
// Leave it empty to emit plain links without any parameters.
export const APP_STORE_PT = '118809658';
export const APP_STORE_ID = '6761460873';

// Allowed ct characters: a-z 0-9 - _ (App Store limits ct to 100 characters).
export const slugCt = (value = '') => String(value).toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 100) || 'site';

// Campaign name for a built page: its URL path without slashes and ".html"; English articles use the bare article slug.
// '/' -> home, '/articles/x/' -> x, '/features.html' -> features, '/ru/articles/y/' -> ru-articles-y.
export const ctForPath = (urlPath = '/') => {
  const clean = urlPath.replace(/\.html$/, '').replace(/^\/+|\/+$/g, '');
  if (!clean) return 'home';
  if (/^[a-z]{2}$/.test(clean)) return `${clean}-home`; // localized home: ru -> ru-home
  return slugCt(clean.replace(/^articles\//, ''));
};

// Tagged URL for one link (HTML-escaped ampersands, safe inside href="...").
export const withCampaign = (url, ct) => (APP_STORE_PT ? `${url}?pt=${APP_STORE_PT}&amp;ct=${slugCt(ct)}&amp;mt=8` : url);

// Adds ?pt=&ct=&mt=8 to every href that points at OUR app on apps.apple.com (competitor links and JSON-LD are untouched).
// Links that already carry a query string are left alone, so a section can set its own ct beforehand (e.g. "<slug>-bar").
export const tagAppStoreLinks = (html, ct) => {
  if (!APP_STORE_PT) return html;
  return html.replace(new RegExp(`href="(https://apps\.apple\.com/[^"?#]*id${APP_STORE_ID})"`, 'g'), (_, url) => `href="${withCampaign(url, ct)}"`);
};
