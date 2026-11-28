/* profesor.js · panel del profesor (usa API de datos.js y, mientras no haya backend, datos-extra.js) */
document.addEventListener('DOMContentLoaded', async () => {
  const u = session(); const nombre = u && u.role === 'profesor' ? u.name : 'Profesor';
  $('#userName').textContent = nombre; $('#welcome').textContent = nombre;
  let cursos = [];
  try { cursos = await API.cursos(); } catch (err) { /* red.js ya avisó al usuario; se continúa sin cursos en lugar de romper toda la página */ }
  const cname = id => (cursos.find(c => c.id === id) || {}).nombre || id;
  const fmt = t => new Date(t).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' });
  const fmtDia = d => d ? new Date(d + 'T00:00:00').toLocaleDateString('es') : '—';
  const empty = (ico, msg) => `<div class="empty"><i data-i="${ico}"></i>${msg}</div>`;
  const put = (sel, html) => { const el = $(sel); el.innerHTML = html; renderIcons(el); };
  const busy = (btn, txt) => { const o = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> ' + txt; return () => { btn.disabled = false; btn.innerHTML = o; renderIcons(btn); }; };

  // Modal de aviso (Esc, clic fuera y foco atrapado los maneja initModal en app.js)
  const modal = initModal($('#okModal'), { focus: '#okClose' });
  const openModal = (title, msg) => { $('#okTitle').textContent = title; $('#okMsg').textContent = msg; modal.open(); };
  $('#okClose').addEventListener('click', () => modal.close());

  // Selects de curso
  const opts = cursos.map(c => `<option value="${c.id}">${c.id} · ${esc(c.nombre)}</option>`).join('');
  $('#c-curso').innerHTML = opts; $('#r-curso').innerHTML = opts; $('#e-curso').innerHTML = opts;
  $('#fCurso').innerHTML = '<option value="">Todos los cursos</option>' + opts;
  $('#fCursoEs').innerHTML = '<option value="">Todos los cursos</option>' + opts;

  // ---------- Búsqueda y paginación (en el navegador; con pocos datos basta) ----------
  // BACKEND: si las listas crecen, la búsqueda y la paginación deberían pasar al servidor (ver CONTRATO-API.md).
  const PAG = 10;
  const cache = { ej: [], gr: [], exAll: [], es: [], enAll: [] };
  const est = { ej: { q: '', p: 1 }, gr: { q: '', p: 1 }, es: { q: '', p: 1 } };
  const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const filtra = (items, q, campos) => { const t = norm(q).trim(); return t ? items.filter(it => norm(campos(it).join(' ')).includes(t)) : items; };
  const pagina = (items, k) => {
    const n = Math.max(1, Math.ceil(items.length / PAG));
    est[k].p = Math.min(Math.max(1, est[k].p), n);
    const i = (est[k].p - 1) * PAG; return items.slice(i, i + PAG);
  };
  const pager = (k, total) => {
    const n = Math.ceil(total / PAG), p = est[k].p;
    if (n <= 1) return `<p class="pager-info" role="status">${total} resultado${total === 1 ? '' : 's'}</p>`;
    const a = (p - 1) * PAG + 1, b = Math.min(p * PAG, total);
    return `<nav class="pager" aria-label="Paginación"><span class="pager-info" role="status">${a}–${b} de ${total}</span><span class="pager-btns">
      <button type="button" class="btn btn-ghost btn-sm" data-pg="${k}" data-dir="prev" data-to="${p - 1}" ${p <= 1 ? 'disabled' : ''}>Anterior</button>
      <span>Página ${p} de ${n}</span>
      <button type="button" class="btn btn-ghost btn-sm" data-pg="${k}" data-dir="next" data-to="${p + 1}" ${p >= n ? 'disabled' : ''}>Siguiente</button></span></nav>`;
  };
  const debounce = (f, ms = 200) => { let t; return () => { clearTimeout(t); t = setTimeout(f, ms); }; };
  const buscador = (sel, k, draw) => $(sel).addEventListener('input', debounce(() => { est[k] = { q: $(sel).value, p: 1 }; draw(); }));

  function drawEj() {
    if (!cache.ej.length) return put('#exList', empty('list', 'Aún no hay ejercicios en este curso. Crea el primero con "Crear nuevo".'));
    const lista = filtra(cache.ej, est.ej.q, e => [e.id, e.titulo, e.curso, e.lenguaje]);
    if (!lista.length) return put('#exList', empty('list', 'Ningún ejercicio coincide con tu búsqueda.'));
    put('#exList', `<div class="table-wrap card"><table><thead><tr><th>ID</th><th>Título</th><th>Curso</th><th>Lenguaje</th><th>Timeout</th><th>Pruebas</th><th>Fecha límite</th><th>Intentos</th><th></th></tr></thead><tbody>` +
      pagina(lista, 'ej').map(e => `<tr><td><b>${e.id}</b></td><td>${esc(e.titulo)}</td><td>${e.curso}</td><td>${e.lenguaje}</td><td>${e.timeout}s</td><td>${e.pruebas.length}</td>
        <td>${fmtDia(e.fechaLimite)}</td><td>${e.intentosMax ? e.intentosMax : 'Sin límite'}</td>
        <td style="white-space:nowrap"><button class="btn btn-ghost btn-sm" data-act="edit" data-id="${e.id}" aria-label="Editar ${esc(e.titulo)}"><i data-i="edit"></i> Editar</button>
        <button class="btn btn-danger btn-sm" data-act="del" data-id="${e.id}" aria-label="Eliminar ${esc(e.titulo)}"><i data-i="x"></i></button></td></tr>`).join('') + '</tbody></table></div>' + pager('ej', lista.length));
  }
  function drawGr() {
    if (!cache.gr.length) return put('#gradesBox', empty('chart', 'Todavía no hay entregas. Cuando un estudiante envíe código aparecerá aquí.'));
    const lista = filtra(cache.gr, est.gr.q, x => [x.estudiante, x.titulo, x.ejercicio, x.estado]);
    if (!lista.length) return put('#gradesBox', empty('chart', 'Ninguna entrega coincide con tu búsqueda.'));
    put('#gradesBox', `<div class="table-wrap card"><table><thead><tr><th>Estudiante</th><th>Ejercicio</th><th>Puntaje</th><th>Pruebas</th><th>Estado</th><th>Fecha</th><th></th></tr></thead><tbody>` +
      pagina(lista, 'gr').map(x => `<tr><td>${esc(x.estudiante)}</td><td>${esc(x.titulo)}</td><td><b>${x.puntaje} / 100</b></td><td>${x.ok}/${x.total}</td>
        <td><span class="tag ${x.estado === 'Aprobado' ? 'green' : 'red'}">${x.estado}</span></td><td>${fmt(x.fecha)}</td>
        <td><button class="btn btn-ghost btn-sm" data-act="detalle" data-id="${x.id}" aria-label="Ver código de ${esc(x.estudiante)} en ${esc(x.titulo)}"><i data-i="eye"></i> Ver</button></td></tr>`).join('') + '</tbody></table></div>' + pager('gr', lista.length));
  }
  function drawEs() {
    if (!cache.es.length) return put('#esList', empty('user', 'Todavía no hay estudiantes. Aparecerán cuando inicien sesión o envíen código.'));
    const fc = $('#fCursoEs').value;
    const base = fc ? cache.es.filter(s => s.cursos.includes(fc)) : cache.es;
    const lista = filtra(base, est.es.q, s => [s.id, s.nombre]);
    if (!lista.length) return put('#esList', empty('user', 'Ningún estudiante coincide con tu búsqueda o filtro.'));
    put('#esList', `<div class="table-wrap card"><table><thead><tr><th>Usuario</th><th>Nombre</th><th>Cursos</th><th>Entregas</th><th>Promedio</th><th></th></tr></thead><tbody>` +
      pagina(lista, 'es').map(s => { const en = cache.enAll.filter(x => x.estudiante === s.id);
        const prom = en.length ? Math.round(en.reduce((t, x) => t + x.puntaje, 0) / en.length) + '%' : '—';
        return `<tr><td><b>${esc(s.id)}</b></td><td>${esc(s.nombre)}</td>
          <td>${s.cursos.length ? s.cursos.map(c => `<span class="tag teal">${esc(c)}</span>`).join(' ') : '<span style="color:var(--muted)">Sin cursos</span>'}</td>
          <td>${en.length}</td><td>${prom}</td>
          <td><button class="btn btn-navy btn-sm" data-act="mat" data-id="${esc(s.id)}" aria-label="Matrícula de ${esc(s.nombre)}">Matrícula</button></td></tr>`; }).join('') + '</tbody></table></div>' + pager('es', lista.length));
  }
  const DRAW = { ej: drawEj, gr: drawGr, es: drawEs };
  buscador('#qEj', 'ej', drawEj); buscador('#qGr', 'gr', drawGr); buscador('#qEs', 'es', drawEs);
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-pg]'); if (!b || b.disabled) return;
    const k = b.dataset.pg; est[k].p = +b.dataset.to; DRAW[k]();
    const n = $(`[data-pg="${k}"][data-dir="${b.dataset.dir}"]:not(:disabled)`) || $(`[data-pg="${k}"]:not(:disabled)`); if (n) n.focus();
  });

  // ---------- Renderizado por vista ----------
  const render = {
    async inicio() {
      const [ex, en] = [await API.ejercicios(), await API.entregas()];
      const prom = en.length ? Math.round(en.reduce((s, x) => s + x.puntaje, 0) / en.length) + '%' : '—';
      put('#kpis', [[cursos.length, 'Cursos activos'], [ex.length, 'Ejercicios publicados'], [en.length, 'Entregas recibidas'], [prom, 'Promedio de puntaje']]
        .map(k => `<div class="kpi"><strong>${k[0]}</strong><span>${k[1]}</span></div>`).join(''));
    },
    async cursos() {
      const [ex, es] = await Promise.all([API.ejercicios(), API.estudiantes()]);
      put('#courseGrid', cursos.map(c => { const n = ex.filter(e => e.curso === c.id).length, m = es.filter(s => s.cursos.includes(c.id)).length;
        return `<div class="kpi"><span class="tag teal" style="align-self:flex-start">${c.id}</span><strong style="font-size:1.15rem">${esc(c.nombre)}</strong>
          <span>${n} ejercicio${n === 1 ? '' : 's'} · ${m} estudiante${m === 1 ? '' : 's'}</span>
          <div class="actions"><button class="btn btn-navy btn-sm" data-act="ver" data-id="${c.id}">Ver ejercicios</button>
          <button class="btn btn-ghost btn-sm" data-act="est" data-id="${c.id}">Estudiantes</button>
          <button class="btn btn-primary btn-sm" data-act="reg" data-id="${c.id}"><i data-i="plus"></i> Registrar</button></div></div>`; }).join(''));
    },
    async ejercicios() { cache.ej = await API.ejercicios($('#fCurso').value); drawEj(); },
    async calificaciones() { [cache.gr, cache.exAll] = await Promise.all([API.entregas(), API.ejercicios()]); drawGr(); },
    async estudiantes() { [cache.es, cache.enAll] = await Promise.all([API.estudiantes(), API.entregas()]); drawEs(); }
  };
  // Si una vista no puede cargar (red caída, servidor con error) se muestra un aviso con "Reintentar"
  const BOX = { inicio: '#kpis', cursos: '#courseGrid', ejercicios: '#exList', calificaciones: '#gradesBox', estudiantes: '#esList' };
  Object.keys(render).forEach(k => { const f = render[k];
    render[k] = async () => { try { await f(); } catch (err) { put(BOX[k], `<div class="empty" role="alert"><i data-i="warn"></i>No se pudo cargar la información.<br><button type="button" class="btn btn-primary btn-sm" data-retry="${k}" style="margin-top:10px">Reintentar</button></div>`); } }; });
  document.addEventListener('click', e => { const b = e.target.closest('[data-retry]'); if (b && render[b.dataset.retry]) render[b.dataset.retry](); });
  const orig = window.showView;
  window.showView = name => { orig(name); if (render[name]) render[name](); };
  render.inicio();
  const initial = location.hash.slice(1);
  if (initial === 'editar') showView('ejercicios'); else if (render[initial]) render[initial]();

  // ---------- Detalle de una entrega ----------
  const subM = initModal($('#subModal'), { focus: '#subClose' });
  const subCode = initEditor($('#subCode'));
  $('#subClose').addEventListener('click', () => subM.close());
  function verEntrega(id) {
    const x = cache.gr.find(n => String(n.id) === String(id)); if (!x) return;
    const ej = cache.exAll.find(e => e.id === x.ejercicio) || {};
    $('#subMeta').innerHTML = `<dt>Estudiante</dt><dd>${esc(x.estudiante)}</dd><dt>Ejercicio</dt><dd>${esc(x.ejercicio)} · ${esc(x.titulo)}</dd>
      <dt>Fecha de entrega</dt><dd>${fmt(x.fecha)}</dd><dt>Estado</dt><dd><span class="tag ${x.estado === 'Aprobado' ? 'green' : 'red'}">${x.estado}</span></dd>
      <dt>Puntaje</dt><dd>${x.puntaje} / 100</dd><dt>Pruebas</dt><dd>${x.ok} aprobadas · ${x.ko} fallidas</dd>
      <dt>Tiempo de ejecución</dt><dd>${x.ms} ms</dd><dt>Lenguaje</dt><dd>${esc(ej.lenguaje || '—')}</dd>`;
    renderIcons($('#subMeta'));
    $('#subErr').innerHTML = x.error ? `<p style="margin-bottom:10px"><span class="code-red">${esc(x.error.tipo)}</span> · línea ${x.error.linea}: ${esc(x.error.mensaje)}</p>` : '';
    subCode.setLang(ej.lenguaje || 'Python'); subCode.setCode(x.codigo || ''); subCode.setError(x.error ? x.error.linea : 0);
    subM.open();
  }

  // ---------- Matrícula por curso ----------
  const matM = initModal($('#matModal'), { focus: '#matCancel' });
  let matId = null;
  $('#matCancel').addEventListener('click', () => matM.close());
  function abrirMatricula(id) {
    const s = cache.es.find(x => x.id === id); if (!s) return; matId = id;
    $('#matSub').textContent = s.nombre === s.id ? s.id : `${s.nombre} (${s.id})`;
    $('#matChecks').innerHTML = cursos.map(c => `<label><input type="checkbox" value="${esc(c.id)}" ${s.cursos.includes(c.id) ? 'checked' : ''}> ${esc(c.id)} · ${esc(c.nombre)}</label>`).join('');
    matM.open();
  }
  $('#matSave').addEventListener('click', async () => {
    const done = busy($('#matSave'), 'Guardando...');
    try { await API.actualizarMatricula(matId, $$('#matChecks input:checked').map(i => i.value)); matM.close(); toast('Matrícula actualizada'); render.estudiantes(); }
    catch (err) { if (!err.manejado) toast('No se pudo guardar: ' + err.message); }
    done();
  });

  // ---------- Pruebas unitarias (tablas de Registrar y Editar) ----------
  const numera = tb => [...tb.rows].forEach((r, i) => r.cells[0].textContent = i + 1);
  const addRow = (tb, p = {}, multi = false) => {
    const tr = tb.insertRow();
    const campo = (cls, ph) => multi ? `<textarea class="${cls}" rows="2" placeholder="${ph}" aria-label="${ph}"></textarea>` : `<input type="text" class="${cls}" placeholder="${ph}" aria-label="${ph}">`;
    tr.innerHTML = `<td></td><td>${campo('t-in', 'Entrada')}</td><td>${campo('t-out', 'Salida esperada')}</td>
      <td><select class="t-vis" aria-label="Visibilidad"><option>Pública</option><option>Oculta</option></select></td><td><button type="button" class="icon-btn" style="color:var(--red)" aria-label="Quitar prueba"><i data-i="x"></i></button></td>`;
    $('.t-in', tr).value = p.entrada ?? ''; $('.t-out', tr).value = p.salida ?? ''; if (p.visibilidad) $('.t-vis', tr).value = p.visibilidad;
    renderIcons(tr); $('button', tr).addEventListener('click', () => { tr.remove(); numera(tb); }); numera(tb);
    return tr;
  };
  const leerPruebas = tb => [...tb.rows].map(r => ({ entrada: $('.t-in', r).value.trim(), salida: $('.t-out', r).value.trim(), visibilidad: $('.t-vis', r).value })).filter(p => p.entrada && p.salida);
  // Fecha límite e intentos máximos (opcionales). BACKEND: debe hacerlos cumplir; aquí solo se validan por comodidad.
  const limites = (fecha, intentos) => {
    const im = $(intentos).value.trim();
    if (im && !(Number.isInteger(+im) && +im >= 1 && +im <= 50)) { toast('Los intentos máximos deben ser un número entero entre 1 y 50'); return null; }
    return { fechaLimite: $(fecha).value, intentosMax: im ? +im : 0 };
  };

  // ---------- Acciones en tarjetas/tabla (delegación) ----------
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const { act, id } = b.dataset;
    if (act === 'ver') { $('#fCurso').value = id; est.ej.p = 1; showView('ejercicios'); }
    if (act === 'reg') { $('#r-curso').value = id; showView('registrar'); }
    if (act === 'est') { $('#fCursoEs').value = id; est.es.p = 1; showView('estudiantes'); }
    if (act === 'edit') abrirEditar(id);
    if (act === 'detalle') verEntrega(id);
    if (act === 'mat') abrirMatricula(id);
    if (act === 'del' && confirm('¿Eliminar el ejercicio ' + id + ' y sus entregas?')) { await API.eliminarEjercicio(id); toast('Ejercicio eliminado'); render.ejercicios(); }
  });
  $('#fCurso').addEventListener('change', () => { est.ej.p = 1; render.ejercicios(); });
  $('#fCursoEs').addEventListener('change', () => { est.es.p = 1; drawEs(); });
  $('#r-curso').addEventListener('change', () => { $('#crumbCurso').textContent = 'Cursos / ' + cname($('#r-curso').value); });
  $('#resetDb').addEventListener('click', async () => { if (confirm('Se borrarán ejercicios y entregas creados.')) { await API.reset(); toast('Datos restablecidos'); setTimeout(() => location.reload(), 600); } });

  // ---------- Editor de texto enriquecido ----------
  $$('.rte-bar button').forEach(b => b.addEventListener('mousedown', e => {
    e.preventDefault(); const cmd = b.dataset.cmd;
    if (cmd === 'createLink') { const url = prompt('URL del enlace:', 'https://'); if (url) document.execCommand(cmd, false, url); }
    else if (cmd === 'insertHTML') document.execCommand(cmd, false, '<table border="1" style="border-collapse:collapse"><tr><td>Entrada</td><td>Salida</td></tr><tr><td>&nbsp;</td><td>&nbsp;</td></tr></table><br>');
    else document.execCommand(cmd, false, null);
  }));

  // ---------- Validación ----------
  const check = (el, bad) => { el.classList.toggle('invalid', bad); el.setAttribute('aria-invalid', String(bad)); const er = el.closest('.field').querySelector('.err'); if (er) er.classList.toggle('show', bad); return !bad; };
  $$('.field input[type=text],.field textarea').forEach(i => i.addEventListener('input', () => check(i, false)));
  $('#c-enunciado').addEventListener('input', e => check(e.target.closest('.rte-wrap'), false));
  $('#e-enunciado').addEventListener('input', e => check(e.target.closest('.rte-wrap'), false));

  // ---------- Crear ejercicio (captura 1) ----------
  $('#formCrear').addEventListener('submit', async e => {
    e.preventDefault();
    const okT = check($('#c-titulo'), !$('#c-titulo').value.trim());
    const okE = check($('#c-enunciado').closest('.rte-wrap'), !$('#c-enunciado').textContent.trim());
    if (!$('#c-in').value.trim() || !$('#c-out').value.trim()) return toast('Completa la entrada y el resultado esperado');
    if (!okT || !okE) return toast('Revisa los campos obligatorios');
    const lim = limites('#c-fecha', '#c-int'); if (!lim) return;
    const ej = await API.crearEjercicio({ curso: $('#c-curso').value, titulo: $('#c-titulo').value.trim(), enunciado: $('#c-enunciado').innerHTML,
      lenguaje: $('#c-lang').value, timeout: +$('#c-time').value || 5, ...lim,
      pruebas: [{ entrada: $('#c-in').value.trim(), salida: $('#c-out').value.trim(), visibilidad: $('input[name=vis]:checked').value }] });
    openModal('¡Ejercicio guardado!', `"${ej.titulo}" se registró con el ID ${ej.id}.`);
    e.target.reset(); $('#c-enunciado').innerHTML = '';
  });

  // ---------- Registrar ejercicio (captura 4) ----------
  addRow($('#testRows')); $('#addTest').addEventListener('click', () => { addRow($('#testRows')); $('#testRows').lastElementChild.querySelector('input').focus(); });
  $('#cancelReg').addEventListener('click', () => { $('#formReg').reset(); showView('inicio'); toast('Registro cancelado'); });
  $('#formReg').addEventListener('submit', async e => {
    e.preventDefault();
    const okT = check($('#r-titulo'), !$('#r-titulo').value.trim()), okE = check($('#r-enun'), !$('#r-enun').value.trim());
    const pruebas = leerPruebas($('#testRows'));
    $('#testErr').classList.toggle('show', !pruebas.length);
    if (!okT || !okE || !pruebas.length) return;
    const lim = limites('#r-fecha', '#r-int'); if (!lim) return;
    const ej = await API.crearEjercicio({ curso: $('#r-curso').value, titulo: $('#r-titulo').value.trim(), enunciado: '<p>' + esc($('#r-enun').value.trim()).replace(/\n/g, '<br>') + '</p>',
      lenguaje: $('#r-lang').value, timeout: +$('#r-time').value || 2, ...lim, pruebas });
    const n = (await API.ejercicios(ej.curso)).length;
    $('#genId').textContent = ej.id; $('#cursoTxt').textContent = cname(ej.curso); $('#cursoCnt').textContent = n + ' ejercicio' + (n === 1 ? '' : 's') + ' en el catálogo';
    $('#salidasEmpty').classList.add('hidden'); $('#salidasOk').classList.remove('hidden');
    openModal('¡Ejercicio registrado!', 'ID generado: ' + ej.id);
    e.target.reset(); $('#testRows').innerHTML = ''; addRow($('#testRows'));
    if (innerWidth < 900) $('#salidasOk').scrollIntoView({ behavior: 'smooth' });
  });

  // ---------- Editar ejercicio ----------
  let editId = null;
  async function abrirEditar(id) {
    let e = cache.ej.find(x => x.id === id);
    if (!e) { try { e = (await API.ejercicios()).find(x => x.id === id); } catch (err) { return; } }
    if (!e) return toast('No se encontró el ejercicio');
    editId = id;
    $('#eId').textContent = e.id;
    $('#e-titulo').value = e.titulo; $('#e-curso').value = e.curso;
    $('#e-enunciado').innerHTML = clean(e.enunciado);
    $('#e-lang').value = e.lenguaje; $('#e-time').value = e.timeout;
    $('#e-fecha').value = e.fechaLimite || ''; $('#e-int').value = e.intentosMax || '';
    $('#eTestRows').innerHTML = ''; (e.pruebas.length ? e.pruebas : [{}]).forEach(p => addRow($('#eTestRows'), p, true));
    $$('#formEditar .invalid').forEach(el => { el.classList.remove('invalid'); el.removeAttribute('aria-invalid'); });
    $$('#formEditar .err').forEach(el => el.classList.remove('show'));
    showView('editar');
  }
  $('#addTestE').addEventListener('click', () => { addRow($('#eTestRows'), {}, true).querySelector('textarea').focus(); });
  $('#cancelEdit').addEventListener('click', () => { editId = null; showView('ejercicios'); toast('Edición cancelada'); });
  $('#formEditar').addEventListener('submit', async ev => {
    ev.preventDefault();
    if (!editId) return toast('Elige un ejercicio de la lista para editarlo');
    const okT = check($('#e-titulo'), !$('#e-titulo').value.trim());
    const okE = check($('#e-enunciado').closest('.rte-wrap'), !$('#e-enunciado').textContent.trim());
    const pruebas = leerPruebas($('#eTestRows'));
    $('#eTestErr').classList.toggle('show', !pruebas.length);
    const t = +$('#e-time').value;
    if (!(Number.isInteger(t) && t >= 1 && t <= 60)) return toast('El tiempo máximo debe ser un número entero entre 1 y 60 segundos');
    if (!okT || !okE || !pruebas.length) return toast('Revisa los campos obligatorios');
    const lim = limites('#e-fecha', '#e-int'); if (!lim) return;
    const done = busy($('#formEditar button[type=submit]'), 'Guardando...');
    try {
      const ej = await API.actualizarEjercicio(editId, { curso: $('#e-curso').value, titulo: $('#e-titulo').value.trim(), enunciado: $('#e-enunciado').innerHTML,
        lenguaje: $('#e-lang').value, timeout: t, ...lim, pruebas });
      editId = null; showView('ejercicios'); openModal('¡Cambios guardados!', `"${ej.titulo}" se actualizó correctamente.`);
    } catch (err) { if (!err.manejado) toast('No se pudo guardar: ' + err.message); }
    done();
  });
});
