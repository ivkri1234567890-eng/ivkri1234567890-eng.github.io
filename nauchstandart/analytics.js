(() => {
  'use strict';
  const ID = 115585443, KEY = 'nauchstandart.analytics.v1';
  if (!location.pathname.startsWith('/nauchstandart/')) return;
  let choice = null, started = false;
  try { choice = localStorage.getItem(KEY); } catch (_) {}
  const cleanUrl = () => {
    const current = new URL(location.href), safe = new URL(current.origin + current.pathname);
    // Only the fixed VK campaign tuple is allowed; partial or duplicate VK tags
    // are not accepted. Preserve the existing Direct allowlist and yclid.
    const vk = {'utm_source':'vk','utm_medium':'social','utm_campaign':'nauchstandart_vita'};
    const exactVK = Object.entries(vk).every(([k,v]) => {
      const all = current.searchParams.getAll(k);
      return all.length === 1 && all[0] === v;
    });
    if (exactVK) for (const [k,v] of Object.entries(vk)) safe.searchParams.set(k,v);
    for (const [k,v] of current.searchParams) {
      if ((k === 'utm_source' && v === 'yandex') || (k === 'utm_medium' && v === 'cpc') ||
          (k === 'utm_campaign' && v === 'nauchstandart_search_test') ||
          (k === 'yclid' && /^[0-9A-Za-z_-]{1,128}$/.test(v))) safe.searchParams.set(k,v);
    }
    return safe.href;
  };
  function start() {
    if (started || choice !== 'yes') return;
    started = true;
    window.ym = window.ym || function(){ (window.ym.a = window.ym.a || []).push(arguments); };
    window.ym.l = Date.now();
    const tag = document.createElement('script');
    tag.async = true; tag.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + ID;
    document.head.appendChild(tag);
    window.ym(ID, 'init', {url: cleanUrl(), referrer: '', clickmap:false, trackLinks:false,
      accurateTrackBounce:false, webvisor:false, ecommerce:false});
  }
  function save(value) {
    choice = value;
    try { localStorage.setItem(KEY,value); } catch (_) {}
    if (value === 'yes') { start(); panel.hidden = true; host.hidden=true; }
    else { panel.hidden = true; host.hidden=true; if (started) location.reload(); }
  }
  const host = document.createElement('aside');
  host.setAttribute('aria-label','Настройки аналитики');
  host.style.cssText = 'box-sizing:border-box;max-width:720px;margin:12px auto;padding:12px 16px;font:14px/1.5 system-ui,sans-serif;color:#e8eef5;background:#162334;border:1px solid #53677d;border-radius:10px';
  const panel = document.createElement('div');
  panel.innerHTML = '<p style="margin:0 0 8px">С вашего согласия Яндекс Метрика считает посещения и клики по контактам. Возможны cookies; тексты заявок, поля и библиография специально не передаются. Клик не означает отправку заявки. <a style="color:#addbff" href="https://yandex.ru/legal/confidential/ru/" target="_blank" rel="noopener noreferrer">Политика Яндекса</a>.</p>';
  const makeButton = (label, action) => {
    const b = document.createElement('button'); b.type='button'; b.textContent=label;
    b.style.cssText='font:inherit;cursor:pointer;padding:7px 12px;color:#152238;background:#e8eef5;border:1px solid #aeb8c7;border-radius:6px;margin:3px 8px 3px 0';
    b.addEventListener('click',action); return b;
  };
  panel.append(makeButton('Разрешить аналитику',()=>save('yes')), makeButton('Не разрешать',()=>save('no')));
  host.append(panel);
  const footer = document.querySelector('footer') || document.body;
  const main=document.querySelector('main'); if(main)main.before(host);else document.body.prepend(host);
  const settings=makeButton('Настройки аналитики',()=>{host.hidden=false;panel.hidden=false;host.scrollIntoView({block:'nearest'});panel.querySelector('button').focus();});
  footer.append(settings);
  host.hidden=choice==='yes'||choice==='no';
  panel.hidden = choice === 'yes' || choice === 'no';
  start();
  window.addEventListener('storage', e => {
    if (e.key === KEY && e.newValue !== 'yes' && started) { choice = 'no'; location.reload(); }
  });
  document.addEventListener('click', e => {
    if (!started || choice !== 'yes' || !e.isTrusted) return;
    const el = e.target?.closest?.('a[href],button');
    if (!el || typeof window.ym !== 'function') return;
    const href = el.getAttribute('href') || '';
    const direct = href==='tel:+79875569563'||/^mailto:iv\.kri1234567890@gmail\.com(?:\?|$)/i.test(href)||/^https:\/\/wa\.me\/79875569563(?:\?|$)/i.test(href)||/^https:\/\/t\.me\/vkrivov(?:\?|$)/i.test(href)||href==='https://max.ru/u/f9LHodD0cOLucQD-HLAq6JA1fzRl3PX0_GNHksOz7NWZTSvRLfta0I-Rqj4';
    if (direct || el.id==='max-copy') window.ym(ID,'reachGoal','contact_click');
    else if (el.id==='copy') window.ym(ID,'reachGoal','request_copy');
    else if (href==='#max-contact') window.ym(ID,'reachGoal','max_info');
  }, true);
})();
