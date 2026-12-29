// Sticky bottom download bar shown on phones (CSS .dl-bar in assets/blog/blog.css; the page needs <body class="has-dl-bar">).
// Used by build-blog, build-i18n and build-workouts.
import { withCampaign } from './appstore.mjs';

const appleGlyph = '<svg viewBox="0 0 24 24"><path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43zm4.565 15.71c-.03.09-.46 1.6-1.534 3.16-.918 1.35-1.866 2.7-3.36 2.72-1.466.03-1.937-.87-3.61-.87-1.673 0-2.197.84-3.583.9-1.444.05-2.55-1.46-3.475-2.81-1.89-2.74-3.34-7.74-1.4-11.12.964-1.66 2.687-2.71 4.555-2.74 1.435-.03 2.79.97 3.671.97.88 0 2.539-1.2 4.275-1.02.726.03 2.756.295 4.057 2.225-.105.066-2.422 1.418-2.395 4.236.03 3.378 2.965 4.5 3.001 4.51z"/></svg>';
const playGlyph = '<svg viewBox="0 0 24 24"><path d="M3.6 1.8c-.3.2-.5.6-.5 1.1v18.2c0 .5.2.9.5 1.1l10-10.2zM14.7 11.9l2.8-2.8L5.1 2l9.6 9.9zm0 .2L5.1 22l12.4-7.1zM18.6 9.7l-3 3 3 3 3.4-2c.9-.5.9-1.6 0-2.1z"/></svg>';
const LABELS = {
  en: 'Download Kegel Morse Hero', ru: 'Скачать Kegel Morse Hero', uk: 'Завантажити Kegel Morse Hero', pl: 'Pobierz Kegel Morse Hero',
  de: 'Kegel Morse Hero herunterladen', es: 'Descargar Kegel Morse Hero', fr: 'Télécharger Kegel Morse Hero',
};

export const dlBar = ({ lang, appStore, playStore, ct }) => `<div class="dl-bar" role="complementary" aria-label="${LABELS[lang] || LABELS.en}"><a class="dl-bar-btn dl-bar-apple" href="${withCampaign(appStore, ct)}" target="_blank" rel="noopener">${appleGlyph}<span>App Store</span></a><a class="dl-bar-btn dl-bar-play" href="${playStore}" target="_blank" rel="noopener">${playGlyph}<span>Google Play</span></a></div>`;
