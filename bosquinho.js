/* Bosquinho, assistente virtual do Café do Bosque Maria's.
   Script único, usado por todas as páginas do site (monta o próprio visual). */
(function () {
  if (window.__bosquinho) { return; }
  window.__bosquinho = true;

  var WA = 'https://wa.me/message/5DKFRZGZQELSH1';
  var TOPICS = [
    { label: 'Horários', text: 'Quarta a sexta: 8h30 às 17h\nSábado: 7h30 às 17h30\nDomingo: 7h30 às 12h30\nSegunda e terça estamos fechados.', href: 'horarios.html', linkLabel: 'Ver todos os horários' },
    { label: 'Valores do café colonial', text: 'Adulto: R$ 75,00\nCriança de 5 a 10 anos: R$ 45,00\nIdoso a partir de 75 anos: R$ 45,00\nBariátrica, com carteirinha: R$ 55,00\nSão mais de 60 itens, com bebidas inclusas.', href: 'cafe-colonial.html', linkLabel: 'Conhecer o café colonial' },
    { label: 'Quando tem café colonial?', text: 'Aos sábados e domingos, das 7h30 às 12h30, e também nos feriados.', href: 'cafe-colonial.html', linkLabel: 'Ver detalhes' },
    { label: 'Como chegar', text: 'Estamos na Avenida Cinco, 520, no Bosque dos Eucaliptos, em Nova Odessa.', href: 'https://maps.app.goo.gl/G3EwEH6C3pj4SuEk9', linkLabel: 'Abrir rota no Google Maps' },
    { label: 'Bolos decorados', text: 'Os bolos decorados são feitos à mão pela Gabi. Para encomendar, fale com a equipe pelo WhatsApp e conte o tema e a data da comemoração.', href: 'bolos-decorados.html', linkLabel: 'Ver bolos decorados' },
    { label: 'Reservar mesa', text: 'Para garantir uma mesa em um dia e horário, peça a sua reserva na aba Reservar mesa. A nossa equipe confirma pelo seu WhatsApp.', href: 'reservar-mesa.html', linkLabel: 'Reservar mesa' },
    { label: 'Fila de espera', text: 'Sem reserva? Ao chegar, leia o QR Code na entrada, entre na fila pelo celular e acompanhe a sua posição. A gente avisa no WhatsApp quando a mesa estiver pronta.', href: 'fila-de-espera.html', linkLabel: 'Ver como funciona' },
    { label: 'Encomendas', text: 'Para encomendas dos nossos produtos, pedimos dois dias úteis de antecedência. Você combina tudo com a equipe pelo WhatsApp.', href: WA, linkLabel: 'Fazer encomenda no WhatsApp' },
    { label: 'Falar com uma pessoa', text: 'Claro! A nossa equipe atende você pelo WhatsApp.', href: WA, linkLabel: 'Abrir o WhatsApp' }
  ];
  var HELLO = 'Oi! Eu sou o Bosquinho, assistente virtual do Café do Bosque Maria’s. Sobre o que você quer saber?';
  var calmo = false;
  try { calmo = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { }

  var css = '' +
    '#bq{position:fixed;right:18px;bottom:18px;z-index:2000;font-family:"Mulish",system-ui,sans-serif;color:#2B2118;line-height:1.5;display:flex;flex-direction:column;align-items:flex-end;gap:12px;pointer-events:none}' +
    '#bq *{box-sizing:border-box}#bq>*{pointer-events:auto}' +
    '#bq .bq-fab{min-height:56px;padding:8px 22px 8px 10px;border:0;border-radius:999px;background:#3F5A2E;color:#F6EFE2;font:700 15px/1.2 inherit;font-family:inherit;cursor:pointer;display:flex;align-items:center;gap:10px;box-shadow:0 10px 28px rgba(43,33,24,.3)}' +
    '#bq .bq-fab:hover{background:#344C26}' +
    '#bq .bq-ico{width:40px;height:40px;border-radius:50%;background:#F6EFE2;display:flex;align-items:center;justify-content:center;flex:none;position:relative}' +
    '#bq .bq-panel{width:min(390px,calc(100vw - 28px));height:min(620px,calc(100vh - 100px));height:min(620px,calc(100dvh - 100px));background:#FBF7EE;border:1px solid #E6DAC3;border-radius:20px;box-shadow:0 18px 50px rgba(43,33,24,.28);display:flex;flex-direction:column;overflow:hidden;transform-origin:bottom right;animation:bqIn .22s ease-out}' +
    '#bq .bq-panel[hidden]{display:none}' +
    '@keyframes bqIn{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}' +
    '#bq .bq-head{background:#3F5A2E;color:#F6EFE2;padding:12px 8px 12px 16px;display:flex;align-items:center;gap:12px;flex:none}' +
    '#bq .bq-head .bq-ico{width:44px;height:44px}' +
    '#bq .bq-on{position:absolute;right:-1px;bottom:-1px;width:12px;height:12px;border-radius:50%;background:#7BC96F;border:2px solid #3F5A2E}' +
    '#bq .bq-nome{font-family:"Cormorant Garamond",serif;font-weight:700;font-size:22px;line-height:1.1}' +
    '#bq .bq-sub{font-size:12px;color:#E3EAD6;min-height:18px}' +
    '#bq .bq-x{width:44px;height:44px;border:0;background:transparent;color:#F6EFE2;cursor:pointer;display:flex;align-items:center;justify-content:center;border-radius:50%;flex:none}' +
    '#bq .bq-x:hover{background:rgba(255,255,255,.12)}' +
    '#bq .bq-log{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:16px 14px 18px;display:flex;flex-direction:column;gap:10px;scroll-behavior:smooth;background:#FBF7EE}' +
    '#bq .bq-m{max-width:86%;padding:10px 14px;font-size:15px;white-space:pre-line;word-wrap:break-word;animation:bqMsg .2s ease-out}' +
    '@keyframes bqMsg{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}' +
    '#bq .bq-bot{align-self:flex-start;background:#F1E7D2;border-radius:4px 16px 16px 16px}' +
    '#bq .bq-user{align-self:flex-end;background:#A3211B;color:#fff;border-radius:16px 4px 16px 16px}' +
    '#bq .bq-link{align-self:flex-start;font-size:14px;font-weight:700;color:#8E1B16;padding:6px 2px;text-decoration:underline;text-underline-offset:3px;animation:bqMsg .2s ease-out}' +
    '#bq .bq-dots{align-self:flex-start;background:#F1E7D2;border-radius:4px 16px 16px 16px;padding:14px 16px;display:flex;gap:5px;animation:bqMsg .2s ease-out}' +
    '#bq .bq-dots i{width:8px;height:8px;border-radius:50%;background:#7C6B57;display:block;animation:bqDot 1.1s infinite ease-in-out}' +
    '#bq .bq-dots i:nth-child(2){animation-delay:.16s}#bq .bq-dots i:nth-child(3){animation-delay:.32s}' +
    '@keyframes bqDot{0%,70%,100%{transform:translateY(0);opacity:.45}35%{transform:translateY(-5px);opacity:1}}' +
    '#bq .bq-chips{display:flex;flex-wrap:wrap;gap:8px;padding-top:4px;animation:bqMsg .25s ease-out}' +
    '#bq .bq-chip{min-height:40px;padding:7px 14px;border-radius:999px;border:1.5px solid #3F5A2E;background:#fff;color:#2F4522;font-family:inherit;font-size:14px;font-weight:700;cursor:pointer}' +
    '#bq .bq-chip:hover{background:#3F5A2E;color:#F6EFE2}' +
    '#bq button:focus-visible,#bq a:focus-visible{outline:3px solid #A3211B;outline-offset:2px}' +
    '@media (max-width:520px){#bq{right:0;bottom:0;left:0;padding:0;align-items:stretch}' +
    '#bq .bq-panel{width:100%;height:calc(100vh - 16px);height:calc(100dvh - 16px);border-radius:20px 20px 0 0;border-bottom:0;margin:0}' +
    '#bq .bq-fab{align-self:flex-end;margin:0 14px 14px 0}#bq.aberto .bq-fab{display:none}}' +
    '@media print{#bq{display:none}}';

  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  var leaf = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3F5A2E" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19c0-8 5-13 14-14 0 9-5 14-14 14z"></path><path d="M5 19l8-8"></path></svg>';
  var root = document.createElement('div'); root.id = 'bq';
  root.innerHTML = '' +
    '<section class="bq-panel" role="dialog" aria-label="Bosquinho, assistente virtual" hidden>' +
    '<div class="bq-head"><span class="bq-ico">' + leaf + '<span class="bq-on"></span></span>' +
    '<div style="flex:1;min-width:0"><div class="bq-nome">Bosquinho</div><div class="bq-sub" aria-live="off">Assistente virtual do Maria’s</div></div>' +
    '<button type="button" class="bq-x" aria-label="Fechar assistente"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"></path></svg></button></div>' +
    '<div class="bq-log" role="log" aria-live="polite"></div></section>' +
    '<button type="button" class="bq-fab" aria-expanded="false"><span class="bq-ico">' + leaf + '</span>Fale com o Bosquinho</button>';
  document.body.appendChild(root);

  var panel = root.querySelector('.bq-panel'), log = root.querySelector('.bq-log'),
    fab = root.querySelector('.bq-fab'), sub = root.querySelector('.bq-sub'), SUB = sub.textContent;
  var started = false, busy = false, timers = [];

  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }
  function down() { log.scrollTop = log.scrollHeight; }
  function el(cls, txt, tag) { var e = document.createElement(tag || 'div'); e.className = cls; if (txt != null) { e.textContent = txt; } log.appendChild(e); down(); return e; }
  function clearChips() { var c = log.querySelector('.bq-chips'); if (c) { c.remove(); } }
  function setBusy(b) { busy = b; sub.textContent = b ? 'digitando…' : SUB; }

  function chips() {
    var box = document.createElement('div'); box.className = 'bq-chips';
    TOPICS.forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'bq-chip'; b.textContent = t.label;
      b.addEventListener('click', function () { pick(t); });
      box.appendChild(b);
    });
    log.appendChild(box); down();
  }

  /* mostra "digitando…", depois escreve a resposta palavra por palavra */
  function say(text, topic) {
    setBusy(true);
    var dots = document.createElement('div'); dots.className = 'bq-dots'; dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = '<i></i><i></i><i></i>'; log.appendChild(dots); down();
    var espera = calmo ? 400 : Math.min(700 + text.length * 7, 1700);
    later(function () {
      dots.remove();
      var m = el('bq-m bq-bot', ''), words = text.split(/(\s+)/), i = 0;
      function fim() {
        m.textContent = text;
        if (topic && topic.href) {
          var a = el('bq-link', topic.linkLabel + ' →', 'a'); a.href = topic.href;
          if (/^https?:/.test(topic.href)) { a.target = '_blank'; a.rel = 'noopener'; }
        }
        setBusy(false);
        later(chips, calmo ? 0 : 250);
      }
      if (calmo) { fim(); return; }
      (function passo() {
        if (i >= words.length) { fim(); return; }
        m.textContent += words[i++]; down();
        later(passo, /\s/.test(words[i - 1]) ? 0 : 38);
      })();
    }, espera);
  }

  function pick(t) {
    if (busy) { return; }
    clearChips();
    el('bq-m bq-user', t.label);
    later(function () { say(t.text, t); }, calmo ? 0 : 350);
  }

  function open() {
    panel.hidden = false; root.classList.add('aberto'); fab.setAttribute('aria-expanded', 'true');
    if (!started) { started = true; later(function () { say(HELLO, null); }, 250); }
    else { down(); }
    later(function () { root.querySelector('.bq-x').focus({ preventScroll: true }); }, 30);
  }
  function close() {
    panel.hidden = true; root.classList.remove('aberto'); fab.setAttribute('aria-expanded', 'false'); fab.focus({ preventScroll: true });
  }
  fab.addEventListener('click', function () { if (panel.hidden) { open(); } else { close(); } });
  root.querySelector('.bq-x').addEventListener('click', close);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !panel.hidden) { close(); } });
})();
