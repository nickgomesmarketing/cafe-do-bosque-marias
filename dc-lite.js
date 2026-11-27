/* dc-lite: pequeno motor de templates para as páginas do protótipo.
   Interpreta <sc-if>, <sc-for> e {{valores}} e atualiza a tela sem recarregar. */
(function () {
  function DCLogic(props) { this.props = props || {}; this.state = {}; }
  DCLogic.prototype.setState = function (p) {
    Object.assign(this.state, p);
    if (this.__mount) { this.__mount.schedule(); }
  };
  window.DCLogic = DCLogic;

  var SINGLE = /^\{\{\s*([\w$.]+)\s*\}\}$/;
  function get(scope, path) {
    var parts = path.split('.'); var v = scope;
    for (var i = 0; i < parts.length; i++) { if (v == null) { return undefined; } v = v[parts[i]]; }
    return v;
  }
  function interp(str, scope) {
    return str.replace(/\{\{\s*([\w$.]+)\s*\}\}/g, function (_, p) { var v = get(scope, p); return v == null || v === false ? '' : String(v); });
  }
  function value(str, scope) {
    var m = SINGLE.exec((str || '').trim());
    return m ? get(scope, m[1]) : interp(str || '', scope);
  }

  function build(node, scope, out) {
    if (node.nodeType === 3) { out.appendChild(document.createTextNode(interp(node.nodeValue, scope))); return; }
    if (node.nodeType !== 1) { return; }
    var tag = node.localName;
    if (tag === 'helmet') { return; }
    if (tag === 'sc-if') {
      if (value(node.getAttribute('value'), scope)) { kids(node, scope, out); }
      return;
    }
    if (tag === 'sc-for') {
      var list = value(node.getAttribute('list'), scope) || []; var as = node.getAttribute('as');
      list.forEach(function (item) { var sub = Object.create(scope); sub[as] = item; kids(node, sub, out); });
      return;
    }
    var el = document.createElementNS(node.namespaceURI, node.localName);
    var handlers = {};
    for (var i = 0; i < node.attributes.length; i++) {
      var a = node.attributes[i]; var name = a.name;
      if (name.indexOf('hint-') === 0) { continue; }
      if (name.length > 2 && name.slice(0, 2) === 'on') {
        var m = SINGLE.exec(a.value.trim());
        if (m) { var fn = get(scope, m[1]); if (typeof fn === 'function') { handlers[name.slice(2).toLowerCase()] = fn; } }
        continue;
      }
      el.setAttribute(name === 'data-dc-src' ? 'src' : name, interp(a.value, scope));
    }
    el.__h = handlers;
    kids(node, scope, el);
    out.appendChild(el);
  }
  function kids(node, scope, out) { for (var c = node.firstChild; c; c = c.nextSibling) { build(c, scope, out); } }

  function bind(el, ev) {
    if (el.__b && el.__b[ev]) { return; }
    el.__b = el.__b || {};
    el.__b[ev] = true;
    el.addEventListener(ev, function (e) { var f = el.__h && el.__h[ev]; if (f) { f(e); } });
  }
  function sync(oldEl, newEl) {
    oldEl.__h = newEl.__h;
    for (var ev in newEl.__h) { bind(oldEl, ev); }
    var i;
    for (i = oldEl.attributes.length - 1; i >= 0; i--) {
      var n = oldEl.attributes[i].name;
      if (!newEl.hasAttribute(n)) { oldEl.removeAttribute(n); }
    }
    for (i = 0; i < newEl.attributes.length; i++) {
      var at = newEl.attributes[i];
      if (oldEl.getAttribute(at.name) !== at.value) { oldEl.setAttribute(at.name, at.value); }
    }
    if (oldEl.localName === 'input' && document.activeElement !== oldEl) { oldEl.value = newEl.getAttribute('value') || ''; }
  }
  function patch(oldP, newP) {
    var o = oldP.firstChild, n = newP.firstChild;
    while (n) {
      var nn = n.nextSibling;
      if (!o) { adopt(n); oldP.appendChild(n); }
      else if (o.nodeType === 3 && n.nodeType === 3) { if (o.nodeValue !== n.nodeValue) { o.nodeValue = n.nodeValue; } o = o.nextSibling; }
      else if (o.nodeType === 1 && n.nodeType === 1 && o.localName === n.localName && o.namespaceURI === n.namespaceURI) { sync(o, n); patch(o, n); o = o.nextSibling; }
      else { adopt(n); oldP.replaceChild(n, o); o = n.nextSibling; }
      n = nn;
    }
    while (o) { var nx = o.nextSibling; oldP.removeChild(o); o = nx; }
  }
  function adopt(el) {
    if (el.nodeType !== 1) { return; }
    for (var ev in (el.__h || {})) { bind(el, ev); }
    for (var c = el.firstChild; c; c = c.nextSibling) { adopt(c); }
  }

  DCLogic.mount = function (Component) {
    var host = document.querySelector('x-dc');
    var tpl = document.createElement('div');
    while (host.firstChild) { tpl.appendChild(host.firstChild); }
    var inst = new Component({});
    var pending = false;
    function render(first) {
      var vals = inst.renderVals();
      var scope = Object.create(vals);
      var frag = document.createElement('div');
      kids(tpl, scope, frag);
      if (first) { while (frag.firstChild) { var c = frag.firstChild; adopt(c); host.appendChild(c); } }
      else { patch(host, frag); }
    }
    inst.__mount = { schedule: function () { if (pending) { return; } pending = true; requestAnimationFrame(function () { pending = false; render(false); }); } };
    render(true);
  };
})();
