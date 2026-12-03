(function () {
  var KEY = 'work-layout';
  var VALID = ['bento', 'bento-lead', 'bento4', 'classic'];
  var root = document.documentElement;
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\]|)$/.test(location.hostname);
  if (LOCAL) root.classList.add('dev-layout');

  function read() {
    if (!LOCAL) return 'bento-lead';
    var q = new URLSearchParams(location.search).get('layout');
    if (VALID.indexOf(q) > -1) return q;
    try { var s = localStorage.getItem(KEY); if (VALID.indexOf(s) > -1) return s; } catch (e) {}
    return 'bento-lead';
  }

  function apply(v) {
    VALID.forEach(function (n) { root.classList.toggle('layout-' + n, n === v); });
    var sel = document.getElementById('work-layout');
    if (sel && sel.value !== v) sel.value = v;
  }

  apply(read());
  window.addEventListener('load', function () { apply(read()); setTimeout(function () { apply(read()); }, 600); });

  // The page is rendered asynchronously, so delegate events and sync the select once it exists.
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'work-layout') {
      var v = e.target.value;
      try { localStorage.setItem(KEY, v); } catch (err) {}
      apply(v);
      window.dispatchEvent(new Event('resize'));
    }
  });
  new MutationObserver(function (_, obs) {
    if (document.getElementById('work-layout')) { apply(read()); obs.disconnect(); }
  }).observe(document.documentElement, { childList: true, subtree: true });

  // Cursor bubble: over a case study card the pointer becomes a "View" label that follows the mouse.
  if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  var reduce = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  var bubble = null, x = 0, y = 0, cx = 0, cy = 0, raf = 0, card = null;

  function ensure() {
    if (bubble) return bubble;
    bubble = document.createElement('div');
    bubble.className = 'cursor-bubble';
    bubble.setAttribute('aria-hidden', 'true');
    bubble.innerHTML = 'View case study<i>→</i>';
    document.documentElement.appendChild(bubble);
    return bubble;
  }
  function place() {
    var t = 'translate(' + cx + 'px,' + cy + 'px) translate(-50%,-50%)';
    bubble.style.transform = t;
  }
  function tick() {
    cx += (x - cx) * (reduce ? 1 : 0.2);
    cy += (y - cy) * (reduce ? 1 : 0.2);
    place();
    raf = (Math.abs(x - cx) + Math.abs(y - cy) > 0.1) ? requestAnimationFrame(tick) : 0;
  }
  function move(e) {
    x = e.clientX; y = e.clientY;
    if (!raf && bubble) raf = requestAnimationFrame(tick);
  }
  function setCard(c, e) {
    if (c === card) return;
    card = c;
    ensure();
    if (c) { cx = x = e.clientX; cy = y = e.clientY; place(); }
    bubble.classList.toggle('on', !!c);
  }
  var dot = null, dx = 0, dy = 0, dtx = 0, dty = 0, draf = 0, shown = false;
  function dtick() {
    dx += (dtx - dx) * (reduce ? 1 : 0.55);
    dy += (dty - dy) * (reduce ? 1 : 0.55);
    dot.style.transform = 'translate(' + dx + 'px,' + dy + 'px) translate(-50%,-50%)';
    draf = (Math.abs(dtx - dx) + Math.abs(dty - dy) > 0.1) ? requestAnimationFrame(dtick) : 0;
  }
  function moveDot(e, hide) {
    if (!dot) {
      dot = document.createElement('div');
      dot.className = 'cursor-dot';
      dot.setAttribute('aria-hidden', 'true');
      document.documentElement.appendChild(dot);
      document.documentElement.classList.add('has-dot');
    }
    dtx = e.clientX; dty = e.clientY;
    if (!shown) { dx = dtx; dy = dty; }
    var show = !hide;
    if (show !== shown) { shown = show; dot.classList.toggle('on', show); }
    if (!draf) draf = requestAnimationFrame(dtick);
  }
  document.addEventListener('mouseleave', function () { if (dot) { shown = false; dot.classList.remove('on'); } });
  document.addEventListener('mousemove', function (e) {
    var t = e.target.closest ? e.target : e.target.parentElement;
    moveDot(e, !!(t && t.closest('#work-bento .cell, a, button, select, input, textarea, label, [role=button]')));
    var c = t && t.closest('#work-bento .cell');
    var onLink = t && t.closest('#work-bento a');
    setCard(c && !onLink ? c : null, e);
    if (card) move(e);
  }, { passive: true });
  document.addEventListener('mouseleave', function (e) { setCard(null, e); });
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('#work-bento .cell');
    if (!c || e.target.closest('a')) return;
    var a = c.closest('.cs').querySelector('a.more');
    if (a) location.href = a.getAttribute('href');
  });
})();
