/* Bosquinho, assistente virtual do Café do Bosque Maria's.
   Script único, usado por todas as páginas do site (monta o próprio visual). */
(function () {
  if (window.__bosquinho) { return; }
  window.__bosquinho = true;

  var WA = 'https://wa.me/message/5DKFRZGZQELSH1';
  var T = {
    horarios: { label: 'Horários', text: 'Com todo carinho! Estamos abertos:\nQuarta a sexta: 8h30 às 17h\nSábado: 7h30 às 17h30\nDomingo: 7h30 às 12h30\nSegunda e terça ficamos fechados, descansando o forno. 🤎', href: 'horarios.html', linkLabel: 'Ver todos os horários' },
    valores: { label: 'Valores do café colonial', text: 'O café colonial tem mais de 60 itens, com bebidas inclusas:\nAdulto: R$ 75,00\nCriança de 5 a 10 anos: R$ 45,00\nIdoso a partir de 75 anos: R$ 45,00\nBariátrica, com carteirinha: R$ 55,00\nCriança até 4 anos não paga. 🥰', href: 'cafe-colonial.html', linkLabel: 'Conhecer o café colonial' },
    quando: { label: 'Quando tem café colonial?', text: 'Aos sábados e domingos, das 7h30 às 12h30, e também nos feriados. Vai ser um prazer receber você! ☕', href: 'cafe-colonial.html', linkLabel: 'Ver detalhes' },
    chegar: { label: 'Como chegar', text: 'A gente fica na Avenida Cinco, 932, no Bosque dos Eucaliptos, em Nova Odessa. Pode vir, o caminho é lindo! 🌿', href: 'https://www.google.com/maps/search/?api=1&query=Avenida+Cinco,+932,+Bosque+dos+Eucaliptos,+Nova+Odessa,+SP', linkLabel: 'Abrir rota no Google Maps' },
    reservar: { label: 'Reservar mesa', text: 'Trabalhamos com reservas antecipadas e limitadas, para você garantir a sua mesa:\n☕ 8h: café colonial\n🍽️ 12h30: almoço\n☕ 15h: café à la carte\nA reserva é garantida com um sinal de R$ 50,00 via Pix, que é descontado do seu consumo. Tem 30 minutos de tolerância. Faça o pedido pelo site e a equipe responde em até 3 horas. 🤎', href: 'reservar-mesa.html', linkLabel: 'Reservar mesa' },
    fila: { label: 'Fila de espera', text: 'Sem reserva? A gente também atende por ordem de chegada. Ao chegar, leia o QR Code na entrada, entre na fila pelo celular e acompanhe a sua posição. Avisamos no WhatsApp quando a mesa estiver pronta.', href: 'fila-de-espera.html', linkLabel: 'Ver como funciona' },
    bolos: { label: 'Bolos decorados', text: 'Os nossos bolos decorados são feitos à mão pela Gabi, com muito carinho. O prazo é de 3 dias úteis, e não há valor mínimo. Você conta o tema e a data da comemoração pelo WhatsApp e a equipe cuida do resto.', href: 'bolos-decorados.html', linkLabel: 'Ver bolos decorados' },
    encomendas: { label: 'Encomendas', text: 'Para encomendar os nossos produtos, é só chamar a equipe pelo WhatsApp. O prazo é de 3 dias úteis e não há valor mínimo. 🥖', href: WA, linkLabel: 'Fazer encomenda no WhatsApp' },
    kids: { label: 'Espaço kids', text: 'Temos um espaço kids para a criançada brincar enquanto os adultos tomam café com calma. Criança até 4 anos não paga o café colonial. 🧒', href: 'espaco-kids.html', linkLabel: 'Conhecer o espaço kids' },
    pessoa: { label: 'Falar com uma pessoa', text: 'Claro! A nossa equipe atende você pelo WhatsApp, com todo prazer. 🤎', href: WA, linkLabel: 'Abrir o WhatsApp' }
  };
  T.chegar.href = 'https://www.google.com/maps/search/?api=1&query=Avenida+Cinco,+932,+Bosque+dos+Eucaliptos,+Nova+Odessa,+SP';
  var TOPICS = [T.horarios, T.valores, T.quando, T.chegar, T.reservar, T.fila, T.bolos, T.encomendas, T.kids, T.pessoa];

  /* respostas para perguntas digitadas; o que não é para o Bosquinho responder sozinho vai para a equipe */
  function limpa(t) { return t.toLowerCase().normalize('NFD').replace(/\p{M}/gu, ''); }
  function equipe(t) { return { text: t, href: WA, linkLabel: 'Falar com a equipe no WhatsApp' }; }
  var REGRAS = [
    [/estacion|parar o carro|vaga (de|para) (carro|moto)|manobr/, function () { return equipe('Sobre isso é melhor a nossa equipe te explicar direitinho, para não te passar nada errado. Chama a gente no WhatsApp, por favor? 🤎'); }],
    [/vegan|vegetarian|gluten|celiac|lactose|alergi|intoleranc|restricao alimentar/, function () { return equipe('Para opções veganas, sem glúten ou outras restrições, a nossa equipe consegue te orientar com segurança. Chama a gente no WhatsApp, por favor? 🤎'); }],
    [/politic|eleicao|president|partido|religi|igreja|deus|jesus|evangel|catolic|umbanda|candomble|espirit/, function () { return equipe('Esse é um assunto sobre o qual prefiro não conversar por aqui. Se quiser, a nossa equipe fica feliz em conversar com você pelo WhatsApp. 🤎'); }],
    [/pagamento|cartao|dinheiro|pix|vale refeicao/, function (q) { return /pix|sinal|reserv/.test(q) ? T.reservar : equipe('As formas de pagamento a nossa equipe te passa certinho pelo WhatsApp. 🤎'); }],
    [/\bpets?\b|cachorr|\bcao\b|\bcaes\b|gatinh|animais|animal de estimacao/, function () { return { text: 'Sim, aceitamos pets! 🐶 Vai ser um prazer receber o seu companheiro.' }; }],
    [/acessib|rampa|cadeira de rodas|cadeirante|mobilidade|banheiro adaptado|idoso.*(escada|acesso)/, function () { return { text: 'Sim! Temos rampa de acesso e banheiro adaptado. Se quiser, avise na reserva que alguém usa cadeira de rodas, para deixarmos uma mesa de fácil acesso preparada.', href: 'reservar-mesa.html', linkLabel: 'Fazer reserva' }; }],
    [/chuva|chover|cobert|molhar/, function () { return { text: 'Temos área coberta, então dá para vir mesmo em dia de chuva. ☔' }; }],
    [/wi-?fi|wifi|internet|tomada|notebook|trabalhar|home office/, function () { return { text: 'Temos Wi-Fi e tomadas, sim! Dá para trabalhar com um cafezinho. 💻☕' }; }],
    [/viagem|para levar|pra levar|embalagem|\bleva\b/, function () { return { text: 'Vendemos para levar, sim! Pães, bolos, doces e o que mais você quiser, com embalagem. 🥖' }; }],
    [/acucar|diet|\bzero\b/, function () { return { text: 'Temos opções sem açúcar, sim! Para saber quais estão disponíveis no dia, é só perguntar para a equipe.', href: WA, linkLabel: 'Perguntar no WhatsApp' }; }],
    [/levar bolo|trazer bolo|bolo de fora|doce de fora|comida de fora|bebida de fora|decorac|enfeite|balao/, function () { return { text: 'Pode trazer a decoração da comemoração, combinando antes com a equipe. Só não é permitida a entrada de alimentos e bebidas de fora, incluindo bolos e doces. Se quiser, a gente faz o bolo para você! 🎂', href: 'bolos-decorados.html', linkLabel: 'Ver bolos decorados' }; }],
    [/crianc|kids|infantil|brinc|filho|bebe|cadeirao/, function () { return T.kids; }],
    [/reserv|sinal|desmarc|cancel|mesa para|agendar/, function () { return T.reservar; }],
    [/fila|espera|qr|senha/, function () { return T.fila; }],
    [/encomend|prazo|entrega|salgad|torta|natal/, function () { return /bolo/.test(arguments[0]) ? T.bolos : T.encomendas; }],
    [/bolo/, function () { return T.bolos; }],
    [/horario|aberto|abre|fecha|funcion|que horas|domingo|sabado|segunda|terca/, function () { return T.horarios; }],
    [/colonial.*(quando|dia|tem)|quando.*colonial|tem colonial/, function () { return T.quando; }],
    [/preco|valor|quanto|custa|colonial|cardapio/, function () { return T.valores; }],
    [/onde|endereco|chegar|localiz|mapa|rota|fica/, function () { return T.chegar; }],
    [/pessoa|atendente|humano|whats|falar com|telefone|contato/, function () { return T.pessoa; }],
    [/^(oi|ola|opa|bom dia|boa tarde|boa noite|e ai)\b/, function () { return { text: 'Oi, tudo bem? 🤎 Que bom ter você por aqui! Como posso ajudar?' }; }],
    [/obrigad|valeu|gratidao/, function () { return { text: 'Imagina, foi um prazer! Estamos esperando você por aqui. 🌿' }; }]
  ];
  function responder(q) {
    var n = limpa(q);
    for (var i = 0; i < REGRAS.length; i++) { if (REGRAS[i][0].test(n)) { return REGRAS[i][1](n); } }
    return equipe('Hum, essa eu ainda não sei responder sozinho. 🤎 Mas a nossa equipe vai adorar te ajudar pelo WhatsApp!');
  }
  var HELLO = 'Oi! Eu sou o Bosquinho, assistente virtual do Café do Bosque Maria’s. Sobre o que você quer saber? Pode tocar em uma opção ou escrever a sua pergunta. 🤎';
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
    '#bq .bq-form{display:flex;gap:8px;padding:10px 12px;border-top:1px solid #E6DAC3;background:#FBF7EE;flex:none}' +
    '#bq .bq-in{flex:1;min-width:0;min-height:46px;border:1.5px solid #B9A88A;border-radius:999px;padding:0 16px;font:16px/1.2 inherit;font-family:inherit;background:#fff;color:#2B2118}' +
    '#bq .bq-send{width:46px;height:46px;border:0;border-radius:50%;background:#A3211B;color:#fff;cursor:pointer;display:flex;align-items:center;justify-content:center;flex:none}' +
    '#bq .bq-send:hover{background:#8E1B16}' +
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
    '<div class="bq-log" role="log" aria-live="polite"></div>' +
    '<form class="bq-form" autocomplete="off"><input class="bq-in" type="text" maxlength="200" placeholder="Escreva a sua pergunta…" aria-label="Escreva a sua pergunta"><button type="submit" class="bq-send" aria-label="Enviar"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l16-8-6 16-3-7-7-1z"></path></svg></button></form></section>' +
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
  var form = root.querySelector('.bq-form'), campo = root.querySelector('.bq-in');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var q = campo.value.trim();
    if (!q || busy) { return; }
    campo.value = '';
    clearChips();
    el('bq-m bq-user', q);
    var r = responder(q);
    later(function () { say(r.text, r); }, calmo ? 0 : 350);
  });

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
