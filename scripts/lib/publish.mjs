// Date-gated publication for English articles (the site is static, so "scheduling" = building only what is due).
// An article with a `publish_date: "YYYY-MM-DD"` front-matter field is built only when that date <= today
// (Europe/Warsaw). Articles without the field are always published. Override today for tests: BUILD_DATE=2026-12-20.
const warsawToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Europe/Warsaw' });
export const TODAY = process.env.BUILD_DATE || warsawToday();
if (!/^\d{4}-\d{2}-\d{2}$/.test(TODAY)) throw new Error(`BUILD_DATE must be YYYY-MM-DD, got "${TODAY}"`);

export const isPublished = (data) => !data.publish_date || data.publish_date <= TODAY;

// Markdown links to articles that are not published yet become plain text (no dead links, no leak of the future URL).
export const unlinkUnpublished = (markdown, unpublishedSlugs) => unpublishedSlugs.size === 0 ? markdown
  : markdown.replace(/\[([^\]]+)\]\((?:https:\/\/kegelmorsehero\.com)?\/articles\/([^/)#?]+)\/?[^)]*\)/g, (whole, label, slug) => unpublishedSlugs.has(slug) ? label : whole);
