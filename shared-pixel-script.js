// =====================================================================
// SHARED PIXEL SCRIPT 2.6 -- Carrd book landing pages
//   2.6: during a SPECIAL sale, 'Kindle+' becomes 'K+' on this book's
//        buttons so the struck-out + sale price label fits on one line.
//   2.5: during a SPECIAL sale, this book's buttons show the regular
//        price struck out next to the sale price.
//   2.4: optional SPECIAL sale banner (see PAGE SETTINGS).
//   2.3: added Dreams (B0HR4N14Y3) attribution links and local prices.
//
// Load AFTER the page's own settings:
// <script src="https://cdn.jsdelivr.net/gh/pcawdron/carrdPixelLinks@main/shared-pixel-script.min.js"></script>
//
// PAGE SETTINGS (declare with `var` in the page <head>)
//   PIXEL_ID       Meta pixel ID                              required
//   BOOK_ASIN      ASIN of the book this page sells           required
//   BOOK_NAME      e.g. 'Anomaly'                             required
//   BOOK_PRICE     value sent with the checkout, in USD       optional
//   buyButtonTags  selectors for buy buttons, e.g.
//                  '#buttons01 a,#buttons02 a,#image05'       required
//                  (a selector may be the link itself or the element
//                  that contains it)
//   SPECIAL        optional list of sales; leave it out for no banner:
//                  var SPECIAL = [
//                    {country: 'US', price: '99c', startdate: '2027-01-04', enddate: '2027-01-11'}
//                  ];
//                  During the dates (both included, by the visitor's own
//                  calendar) visitors from that country see a banner at the
//                  top of the page: "On Sale for only 99c". country uses the
//                  same store codes as below (US, UK, CA, AU, DE...); GB is
//                  accepted for UK. Several entries can be listed.
//                  Links to this page's book also show the regular price
//                  struck out next to the sale price: 'Amazon ~~US 2.99~~ 99c'.
//
//   No longer used (harmless if still declared): SERIES_URL, bookTags,
//   reviewTags, seriesTags, BrowserBannerContainer, BrowserBannerDivider,
//   GOOGLE_*, UNKNOWN_SOURCE_ATTRIBUTION.
//
// WHAT IT DOES
//   1. Page load: Meta PageView + ViewContent. Every Amazon link on the
//      page is pointed at the visitor's local store, using the Amazon
//      Attribution link for that book + store when one exists, otherwise
//      the plain local store link. US prices in link text are swapped
//      for the local price.
//   2. Buy button tap: Meta InitiateCheckout (once per visit), Clarity
//      event 'buy_click', button label -> 'Opening Amazon...', then a
//      normal link navigation (keeps app deep linking working).
//   3. Any other link tap: Meta ViewContent for that link.
//   4. Coming back from Amazon: buy buttons are restored; Clarity event
//      'returned_from_amazon' tagged with how long they were away.
// =====================================================================
(function() {
    'use strict';
    console.log('Pixel script 2.6');

    // -----------------------------------------------------------------
    // SETTINGS -- read safely, so a missing one can never stop the script
    // -----------------------------------------------------------------
    function setting(name, fallback) {
        var v = window[name];
        return (v === undefined || v === null || v === '') ? fallback : v;
    }

    var PIXEL = setting('PIXEL_ID', '');
    var ASIN = String(setting('BOOK_ASIN', '')).toUpperCase();
    var NAME = setting('BOOK_NAME', ASIN);
    var PRICE = Number(setting('BOOK_PRICE', 0)) || 0;
    var BUY_SELECTORS = String(setting('buyButtonTags', ''))
        .split(',').map(function(s) { return s.trim(); }).filter(Boolean);

    if (!PIXEL) console.warn('PIXEL_ID is not set: Meta events will not be sent.');
    if (!ASIN) console.warn('BOOK_ASIN is not set.');
    if (!BUY_SELECTORS.length) console.warn('buyButtonTags is not set: no checkout tracking.');

    // -----------------------------------------------------------------
    // AMAZON ATTRIBUTION LINKS: ATTRIBUTION[ASIN][STORE] = full URL
    // A book/store with no entry gets the plain local store link.
    //
    // B005OJF0ZC = Anomaly
    // B0H67Q8TLR = First Contact Essentials
    // B01F02A89K = Welcome to the Occupied States
    // B0HR4N14Y3 = Dreams
    // -----------------------------------------------------------------
    var ATTRIBUTION = {
        'B005OJF0ZC': {
            'CA': 'https://www.amazon.ca/Anomaly-Peter-Cawdron-ebook/dp/B005OJF0ZC?maas=maas_adg_6E578720CC269B44A82E85859F6495E1_afap_abs&ref_=aa_maas&tag=maas',
            'UK': 'https://www.amazon.co.uk/Anomaly-Peter-Cawdron-ebook/dp/B005OJF0ZC?maas=maas_adg_63C832220B6E6C8CE01BC9F816C037DB_afap_abs&ref_=aa_maas&tag=maas',
            'US': 'https://www.amazon.com/Anomaly-Peter-Cawdron-ebook/dp/B005OJF0ZC?maas=maas_adg_160906050429749715786E27B1BD104C_afap_abs&ref_=aa_maas&tag=maas'
        },
        'B0H67Q8TLR': {
            'CA': 'https://www.amazon.ca/First-Contact-Essentials-Peter-Cawdron-ebook/dp/B0H67Q8TLR?maas=maas_adg_5AB901ADD6DB6DE4CA98708F65C749B2_afap_abs&ref_=aa_maas&tag=maas',
            'UK': 'https://www.amazon.co.uk/First-Contact-Essentials-Peter-Cawdron-ebook/dp/B0H67Q8TLR?maas=maas_adg_9641E8F7CEE0D6FB5E928848D6A7037B_afap_abs&ref_=aa_maas&tag=maas',
            'US': 'https://www.amazon.com/First-Contact-Essentials-Peter-Cawdron-ebook/dp/B0H67Q8TLR?maas=maas_adg_3E73EEF03F4A0BD123F110B337F23339_afap_abs&ref_=aa_maas&tag=maas'
        },
        'B01F02A89K': {
            'CA': 'https://www.amazon.ca/Welcome-Occupied-States-America-Cawdron-ebook/dp/B01F02A89K?maas=maas_adg_31B3076DC198B8EE40A93F32DE12A180_afap_abs&ref_=aa_maas&tag=maas',
            'UK': 'https://www.amazon.co.uk/Welcome-Occupied-States-America-Cawdron-ebook/dp/B01F02A89K?maas=maas_adg_C70803F94FD0B011F3E8A13A7331FB02_afap_abs&ref_=aa_maas&tag=maas',
            'US': 'https://www.amazon.com/Welcome-Occupied-States-America-Cawdron-ebook/dp/B01F02A89K?maas=maas_adg_367871B70C394FD0C403F9ADF59F47D8_afap_abs&ref_=aa_maas&tag=maas'
        },
        'B0HR4N14Y3': {
            'CA': 'https://www.amazon.ca/gp/product/B0HR4N14Y3?maas=maas_adg_08BF0EBA332EF5382083EE8341D64E05_afap_abs&ref_=aa_maas&tag=maas',
            'UK': 'https://www.amazon.co.uk/gp/product/B0HR4N14Y3?maas=maas_adg_FBBE59E54250ECB5E7148CABA4501D52_afap_abs&ref_=aa_maas&tag=maas',
            'US': 'https://www.amazon.com/gp/product/B0HR4N14Y3?maas=maas_adg_FEA84020CCD7CA382D46DF3C57ED0144_afap_abs&ref_=aa_maas&tag=maas'
        }
    };

    // -----------------------------------------------------------------
    // LOCAL PRICES: PRICES[ASIN][STORE] = price text.
    // 'US' must match the price written on the Carrd page; it is what
    // gets found and replaced. Remove this table to turn the feature off.
    // -----------------------------------------------------------------
    var PRICES = {
        'B005OJF0ZC': {
            'US': 'US 2.99', 'UK': '2.26 GBP', 'CA': '4.99 CAD', 'AU': '4.99 AUD',
            'DE': '2.99 EUR', 'FR': '2.99 EUR', 'ES': '2.99 EUR', 'IT': '2.99 EUR', 'NL': '2.99 EUR',
            'IN': '299 INR', 'JP': '499 JPY', 'BR': '15 BRL', 'MX': '49.99 MXN'
        },
        'B0H67Q8TLR': {
            'US': 'US 9.99', 'UK': '7.99 GBP', 'CA': '12.99 CAD', 'AU': '12.99 AUD',
            'DE': '8.99 EUR', 'FR': '8.99 EUR', 'ES': '8.99 EUR', 'IT': '8.99 EUR', 'NL': '8.99 EUR',
            'IN': '599 INR', 'JP': '1579 JPY', 'BR': '31.99 BRL', 'MX': '179 MXN'
        },
        'B01F02A89K': {
            'US': 'US 99c', 'UK': '0.99 GBP', 'CA': '1.49 CAD', 'AU': '1.99 AUD',
            'DE': '0.99 EUR', 'FR': '0.99 EUR', 'ES': '0.99 EUR', 'IT': '0.99 EUR', 'NL': '0.99 EUR',
            'IN': '96 INR', 'JP': '159 JPY', 'BR': '5.99 BRL', 'MX': '16.99 MXN'
        },
        'B0HR4N14Y3': {
            'US': 'US 4.99', 'UK': '3.99 GBP', 'CA': '7.99 CAD', 'AU': '7.99 AUD',
            'DE': '4.49 EUR', 'FR': '4.49 EUR', 'ES': '4.49 EUR', 'IT': '4.49 EUR', 'NL': '4.49 EUR',
            'IN': '499 INR', 'JP': '799 JPY', 'BR': '28 BRL', 'MX': '92.99 MXN'
        }
    };

    // -----------------------------------------------------------------
    // SMALL STORAGE HELPERS (some in-app browsers / private modes throw)
    // -----------------------------------------------------------------
    var memory = {};
    function store(kind) {
        try { return window[kind]; } catch (err) { return null; }
    }
    function getItem(kind, key) {
        try { var v = store(kind).getItem(key); if (v !== null) return v; } catch (err) {}
        return memory.hasOwnProperty(key) ? memory[key] : null;
    }
    function setItem(kind, key, value) {
        memory[key] = value;
        try { store(kind).setItem(key, value); } catch (err) {}
    }
    function removeItem(kind, key) {
        delete memory[key];
        try { store(kind).removeItem(key); } catch (err) {}
    }

    // -----------------------------------------------------------------
    // META PIXEL
    // -----------------------------------------------------------------
    var visitorId = getItem('localStorage', 'meta_external_id');
    if (!visitorId) {
        visitorId = 'user_' + Date.now() + '_' + Math.floor(Math.random() * 1000000);
        setItem('localStorage', 'meta_external_id', visitorId);
    }

    !function(f, b, e, v, n, t, s) {
        if (f.fbq) return; n = f.fbq = function() {
            n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments)
        };
        if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0';
        n.queue = []; t = b.createElement(e); t.async = !0; t.src = v;
        s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s)
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

    function pixel(eventName, params) {
        if (!PIXEL) return;
        try {
            window.fbq('track', eventName, params);
            console.log('Meta ' + eventName + ' sent', params);
        } catch (err) {
            console.error('Meta pixel error:', err);
        }
    }

    function clarityEvent(name, tagKey, tagValue) {
        try {
            if (typeof window.clarity !== 'function') return;
            if (tagKey) window.clarity('set', tagKey, tagValue);
            if (name) window.clarity('event', name);
        } catch (err) {}
    }

    if (PIXEL) {
        window.fbq('init', PIXEL, { external_id: visitorId });
        pixel('PageView', {});
        pixel('ViewContent', { content_ids: [ASIN], content_type: 'product', content_name: NAME });
    }

    // -----------------------------------------------------------------
    // VISITOR'S AMAZON STORE (time zone first, then browser language)
    // -----------------------------------------------------------------
    var DOMAINS = {
        US: 'www.amazon.com', CA: 'www.amazon.ca', MX: 'www.amazon.com.mx', BR: 'www.amazon.com.br',
        UK: 'www.amazon.co.uk', DE: 'www.amazon.de', FR: 'www.amazon.fr', ES: 'www.amazon.es',
        IT: 'www.amazon.it', NL: 'www.amazon.nl', BE: 'www.amazon.com.be', PL: 'www.amazon.pl',
        SE: 'www.amazon.se', TR: 'www.amazon.com.tr', AU: 'www.amazon.com.au', IN: 'www.amazon.in',
        JP: 'www.amazon.co.jp', SG: 'www.amazon.sg', AE: 'www.amazon.ae', SA: 'www.amazon.sa',
        EG: 'www.amazon.eg', ZA: 'www.amazon.co.za'
    };

    // Time zone prefixes (checked in order) -> store.
    var TIME_ZONES = [
        ['Australia/', 'AU'], ['Pacific/Auckland', 'AU'],
        ['Europe/London', 'UK'], ['Europe/Dublin', 'UK'],  // no Irish store; Irish Kindle buyers use .co.uk
        ['Europe/Berlin', 'DE'], ['Europe/Vienna', 'DE'], ['Europe/Paris', 'FR'],
        ['Europe/Madrid', 'ES'], ['Europe/Rome', 'IT'], ['Europe/Amsterdam', 'NL'],
        ['Europe/Brussels', 'BE'], ['Europe/Warsaw', 'PL'], ['Europe/Stockholm', 'SE'],
        ['Europe/Istanbul', 'TR'],
        ['America/Toronto', 'CA'], ['America/Vancouver', 'CA'], ['America/Montreal', 'CA'],
        ['America/Winnipeg', 'CA'], ['America/Edmonton', 'CA'], ['America/Halifax', 'CA'],
        ['America/St_Johns', 'CA'], ['America/Regina', 'CA'], ['America/Moncton', 'CA'],
        ['America/Whitehorse', 'CA'], ['America/Glace_Bay', 'CA'], ['America/Goose_Bay', 'CA'],
        ['America/Yellowknife', 'CA'], ['America/Iqaluit', 'CA'], ['America/Swift_Current', 'CA'],
        ['America/Dawson_Creek', 'CA'], ['America/Fort_Nelson', 'CA'],
        ['America/Mexico_City', 'MX'], ['America/Cancun', 'MX'], ['America/Monterrey', 'MX'],
        ['America/Merida', 'MX'], ['America/Chihuahua', 'MX'], ['America/Mazatlan', 'MX'],
        ['America/Tijuana', 'MX'],
        ['America/Sao_Paulo', 'BR'], ['America/Fortaleza', 'BR'], ['America/Recife', 'BR'],
        ['America/Bahia', 'BR'], ['America/Belem', 'BR'], ['America/Manaus', 'BR'],
        ['America/Cuiaba', 'BR'], ['America/Porto_Velho', 'BR'], ['America/Rio_Branco', 'BR'],
        ['Asia/Kolkata', 'IN'], ['Asia/Calcutta', 'IN'], ['Asia/Tokyo', 'JP'],
        ['Asia/Singapore', 'SG'], ['Asia/Dubai', 'AE'], ['Asia/Riyadh', 'SA'],
        ['Africa/Cairo', 'EG'], ['Africa/Johannesburg', 'ZA']
    ];

    var LANGUAGES = {
        'en-au': 'AU', 'en-gb': 'UK', 'en-ie': 'UK', 'en-ca': 'CA', 'fr-ca': 'CA',
        'es-mx': 'MX', 'pt-br': 'BR', 'de': 'DE', 'de-de': 'DE', 'de-at': 'DE', 'de-ch': 'DE',
        'fr': 'FR', 'fr-fr': 'FR', 'fr-be': 'FR', 'es': 'ES', 'es-es': 'ES', 'it': 'IT',
        'it-it': 'IT', 'nl': 'NL', 'nl-nl': 'NL', 'nl-be': 'NL', 'pl': 'PL', 'pl-pl': 'PL',
        'sv': 'SE', 'sv-se': 'SE', 'tr': 'TR', 'tr-tr': 'TR', 'hi': 'IN', 'hi-in': 'IN',
        'ja': 'JP', 'ja-jp': 'JP', 'zh-sg': 'SG', 'en-sg': 'SG', 'ar-ae': 'AE',
        'ar-sa': 'SA', 'ar-eg': 'EG', 'en-za': 'ZA'
    };

    function detectStore() {
        var tz = '';
        try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (err) {}
        for (var i = 0; i < TIME_ZONES.length; i++) {
            if (tz.indexOf(TIME_ZONES[i][0]) === 0) return TIME_ZONES[i][1];
        }
        var lang = (navigator.language || '').toLowerCase();
        return LANGUAGES[lang] || 'US';
    }

    var STORE = detectStore();
    console.log('Visitor store:', STORE);
    clarityEvent(null, 'marketplace', STORE);

    // -----------------------------------------------------------------
    // SALE BANNER (optional SPECIAL setting)
    // Anything missing or malformed is skipped, so a mistake in SPECIAL
    // can never stop the rest of the script.
    // -----------------------------------------------------------------
    function todayLocal() {
        var d = new Date();
        function two(n) { return (n < 10 ? '0' : '') + n; }
        return d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate());
    }

    function activeSale() {
        var list = window.SPECIAL || window.special;
        if (!Array.isArray(list)) return null;
        var today = todayLocal();
        for (var i = 0; i < list.length; i++) {
            var s = list[i] || {};
            var country = String(s.country || '').toUpperCase();
            if (country === 'GB') country = 'UK';
            var start = String(s.startdate || ''), end = String(s.enddate || '');
            if (!country || !s.price || !/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) {
                console.warn('SPECIAL entry ' + i + ' ignored: needs country, price, startdate and enddate (YYYY-MM-DD).');
                continue;
            }
            if (country === STORE && today >= start && today <= end) return s;
        }
        return null;
    }

    // Worked out once: the sale (if any) running today in this visitor's country.
    var SALE = activeSale();

    function showSaleBanner() {
        var sale = SALE;
        if (!sale || document.getElementById('vc-sale-banner')) return;

        var css = document.createElement('style');
        css.textContent =
            '#vc-sale-banner{position:relative;z-index:10000;width:100%;box-sizing:border-box;' +
            'margin:0;padding:14px 16px;text-align:center;color:#fff;' +
            'background:linear-gradient(90deg,#6d0a1e 0%,#c8102e 50%,#6d0a1e 100%);' +
            'box-shadow:0 2px 10px rgba(0,0,0,.3);' +
            'font:700 clamp(17px,4.5vw,24px)/1.3 -apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;' +
            'letter-spacing:.02em;text-shadow:0 1px 2px rgba(0,0,0,.35);}' +
            '#vc-sale-banner::before,#vc-sale-banner::after{content:"\\2605";color:#ffd54a;margin:0 .6em;font-size:.85em;}' +
            '.vc-was{text-decoration:line-through;text-decoration-thickness:2px;opacity:.65;font-weight:inherit;}';
        document.head.appendChild(css);

        var banner = document.createElement('div');
        banner.id = 'vc-sale-banner';
        banner.setAttribute('role', 'note');
        banner.textContent = 'On Sale for only ' + sale.price;
        document.body.insertBefore(banner, document.body.firstChild);

        console.log('Sale banner shown:', sale);
        clarityEvent(null, 'sale_banner', String(sale.price));
    }

    // -----------------------------------------------------------------
    // LINK LOCALIZATION
    // -----------------------------------------------------------------
    var ASIN_IN_URL = /\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?=\/|[?&#]|$)/i;

    function linkAsin(a) {
        if (a.dataset.asin) return a.dataset.asin;
        var m = (a.getAttribute('href') || '').match(ASIN_IN_URL);
        return m ? m[1].toUpperCase() : null;
    }

    // '/Book-Title/' part of an attribution URL, so plain links look like
    // Amazon's own canonical '/Book-Title/dp/ASIN/' form.
    function titleSlug(asin) {
        var urls = ATTRIBUTION[asin] || {};
        for (var code in urls) {
            var m = urls[code].match(/^https:\/\/[^/]+\/([^/]+)\/dp\//i);
            if (m) return m[1] + '/';
        }
        return '';
    }

    function localUrl(asin) {
        var tagged = ATTRIBUTION[asin] && ATTRIBUTION[asin][STORE];
        if (tagged) return tagged;
        return 'https://' + (DOMAINS[STORE] || DOMAINS.US) + '/' + titleSlug(asin) + 'dp/' + asin + '/';
    }

    // Swap the US price in the link's text for the local one. Matches the
    // US number with an optional 'US', 'US$' or '$' before it and 'USD',
    // 'c', '¢' or 'cents' after it. Numbers that are part of a bigger one
    // ('9.99' in '19.99') are left alone, and a whole number like 99 is
    // only replaced when it carries a price marker ('99c', '$99').
    //
    // During a SPECIAL sale for this visitor's country, links to THIS
    // page's book (BOOK_ASIN) show the regular price struck out followed
    // by the sale price, e.g. 'Amazon ~~US 2.99~~ 99c'. Links to other
    // books on the page keep their normal (local) price.
    function localizePrice(a, asin) {
        var prices = PRICES[asin];
        if (!prices || !prices.US) return;
        var sale = (SALE && asin === ASIN) ? SALE : null;
        var local = STORE !== 'US' ? prices[STORE] : null;
        if (!sale && !local) return;           // nothing to change
        var num = (prices.US.match(/[0-9]+(?:\.[0-9]+)?/) || [])[0];
        if (!num) return;
        var re = new RegExp('(US\\s*\\$?\\s*|\\$\\s*)?' + num.replace(/\./g, '\\.') +
            '(\\s*USD|\\s*\\u00A2|\\s*cents?(?![A-Za-z])|c(?![A-Za-z]))?', 'g');

        // Collect the text nodes first, because they are replaced as we go.
        var nodes = [], walker = document.createTreeWalker(a, NodeFilter.SHOW_TEXT), n;
        while ((n = walker.nextNode())) nodes.push(n);

        var anyChanged = false;
        nodes.forEach(function(node) {
            var text = node.nodeValue, last = 0, m, changed = false;
            var frag = document.createDocumentFragment();
            re.lastIndex = 0;
            while ((m = re.exec(text))) {
                var at = m.index, match = m[0];
                var before = at > 0 ? text.charAt(at - 1) : '';
                var after = text.charAt(at + match.length);
                if (num.indexOf('.') === -1 && !m[1] && !m[2]) continue;
                if (!m[1] && /[0-9.]/.test(before)) continue;
                if (/[0-9]/.test(after)) continue;

                frag.appendChild(document.createTextNode(
                    text.slice(last, at) + (/[A-Za-z0-9]/.test(before) ? ' ' : '')));
                if (sale) {
                    // Regular price in the visitor's currency: the local table
                    // entry, or the page's own US text for US visitors.
                    var was = local || (STORE === 'US' ? match : null);
                    if (was) {
                        var s = document.createElement('s');
                        s.className = 'vc-was';
                        s.textContent = was;
                        frag.appendChild(s);
                        frag.appendChild(document.createTextNode(' '));
                    }
                    frag.appendChild(document.createTextNode(String(sale.price)));
                } else {
                    frag.appendChild(document.createTextNode(local));
                }
                last = at + match.length;
                changed = true;
            }
            if (!changed) return;
            anyChanged = true;
            frag.appendChild(document.createTextNode(text.slice(last)));
            node.parentNode.replaceChild(frag, node);
        });

        // During a sale the label carries two prices (struck-out regular
        // price + sale price), so shorten 'Kindle+' to 'K+' to keep it on
        // one line. Outside a sale (including local-currency swaps) the
        // label keeps 'Kindle+'.
        if (anyChanged && sale) shortenKindle(a);
    }

    function shortenKindle(a) {
        var walker = document.createTreeWalker(a, NodeFilter.SHOW_TEXT), n;
        while ((n = walker.nextNode())) {
            if (/Kindle\s*\+/i.test(n.nodeValue))
                n.nodeValue = n.nodeValue.replace(/Kindle\s*\+/gi, 'K+');
        }
    }

    function localizeLink(a) {
        var asin = linkAsin(a);
        if (!asin) return null;
        a.dataset.asin = asin;              // survives the href being rewritten
        a.setAttribute('href', localUrl(asin));
        if (!a.dataset.vcPriceDone) {
            a.dataset.vcPriceDone = '1';
            localizePrice(a, asin);
        }
        return asin;
    }

    function localizeAllLinks() {
        document.querySelectorAll('a[href*="amazon" i]').forEach(localizeLink);
    }

    // -----------------------------------------------------------------
    // BUY BUTTONS
    // -----------------------------------------------------------------
    function isBuyLink(a) {
        for (var i = 0; i < BUY_SELECTORS.length; i++) {
            try {
                if (a.matches(BUY_SELECTORS[i]) || a.closest(BUY_SELECTORS[i])) return true;
            } catch (err) {
                console.warn('Invalid buy button selector:', BUY_SELECTORS[i]);
            }
        }
        return false;
    }

    var CHECKOUT_KEY = 'vc_checkout_' + ASIN;
    var LEFT_AT_KEY = 'vc_left_for_amazon';
    var busyLinks = [];

    function showOpening(a) {
        var label = a.querySelector('.label');
        // innerHTML, not textContent, so a struck-out sale price comes back intact.
        if (label && !a.dataset.vcLabel) a.dataset.vcLabel = label.innerHTML;
        if (label) label.textContent = 'Opening Amazon...';
        a.style.opacity = '0.6';
        a.style.pointerEvents = 'none';     // stops double taps
        busyLinks.push(a);
    }

    function restoreButtons() {
        busyLinks.forEach(function(a) {
            var label = a.querySelector('.label');
            if (label && a.dataset.vcLabel) label.innerHTML = a.dataset.vcLabel;
            a.style.opacity = '';
            a.style.pointerEvents = '';
        });
        busyLinks = [];
    }

    function onBuyClick(a) {
        var asin = localizeLink(a) || ASIN;   // make sure the href is right at the moment of the tap
        console.log('Buy tapped ->', a.href);

        if (getItem('sessionStorage', CHECKOUT_KEY) !== '1') {
            setItem('sessionStorage', CHECKOUT_KEY, '1');
            pixel('InitiateCheckout', {
                content_ids: [asin], content_type: 'product', content_name: NAME,
                content_category: 'Book', value: PRICE, currency: 'USD'
            });
        } else {
            console.log('Checkout already counted this visit');
        }

        clarityEvent('buy_click');
        setItem('sessionStorage', LEFT_AT_KEY, String(Date.now()));
        showOpening(a);

        // If the page is still showing 10s later, navigation probably
        // didn't happen: give the button back and note it in Clarity.
        // (Facebook's in-app browser keeps this page on screen until
        // Amazon's page starts arriving, which on mobile data can take
        // several seconds -- a shorter wait mistakes a slow load for a
        // stall and invites a second tap that restarts the load.)
        setTimeout(function() {
            if (document.visibilityState === 'visible' && busyLinks.length) {
                clarityEvent('nav_stalled');
                restoreButtons();
            }
        }, 10000);
    }

    // -----------------------------------------------------------------
    // RETURNING FROM AMAZON (app switch back, Back button, or reload)
    // -----------------------------------------------------------------
    function awayBucket(s) {
        return s < 10 ? 'under 10s' : s < 30 ? '10-30s' : s < 120 ? '30s-2m' : s < 600 ? '2-10m' : 'over 10m';
    }

    function checkReturned() {
        var leftAt = parseInt(getItem('sessionStorage', LEFT_AT_KEY), 10);
        if (!leftAt) return;
        var seconds = Math.round((Date.now() - leftAt) / 1000);
        if (seconds < 2) return;            // the moment between the tap and leaving
        removeItem('sessionStorage', LEFT_AT_KEY);
        restoreButtons();
        if (seconds <= 3600) clarityEvent('returned_from_amazon', 'amazon_away', awayBucket(seconds));
    }

    document.addEventListener('visibilitychange', function() {
        if (document.visibilityState === 'visible') checkReturned();
    });
    window.addEventListener('pageshow', function() { checkReturned(); });

    // -----------------------------------------------------------------
    // ONE CLICK HANDLER FOR THE WHOLE PAGE
    // Capture phase, so it runs even if Carrd stops the click bubbling.
    // Never cancels the click: the browser follows the link natively,
    // which keeps Universal Links / App Links (Amazon & Kindle apps)
    // working.
    // -----------------------------------------------------------------
    document.addEventListener('click', function(e) {
        var a = e.target.closest && e.target.closest('a[href]');
        if (!a) return;

        if (isBuyLink(a)) {
            onBuyClick(a);
            return;
        }

        var asin = /amazon\./i.test(a.hostname) ? localizeLink(a) : null;
        pixel('ViewContent', asin
            ? { content_ids: [asin], content_type: 'product', content_name: a.textContent.trim().slice(0, 100) || asin }
            : { content_name: (a.textContent.trim() || a.getAttribute('href')).slice(0, 100), content_category: 'Link' });
    }, true);

    // -----------------------------------------------------------------
    // START
    // -----------------------------------------------------------------
    function start() {
        localizeAllLinks();
        try { showSaleBanner(); } catch (err) { console.error('Sale banner error:', err); }
    }
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
    window.addEventListener('load', localizeAllLinks);   // catches anything added late
})();
