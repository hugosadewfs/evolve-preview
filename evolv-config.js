/* EVOLV app configuration – the ONE place for environment values.
 * Loaded first in <head>. No secrets belong here: everything in this file ships inside the app.
 */
(function(root){
  'use strict';
  root.EVOLV_CONFIG = Object.freeze({
    // Base URL of the hosted backend (worker/entry.template.js). '' = same origin (local preview / web hosting).
    // REQUIRED for the iOS app, e.g. 'https://api.[DIN-DOMÄN]'. Without it AI features are unavailable in the app.
    apiBase: '',
    // Public URL where dist/privacy.html is hosted (App Store Connect needs it). Placeholder until hosted.
    privacyUrl: 'https://[DIN-DOMÄN]/privacy.html',
    // Terms of use (EULA). Apple's standard EULA is allowed; replace with your own terms page if you write one.
    termsUrl: 'https://www.apple.com/legal/internet-services/itunes/dev/stdeula/',
    supportEmail: '[KONTAKT-EMAIL]',
    companyName: '[FÖRETAGSNAMN UF]',
    // Feature flags. diabetes: paused (UI + AI prompts) until reviewed.
    features: Object.freeze({ diabetes: false, reviews: false }),
    // Real customer reviews for the Premium page. Keep features.reviews=false until this holds REAL reviews
    // ({ name, text, rating, date }). Fake reviews are illegal under Swedish/EU marketing law and break App Store rules.
    reviews: Object.freeze([]),
    // Apple In-App Purchase (auto-renewable subscriptions in ONE subscription group).
    // TODO(PRISER): fallbackPrice/fallbackAmount are PLACEHOLDERS only used in the browser preview (no StoreKit). In the iOS app the
    // Premium page always shows StoreKit's localized price. Decide final prices in App Store Connect, then update these to match.
    // Product IDs are placeholders – create exactly these in App Store Connect (or change them here AND in the backend env PREMIUM_PRODUCT_IDS).
    iap: Object.freeze({
      products: Object.freeze([
        Object.freeze({ key: 'monthly', id: 'se.evolv.app.premium.monthly', fallbackPrice: '79 kr', fallbackAmount: 79, fallbackCurrency: 'SEK', periodSv: 'månad', periodEn: 'month' }),
        Object.freeze({ key: 'yearly', id: 'se.evolv.app.premium.yearly', fallbackPrice: '599 kr', fallbackAmount: 599, fallbackCurrency: 'SEK', periodSv: 'år', periodEn: 'year' })
      ])
    })
  });
  root.evolvFeature = function(name){ return root.EVOLV_CONFIG.features[name] === true; };
})(typeof window !== 'undefined' ? window : globalThis);
