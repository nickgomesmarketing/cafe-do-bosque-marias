/* Neve do Natal em pseudo-3D: três camadas de profundidade (longe = pequeno, lento e nítido; perto = grande, rápido e desfocado). */
(function () {
  var sec = document.getElementById('natal');
  if (!sec) { return; }
  var reduz = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0';
  sec.insertBefore(cv, sec.firstChild);
  var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, flocos = [], visivel = true, raf = 0, t0 = 0, mx = 0, alvoMx = 0;

  function novo(aleatorioY) {
    var z = Math.pow(Math.random(), 1.6);                    // 0 = longe, 1 = perto (a maioria fica longe)
    return { x: Math.random() * W, y: aleatorioY ? Math.random() * H : -20 - Math.random() * 60, z: z,
             r: 1.2 + z * 7, v: 18 + z * 70, fase: Math.random() * 6.28, bal: 8 + z * 26, a: 0.45 + z * 0.4 };
  }
  function medir() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = sec.clientWidth; H = sec.clientHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var n = Math.round(Math.min(220, Math.max(50, W * H / 4800)));
    while (flocos.length < n) { flocos.push(novo(true)); }
    flocos.length = n;
  }
  function desenha(f) {
    var x = f.x + Math.sin(f.fase) * f.bal + mx * f.z * 40, y = f.y;
    var g = ctx.createRadialGradient(x, y, 0, x, y, f.r * (f.z > 0.6 ? 1.9 : 1.3));
    g.addColorStop(0, 'rgba(255,255,255,' + f.a + ')');
    g.addColorStop(f.z > 0.6 ? 0.35 : 0.6, 'rgba(255,255,255,' + f.a * 0.8 + ')');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, f.r * (f.z > 0.6 ? 1.9 : 1.3), 0, 6.283); ctx.fill();   // perto: borda suave, como fora de foco
  }
  function quadro(t) {
    if (!visivel) { raf = 0; return; }
    var dt = Math.min(0.05, (t - t0) / 1000 || 0.016); t0 = t;
    mx += (alvoMx - mx) * 0.04;
    ctx.clearRect(0, 0, W, H);
    // desenha do mais longe para o mais perto
    flocos.sort(function (a, b) { return a.z - b.z; });
    for (var i = 0; i < flocos.length; i++) {
      var f = flocos[i];
      f.y += f.v * dt; f.fase += dt * (0.6 + f.z * 0.9);
      if (f.y > H + 20) { flocos[i] = novo(false); flocos[i].x = Math.random() * W; continue; }
      desenha(f);
    }
    raf = requestAnimationFrame(quadro);
  }
  function parado() { ctx.clearRect(0, 0, W, H); flocos.forEach(function (f) { f.y = Math.random() * H; desenha(f); }); }

  medir();
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { medir(); if (reduz) { parado(); } }, 150); });
  sec.addEventListener('pointermove', function (e) { var r = sec.getBoundingClientRect(); alvoMx = ((e.clientX - r.left) / r.width - 0.5) * 2; });
  sec.addEventListener('pointerleave', function () { alvoMx = 0; });
  if (reduz) { parado(); return; }                            // quem prefere menos movimento vê a neve parada
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visivel = es[0].isIntersecting; if (visivel && !raf) { t0 = performance.now(); raf = requestAnimationFrame(quadro); } }, { threshold: 0 }).observe(sec);
  }
  document.addEventListener('visibilitychange', function () { visivel = !document.hidden; if (visivel && !raf) { t0 = performance.now(); raf = requestAnimationFrame(quadro); } });
  raf = requestAnimationFrame(quadro);
})();
