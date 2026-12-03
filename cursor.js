(function () {
  if (!window.matchMedia('(hover:hover) and (pointer:fine)').matches) return;
  var reduce = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  var st = document.createElement('style');
  st.textContent =
    '.cursor-dot{position:fixed;left:0;top:0;z-index:100;width:16px;height:16px;border-radius:259px;background:#000;pointer-events:none;opacity:0;transition:opacity .2s ease;will-change:transform}' +
    '.cursor-dot.on{opacity:1}' +
    'html.has-dot,html.has-dot *{cursor:none}' +
    'html.has-dot a,html.has-dot button,html.has-dot select,html.has-dot input,html.has-dot textarea,html.has-dot label,html.has-dot [role=button]{cursor:pointer}' +
    'html.has-dot .im,html.has-dot .im *{cursor:zoom-in}';
  document.head.appendChild(st);

  var dot = null, dx = 0, dy = 0, tx = 0, ty = 0, raf = 0, shown = false;
  function tick() {
    dx += (tx - dx) * (reduce ? 1 : 0.55);
    dy += (ty - dy) * (reduce ? 1 : 0.55);
    dot.style.transform = 'translate(' + dx + 'px,' + dy + 'px) translate(-50%,-50%)';
    raf = (Math.abs(tx - dx) + Math.abs(ty - dy) > 0.1) ? requestAnimationFrame(tick) : 0;
  }
  document.addEventListener('mousemove', function (e) {
    if (!dot) {
      dot = document.createElement('div');
      dot.className = 'cursor-dot';
      dot.setAttribute('aria-hidden', 'true');
      document.documentElement.appendChild(dot);
      document.documentElement.classList.add('has-dot');
    }
    tx = e.clientX; ty = e.clientY;
    if (!shown) { dx = tx; dy = ty; }
    var t = e.target.closest ? e.target : e.target.parentElement;
    var show = !(t && t.closest('a, button, select, input, textarea, label, [role=button], .im'));
    if (show !== shown) { shown = show; dot.classList.toggle('on', show); }
    if (!raf) raf = requestAnimationFrame(tick);
  }, { passive: true });
  document.addEventListener('mouseleave', function () {
    if (dot) { shown = false; dot.classList.remove('on'); }
  });
})();
