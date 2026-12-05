(() => {
  'use strict';
  if (window.LPTracking) return;
  const pixel = '1431125817444550';
  const memory = new Set();
  const get = key => { try { return sessionStorage.getItem(key); } catch { return null; } };
  const put = (key, value) => { try { sessionStorage.setItem(key, value); } catch { /* memory fallback */ } };
  const params = new URLSearchParams(location.search);
  const source = document.documentElement.dataset.lp;
  const fields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'campaign_id', 'adset_id', 'ad_id', 'placement', 'site_source_name', 'fbclid'];
  const clean = value => typeof value === 'string' && /^[a-zA-Z0-9_.~{}:+ /|=-]{1,300}$/.test(value) ? value : '';
  const incoming = Object.fromEntries(fields.map(key => [key, clean(params.get(key))]).filter(([, value]) => value));
  let previous = {};
  try { previous = JSON.parse(get('lp-attribution:' + source) || '{}'); } catch { /* new visit */ }
  const attribution = { ...(Object.keys(incoming).length ? incoming : previous), landing_path: location.pathname };
  put('lp-attribution:' + source, JSON.stringify(attribution));
  // Explicit events only: prevent Meta's automatic button/form event detection.
  if (!window.fbq) {
    const q = window.fbq = function () { q.callMethod ? q.callMethod.apply(q, arguments) : q.queue.push(arguments); };
    if (!window._fbq) window._fbq = q;
    q.push = q; q.loaded = true; q.version = '2.0'; q.queue = [];
    const script = document.createElement('script');
    script.async = true; script.src = 'https://connect.facebook.net/en_US/fbevents.js';
    document.head.append(script);
  }
  window.fbq('set', 'autoConfig', false, pixel);
  window.fbq('init', pixel);
  const metadata = kind => ({ lp_source: source, lp_group: source.slice(0, 2), inquiry_kind: kind, test_mode: 'internal', utm_source: attribution.utm_source || '', utm_medium: attribution.utm_medium || '', utm_campaign: attribution.utm_campaign || '', utm_content: attribution.utm_content || '', ad_id: attribution.ad_id || '' });
  window.fbq('trackSingle', pixel, 'PageView', metadata(''), { eventID: crypto.randomUUID() });
  window.LPTracking = Object.freeze({
    attribution,
    lead(receipt, kind) {
      if (receipt?.ok !== true || receipt.saved !== true || receipt.source !== source || !/^[0-9a-f-]{36}$/i.test(receipt.event_id || '')) return false;
      const key = 'lp-lead-sent:' + receipt.event_id;
      if (memory.has(key) || get(key)) return false;
      // Mark before queuing so repeated callbacks/retries cannot send a second event.
      memory.add(key); put(key, '1');
      window.fbq('trackSingle', pixel, 'Lead', metadata(kind), { eventID: receipt.event_id });
      return true;
    }
  });
})();
