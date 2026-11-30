/* Aviso de cookies / privacidade (LGPD). Guarda a escolha em localStorage (cdb_consent).
   Futuras ferramentas não essenciais (ex.: analytics) só devem carregar se window.cdbConsent() === 'todos'. */
(function () {
  var KEY = 'cdb_consent', VER = 1;
  function ler() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.v === VER ? o : null; } catch (e) { return null; } }
  function gravar(c) { try { localStorage.setItem(KEY, JSON.stringify({ v: VER, escolha: c, em: new Date().toISOString() })); } catch (e) {} }
  window.cdbConsent = function () { var o = ler(); return o ? o.escolha : null; };
  var css = '#cdb-ck{position:fixed;left:16px;bottom:16px;right:16px;max-width:560px;z-index:2147483000;background:#2B2118;color:#F6EFE2;border-radius:16px;padding:18px 20px;box-shadow:0 12px 40px rgba(0,0,0,.35);font:14px/1.5 Mulish,system-ui,sans-serif}' +
    '#cdb-ck b{display:block;font-size:16px;margin-bottom:4px}#cdb-ck a{color:#F6D9A8;text-decoration:underline}' +
    '#cdb-ck .r{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}' +
    '#cdb-ck button{font:inherit;font-weight:700;border-radius:999px;padding:10px 18px;cursor:pointer;border:1.5px solid #F6EFE2;background:transparent;color:#F6EFE2}' +
    '#cdb-ck button.ok{background:#A4231C;border-color:#A4231C;color:#fff}' +
    '#cdb-ck button:focus-visible{outline:3px solid #F6D9A8;outline-offset:2px}';
  function abrir() {
    if (document.getElementById('cdb-ck')) return;
    var st = document.createElement('style'); st.id = 'cdb-ck-css'; st.textContent = css; document.head.appendChild(st);
    var d = document.createElement('div'); d.id = 'cdb-ck'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Aviso de cookies e privacidade');
    d.innerHTML = '<b>Sua privacidade importa</b>Usamos cookies e armazenamento do navegador essenciais para o site funcionar (ex.: acompanhar sua reserva ou fila). Ao aceitar, você concorda também com cookies de preferência e eventuais medições de uso, conforme nossa <a href="privacidade.html">Política de Privacidade e Cookies</a>.' +
      '<div class="r"><button class="ok" type="button" data-c="todos">Aceitar</button><button type="button" data-c="essenciais">Apenas essenciais</button></div>';
    d.addEventListener('click', function (e) {
      var c = e.target && e.target.getAttribute && e.target.getAttribute('data-c');
      if (c) { gravar(c); d.remove(); document.dispatchEvent(new CustomEvent('cdb-consent', { detail: c })); }
    });
    document.body.appendChild(d);
  }
  function init() {
    if (!ler()) abrir();
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-cookies]');
      if (t) { e.preventDefault(); abrir(); }
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
