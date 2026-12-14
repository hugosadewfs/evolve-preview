/* Keeps design-v180.css last in the cascade (older modules keep appending <style> tags at runtime). */
(function(root){
  'use strict';
  if (root.EvolvDesignV180) return;
  const link = document.createElement('link');
  link.rel = 'stylesheet'; link.id = 'evDesignV180';
  link.href = 'design-v180.css' + (document.querySelector('meta[name="evolv-release"]') ? '?release=' + document.querySelector('meta[name="evolv-release"]').content : '');
  const place = () => { if (document.body && document.body.lastElementChild !== link) document.body.append(link); };
  place();
  let queued = false;
  new MutationObserver(records => {
    if (queued || !records.some(r => [...r.addedNodes].some(n => n.nodeName === 'STYLE' || (n.nodeName === 'LINK' && n !== link)))) return;
    queued = true; requestAnimationFrame(() => { queued = false; place(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  root.EvolvDesignV180 = Object.freeze({ version: 180 });
})(window);
