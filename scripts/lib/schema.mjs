// Home-page JSON-LD shared by build-blog.mjs (EN), build-ru.mjs and build-i18n.mjs: ONE @graph with
// Organization (KMH Apps), Person (author), WebSite and MobileApplication.
// Deliberately NOT included: aggregateRating/review (too few store ratings) and offers / isAccessibleForFree
// (the app is a paywalled subscription app, never "free"). When real ratings and exact prices exist, add them here.
import { site, ORG_ID, PERSON_ID, ORG_NODE, PERSON_NODE } from '../i18n/routes.mjs';

export const APP_STORE_US = 'https://apps.apple.com/us/app/kegel-morse-hero-pelvic-floor/id6761460873';
export const PLAY_STORE = 'https://play.google.com/store/apps/details?id=com.serhii.KegelMorseHero';
export const APP_ID = `${site}/#app`;

export const EN_APP_DESCRIPTION = 'Kegel Morse Hero is a Kegel trainer app for men on iPhone and Android. You squeeze and relax to Morse code rhythms while a ring animation and haptic cues keep time. No account, no ads, no tracking, works offline. Subscription app with a free trial on the annual plan.';

// pagePath: '/' or '/ru/' ...; description: localized app description; lang: page language code.
export function homeGraph({ pagePath = '/', description = EN_APP_DESCRIPTION, lang = 'en' } = {}) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      ORG_NODE,
      PERSON_NODE,
      { '@type': 'WebSite', '@id': `${site}/#website`, name: 'Kegel Morse Hero', alternateName: ['Kegel Morse Hero: Pelvic Floor', 'KMH'], url: `${site}/`, publisher: { '@id': ORG_ID }, inLanguage: ['en', 'ru', 'pl', 'de', 'es', 'fr', 'uk'] },
      {
        '@type': 'MobileApplication', '@id': APP_ID, name: 'Kegel Morse Hero', alternateName: 'Kegel Morse Hero: Pelvic Floor',
        description, url: `${site}${pagePath}`, applicationCategory: 'HealthApplication', applicationSubCategory: 'Fitness',
        operatingSystem: 'iOS 17.2+, Android', downloadUrl: [APP_STORE_US, PLAY_STORE], installUrl: APP_STORE_US, datePublished: '2026-04-15',
        author: { '@id': PERSON_ID }, publisher: { '@id': ORG_ID }, image: `${site}/assets/logo.png`,
        screenshot: [`${site}/assets/screenshot-hero.png`, `${site}/assets/screenshot-main.png`, `${site}/assets/screenshot-features.png`],
        featureList: ['Squeeze and relax timing in Morse code rhythms', 'Visual ring animation and haptic cues', 'Built-in and custom Morse tracks', '1x, 2x, 3x speed', 'Reminders and session history calendar', 'Offline use, no account, no ads, no tracking'],
        inLanguage: ['en', 'fr', 'de', 'ja', 'ko', 'pl', 'ru', 'es', 'uk'], sameAs: [APP_STORE_US, PLAY_STORE]
      }
    ]
  };
}
