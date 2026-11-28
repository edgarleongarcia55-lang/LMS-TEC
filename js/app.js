/* app.js · utilidades compartidas de la interfaz:
   iconos, menú móvil, vistas, toast, menú de usuario, modales accesibles,
   editor de código con resaltado por lenguaje y carga de archivos.
   Todo lo de este archivo es solo interfaz: no habla con el servidor. */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  window.$ = $; window.$$ = $$;

  const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
  const visibles = root => $$(FOCUSABLE, root).filter(el => el.getClientRects().length);
  const sinMovimiento = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Iconos: <i data-i="home"></i> -> <svg class="ico">
  window.renderIcons = function (root = document) {
    $$('i[data-i]', root).forEach(i => {
      const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      s.setAttribute('class', 'ico');
      s.setAttribute('aria-hidden', 'true');
      s.setAttribute('focusable', 'false');
      s.innerHTML = `<use href="img/icons.svg#${i.dataset.i}"/>`;
      i.replaceWith(s);
    });
  };

  // Toast (se anuncia a lectores de pantalla)
  window.toast = function (msg) {
    let t = $('.toast');
    if (!t) {
      t = document.createElement('div'); t.className = 'toast';
      t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
      document.body.appendChild(t);
    }
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('show'), 3200);
  };

  // ---------- Modales accesibles ----------
  // Esc cierra, el foco queda atrapado dentro y al cerrar vuelve al elemento que lo abrió.
  // Uso: const m = initModal(document.querySelector('#miModal'), { focus: '#botonInicial' }); m.open(); m.close();
  window.initModal = function (modal, opts = {}) {
    const box = $('.modal-box', modal) || modal;
    if (!box.getAttribute('role')) box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.tabIndex = -1;
    let prev = null;
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      const f = visibles(box);
      if (!f.length) { e.preventDefault(); box.focus(); return; }
      const first = f[0], last = f[f.length - 1], dentro = box.contains(document.activeElement);
      if (e.shiftKey && (!dentro || document.activeElement === first || document.activeElement === box)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (!dentro || document.activeElement === last)) { e.preventDefault(); first.focus(); }
    };
    function open(volverA) {
      prev = volverA || document.activeElement;
      modal.classList.add('open');
      document.addEventListener('keydown', onKey, true);
      const ini = (opts.focus && $(opts.focus, box)) || visibles(box)[0] || box;
      ini.focus();
    }
    function close() {
      if (!modal.classList.contains('open')) return;
      modal.classList.remove('open');
      document.removeEventListener('keydown', onKey, true);
      if (prev && prev.focus && document.contains(prev)) prev.focus();
      if (opts.onClose) opts.onClose();
    }
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    return { open, close, isOpen: () => modal.classList.contains('open') };
  };

  // ---------- Menú lateral móvil ----------
  function initMenu() {
    const sb = $('.sidebar'), ov = $('.overlay'), bg = $('.burger');
    if (!sb || !bg) return;
    sb.setAttribute('aria-label', 'Menú principal');
    sb.id = sb.id || 'sidebar';
    bg.setAttribute('aria-controls', sb.id); bg.setAttribute('aria-expanded', 'false');
    const toggle = f => {
      const o = f ?? !sb.classList.contains('open');
      sb.classList.toggle('open', o); ov.classList.toggle('show', o);
      bg.setAttribute('aria-expanded', String(o));
    };
    bg.addEventListener('click', () => toggle());
    ov.addEventListener('click', () => toggle(false));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && sb.classList.contains('open')) { toggle(false); bg.focus(); }
    });
    window.closeMenu = () => toggle(false);
  }

  // ---------- Cambio de vistas (sidebar con data-view) ----------
  let lista = false; // evita mover el foco en la primera carga
  window.showView = function (name) {
    const vista = $('#v-' + name);
    $$('.view').forEach(v => v.classList.toggle('active', v.id === 'v-' + name));
    $$('.sidebar [data-view]').forEach(a => {
      const on = a.dataset.view === name;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    const t = $('#topTitle'); if (t && vista) t.textContent = vista.dataset.title || t.textContent;
    window.scrollTo({ top: 0, behavior: sinMovimiento() ? 'auto' : 'smooth' });
    if (window.closeMenu) closeMenu();
    // Al cambiar de vista el foco pasa al título, para que teclado y lector de pantalla no se pierdan
    if (lista && vista) { const h = $('h1,.banner', vista) || vista; h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true }); }
    history.replaceState(null, '', '#' + name);
  };
  function initViews(def) {
    document.addEventListener('click', e => {
      const a = e.target.closest('[data-view]'); if (!a) return;
      e.preventDefault(); showView(a.dataset.view);
    });
    const h = location.hash.slice(1);
    showView($('#v-' + h) ? h : def);
    lista = true;
  }

  // ---------- Sesión: menú de usuario y cierre con confirmación ----------
  const leerSesion = () => { try { return JSON.parse(sessionStorage.getItem('lms_user')); } catch (e) { return null; } };
  function cerrarSesion() {
    // BACKEND: cuando exista la API de autenticación, llamar aquí a su cierre de sesión antes de redirigir.
    sessionStorage.removeItem('lms_user');
    location.href = 'index.html';
  }
  function confirmarSalida(volverA) {
    let m = $('#logoutModal');
    if (!m) {
      m = document.createElement('div'); m.className = 'modal'; m.id = 'logoutModal';
      m.innerHTML = `<div class="modal-box" role="alertdialog" aria-labelledby="logoutTitle" aria-describedby="logoutMsg">
        <span class="circle" style="background:var(--navy);width:54px;height:54px;margin:auto;font-size:1.5rem"><i data-i="logout"></i></span>
        <h3 id="logoutTitle">¿Cerrar sesión?</h3>
        <p id="logoutMsg">Saldrás del panel y tendrás que iniciar sesión de nuevo.</p>
        <div class="actions" style="justify-content:center">
          <button type="button" class="btn btn-ghost" data-cancel>Cancelar</button>
          <button type="button" class="btn btn-primary" data-ok>Cerrar sesión</button>
        </div></div>`;
      document.body.appendChild(m); renderIcons(m);
      m._m = initModal(m, { focus: '[data-cancel]' });
      $('[data-cancel]', m).addEventListener('click', () => m._m.close());
      $('[data-ok]', m).addEventListener('click', cerrarSesion);
    }
    m._m.open(volverA);
  }
  function initUserMenu() {
    const btn = $('[data-logout]'), chip = btn && btn.closest('.user-chip');
    if (!chip) return;
    btn.removeAttribute('data-logout'); btn.removeAttribute('title');
    btn.setAttribute('aria-label', 'Menú de usuario'); btn.setAttribute('aria-haspopup', 'menu');
    btn.setAttribute('aria-expanded', 'false'); btn.setAttribute('aria-controls', 'userMenu');
    const u = leerSesion(), esProfesor = u ? u.role === 'profesor' : /profesor/i.test(location.pathname);
    const menu = document.createElement('div');
    menu.id = 'userMenu'; menu.className = 'user-menu'; menu.hidden = true;
    menu.setAttribute('role', 'menu'); menu.setAttribute('aria-label', 'Menú de usuario');
    menu.innerHTML = '<div class="um-head"><b></b><small></small></div>' +
      ($('#v-ayuda') ? '<button type="button" role="menuitem" data-view="ayuda"><i data-i="help"></i> Ayuda</button>' : '') +
      '<button type="button" role="menuitem" data-um-logout><i data-i="logout"></i> Cerrar sesión</button>';
    $('b', menu).textContent = (u && u.name) || (esProfesor ? 'Profesor' : 'Estudiante');
    $('small', menu).textContent = esProfesor ? 'Profesor' : 'Estudiante';
    chip.appendChild(menu); renderIcons(menu);

    const items = () => $$('[role=menuitem]', menu);
    const abrir = enfocar => { menu.hidden = false; btn.setAttribute('aria-expanded', 'true'); if (enfocar) items()[0].focus(); };
    const cerrar = volver => { if (menu.hidden) return; menu.hidden = true; btn.setAttribute('aria-expanded', 'false'); if (volver) btn.focus(); };
    btn.addEventListener('click', () => menu.hidden ? abrir(true) : cerrar(true));
    btn.addEventListener('keydown', e => { if (e.key === 'ArrowDown') { e.preventDefault(); abrir(true); } });
    menu.addEventListener('keydown', e => {
      const l = items(), i = l.indexOf(document.activeElement);
      if (e.key === 'ArrowDown') { e.preventDefault(); l[(i + 1) % l.length].focus(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); l[(i - 1 + l.length) % l.length].focus(); }
      else if (e.key === 'Home') { e.preventDefault(); l[0].focus(); }
      else if (e.key === 'End') { e.preventDefault(); l[l.length - 1].focus(); }
      else if (e.key === 'Tab') cerrar(false);
    });
    menu.addEventListener('click', e => {
      const it = e.target.closest('[role=menuitem]'); if (!it) return;
      cerrar(false);
      if (it.hasAttribute('data-um-logout')) confirmarSalida(btn);
    });
    document.addEventListener('click', e => { if (!chip.contains(e.target)) cerrar(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(true); });
  }

  // Enlace "Saltar al contenido" para teclado
  function initSkip() {
    const main = $('main.main'); if (!main) return;
    main.id = main.id || 'contenido'; main.tabIndex = -1;
    const a = document.createElement('a');
    a.href = '#contenido'; a.className = 'skip'; a.textContent = 'Saltar al contenido';
    a.addEventListener('click', e => { e.preventDefault(); main.focus(); });
    document.body.prepend(a);
  }

  // ---------- Editor de código con numeración y resaltado por lenguaje ----------
  const escH = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const STR = /"(?:\\.|[^"\\\n])*"?|'(?:\\.|[^'\\\n])*'?/.source;
  const STR_PY = /"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)/.source;
  const STR_JS = /`[\s\S]*?(?:`|$)/.source;
  const CM_HASH = /#[^\n]*/.source;
  const CM_C = /\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)/.source;
  const pal = s => '\\b(?:' + s.trim().split(/\s+/).join('|') + ')\\b';
  const arma = (str, cm, kw, bi, extra) => new RegExp(
    `(${str})|(${cm})|(${pal(kw)}${extra ? '|' + extra : ''})|(${pal(bi)})|(\\b\\d+(?:\\.\\d+)?\\b)`, 'g');
  const LENGUAJES = {
    Python: arma(STR_PY + '|' + STR, CM_HASH,
      'and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield None True False',
      'print input int float str bool list dict set tuple range len open sum min max abs round sorted enumerate zip map filter type isinstance'),
    JavaScript: arma(STR_JS + '|' + STR, CM_C,
      'const let var function return if else for while do switch case break continue new this class extends import export from default try catch finally throw typeof instanceof in of async await yield null undefined true false void delete',
      'console Math JSON Object Array String Number Boolean Promise Map Set parseInt parseFloat require prompt readline'),
    Java: arma(STR, CM_C,
      'abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for if implements import instanceof int interface long new null package private protected public return short static super switch this throw throws try void volatile while true false var',
      'String System Math Scanner Integer Double Long Boolean Character List ArrayList Map HashMap Set HashSet Arrays Collections StringBuilder Object'),
    'C++': arma(STR, CM_C,
      'alignas auto bool break case catch char class const constexpr continue default delete do double else enum explicit false float for friend goto if inline int long namespace new nullptr operator private protected public return short signed sizeof static struct switch template this throw true try typedef typename union unsigned using virtual void while',
      'std cout cin cerr endl string vector map set pair printf scanf size_t',
      '#\\s*(?:include|define|ifdef|ifndef|endif|pragma|undef|if|else|elif)\\b')
  };
  const hl = (code, lang) => {
    const rx = LENGUAJES[lang];
    if (!rx) return escH(code); // lenguaje desconocido: sin colores
    rx.lastIndex = 0;
    let out = '', last = 0, m;
    while ((m = rx.exec(code))) {
      out += escH(code.slice(last, m.index));
      const cls = m[1] ? 's' : m[2] ? 'c' : m[3] ? 'k' : m[4] ? 'b' : 'n';
      out += `<span class="${cls}">${escH(m[0])}</span>`;
      last = rx.lastIndex;
    }
    return out + escH(code.slice(last));
  };

  let edSeq = 0;
  window.initEditor = function (el) {
    const code = el.dataset.code || '';
    let errLine = +el.dataset.error || 0, lang = el.dataset.lang || 'Python', atrapar = true;
    const uid = ++edSeq;
    el.classList.add('editor'); if (el.hasAttribute('data-readonly')) el.classList.add('ro');
    el.innerHTML = '<div class="gut" aria-hidden="true"></div><div class="area"><pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off"></textarea></div>' +
      `<span class="sr-only" id="edAyuda${uid}">Para salir del editor con el teclado pulsa Escape y después Tab.</span>`;
    const gut = $('.gut', el), pre = $('pre', el), ta = $('textarea', el);
    ta.setAttribute('aria-label', el.dataset.label || 'Editor de código');
    ta.setAttribute('aria-describedby', 'edAyuda' + uid);
    if (el.classList.contains('ro')) ta.readOnly = true;
    ta.value = code.replace(/\\n/g, '\n');
    const lh = () => parseFloat(getComputedStyle(ta).lineHeight) || 23.2;
    const sync = () => {
      const lines = ta.value.split('\n');
      const lc = Math.max(lines.length, 6); ta.style.height = (lc * lh() + 24) + 'px';
      gut.innerHTML = lines.map((_, i) => errLine === i + 1 ? `<span class="bad">!</span>` : i + 1).join('\n');
      pre.innerHTML = hl(ta.value, lang) + '\n';
      pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft;
      const old = $('.hl-err', el); if (old) old.remove();
      if (errLine) { const d = document.createElement('div'); d.className = 'hl-err'; d.setAttribute('aria-hidden', 'true'); d.style.top = (12 + (errLine - 1) * lh()) + 'px'; d.style.height = lh() + 'px'; $('.area', el).prepend(d); }
    };
    ta.addEventListener('input', sync);
    ta.addEventListener('scroll', () => { pre.scrollTop = ta.scrollTop; pre.scrollLeft = ta.scrollLeft; });
    ta.addEventListener('keydown', e => {
      // Tab inserta sangría; con Esc + Tab el teclado puede salir del editor
      if (e.key === 'Escape') { atrapar = false; return; }
      if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey && atrapar) {
        e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); sync();
      } else if (e.key !== 'Tab' && e.key !== 'Shift') atrapar = true;
    });
    ta.addEventListener('blur', () => { atrapar = true; });
    el.getCode = () => ta.value;
    el.setCode = v => { ta.value = v; sync(); };
    el.setError = n => { errLine = n || 0; sync(); };
    el.setLang = l => { lang = l; el.dataset.lang = l; sync(); };
    ta.rows = Math.max(ta.value.split('\n').length, 6);
    ta.style.height = (Math.max(ta.value.split('\n').length, 6) * lh() + 24) + 'px';
    sync();
    return el;
  };

  // ---------- Subida de archivo a un editor ----------
  // Límites de comodidad del navegador. El servidor debe validar de nuevo tipo y tamaño.
  const EXT = { py: 'Python', js: 'JavaScript', java: 'Java', cpp: 'C++', txt: null };
  const MAX_KB = 200;
  // getLang (opcional): función que devuelve el lenguaje que exige el ejercicio, para avisar si el archivo es de otro.
  window.initDrop = function (drop, input, editor, getLang) {
    drop.setAttribute('role', 'button'); drop.tabIndex = 0;
    const leer = f => {
      if (!f) return;
      const ext = (f.name.split('.').pop() || '').toLowerCase();
      if (!Object.prototype.hasOwnProperty.call(EXT, ext) || f.name.indexOf('.') < 0) return toast('Formato no admitido. Usa .py, .js, .java, .cpp o .txt');
      if (f.size > MAX_KB * 1024) return toast(`El archivo supera los ${MAX_KB} KB`);
      const r = new FileReader();
      r.onload = () => {
        const txt = String(r.result);
        if (txt.indexOf('\u0000') >= 0) return toast('El archivo no parece ser de texto');
        editor.setCode(txt);
        editor.dispatchEvent(new Event('input')); // para que el borrador y el otro editor se actualicen
        const pide = getLang && getLang(), es = EXT[ext];
        toast(es && pide && es !== pide ? `Archivo cargado: ${f.name}. Ojo: el ejercicio es de ${pide} y el archivo parece ${es}.` : 'Archivo cargado: ' + f.name);
      };
      r.onerror = () => toast('No se pudo leer el archivo');
      r.readAsText(f);
      input.value = ''; // permite volver a elegir el mismo archivo
    };
    drop.addEventListener('click', () => input.click());
    drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
    input.addEventListener('change', () => leer(input.files[0]));
    ['dragover', 'dragenter'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); if (ev === 'drop') leer(e.dataTransfer.files[0]); }));
  };

  document.addEventListener('DOMContentLoaded', () => {
    $$('[data-code]').forEach(initEditor);
    initMenu();
    initSkip();
    const v = $('body[data-default-view]'); if (v) initViews(v.dataset.defaultView);
    initUserMenu();
    renderIcons();
  });
})();
