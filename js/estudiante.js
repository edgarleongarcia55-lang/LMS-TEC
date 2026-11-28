/* estudiante.js · panel del estudiante (usa API de datos.js) */
document.addEventListener('DOMContentLoaded', async () => {
  const u = session(), me = u ? u.name : 'estudiante';
  $('#userName').textContent = me; $('#e-stu').value = me;
  $$('[data-soon]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); toast('Sección disponible próximamente'); }));

  const edA = initEditor($('#edA')), edB = initEditor($('#edB')), edC = initEditor($('#edC'));
  const START = { Python: '# Escribe tu solución aquí\n', JavaScript: '// Escribe tu solución aquí\n',
    Java: 'public class Main {\n    public static void main(String[] args) {\n        \n    }\n}\n', 'C++': '#include <iostream>\nint main() {\n    \n    return 0;\n}\n' };
  edC.setCode(START.Python);
  const put = (sel, html) => { const el = $(sel); el.innerHTML = html; renderIcons(el); };
  const empty = (ico, msg) => `<div class="empty"><i data-i="${ico}"></i>${msg}</div>`;
  const fmt = t => new Date(t).toLocaleString('es', { dateStyle: 'short', timeStyle: 'short' });
  const busy = (btn, txt) => { const o = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span> ' + txt; return () => { btn.disabled = false; btn.innerHTML = o; renderIcons(btn); pintaEstado(); }; };

  const falloHTML = k => `<i data-i="warn"></i>No se pudo cargar la información.<br><button type="button" class="btn btn-primary btn-sm" data-retry="${k}" style="margin-top:10px">Reintentar</button>`;
  const actEmptyHTML = $('#actEmpty').innerHTML;
  let exs = [], cur = null;
  let mine = [], misCursos = null;
  // Estado de cada ejercicio para este estudiante.
  // BACKEND: intentos máximos y fecha límite los debe hacer cumplir el servidor; aquí solo se muestran y se bloquea el botón por comodidad.
  const estadoDe = ej => {
    const hechas = mine.filter(x => x.ejercicio === ej.id), max = +ej.intentosMax || 0;
    const vence = ej.fechaLimite ? new Date(ej.fechaLimite + 'T23:59:59') : null;
    return { resuelto: hechas.some(x => x.estado === 'Aprobado'), usados: hechas.length, max, vence,
      vencido: !!vence && Date.now() > vence, agotado: !!max && hechas.length >= max };
  };
  const etiqueta = s => s.resuelto ? 'Resuelto' : s.vencido ? 'Vencido' : s.agotado ? 'Sin intentos' : 'Pendiente';
  const claseEstado = s => s.resuelto ? 'green' : (s.vencido || s.agotado) ? 'red' : 'teal';
  const etiquetaOpcion = e => ' — ' + etiqueta(estadoDe(e));
  const chips = e => { const s = estadoDe(e);
    return `<span class="tag ${claseEstado(s)}">${etiqueta(s)}</span> <small style="color:var(--muted)">Intentos ${s.usados}${s.max ? '/' + s.max : ''}${s.vence ? ' · Límite ' + s.vence.toLocaleDateString('es') : ''}</small>`; };
  function pintaEstado() {
    const box = $('#aEstado'), A = $('#sendA'), B = $('#sendB');
    if (!cur) { box.innerHTML = ''; return; }
    const s = estadoDe(cur), bloqueado = s.vencido || s.agotado;
    const dias = s.vence ? Math.ceil((s.vence - Date.now()) / 86400000) : 0;
    const lim = s.vence ? `Fecha límite: <b>${s.vence.toLocaleDateString('es')}</b>` + (!s.vencido && dias <= 7 ? ` (${dias <= 1 ? 'vence hoy' : 'faltan ' + dias + ' días'})` : '') : 'Sin fecha límite';
    box.innerHTML = `<span class="tag ${claseEstado(s)}">${etiqueta(s)}</span><span>Intentos: <b>${s.usados}${s.max ? ' de ' + s.max : ''}</b>${s.max ? '' : ' (sin límite)'}</span><span>${lim}</span>` +
      (bloqueado ? `<span class="msg">${s.vencido ? 'El plazo terminó: ya no puedes enviar.' : 'Ya usaste todos tus intentos.'}</span>` : '');
    A.disabled = B.disabled = bloqueado;
    A.title = B.title = bloqueado ? (s.vencido ? 'El plazo terminó' : 'Sin intentos disponibles') : '';
  }
  function refrescaOpciones() {
    $$('#selEj option, #selEjB option, #selEjC option').forEach(o => { const e = exs.find(x => x.id === o.value); if (e) o.textContent = `${e.id} · ${e.titulo}${etiquetaOpcion(e)}`; });
  }
  const draftKey = e => `lms_draft_${me}_${e.id}`;

  // ---------- Ejercicios ----------
  async function loadList(keep = true) {
    let todos;
    try { todos = await API.ejercicios(); }
    catch (err) { // red.js ya avisó al usuario; aquí solo dejamos la pantalla con una salida (Reintentar)
      if (!exs.length) { put('#actEmpty', falloHTML('lista')); $('#actEmpty').classList.remove('hidden'); $('#actBody').classList.add('hidden'); $('#sendB').disabled = true; $('#runC').disabled = true; }
      return;
    }
    // Matrícula y avance del estudiante. Si fallan (red.js ya avisó) se sigue sin ellas.
    try { misCursos = (await API.estudiante(me)).cursos; } catch (err) { misCursos = null; }
    try { mine = await API.entregas(me); } catch (err) { mine = []; }
    exs = misCursos ? todos.filter(e => misCursos.includes(e.curso)) : todos;
    if (misCursos && !misCursos.length) put('#actEmpty', '<i data-i="book"></i>No estás matriculado en ningún curso. Pide a tu profesor que te matricule.');
    else { $('#actEmpty').innerHTML = actEmptyHTML; renderIcons($('#actEmpty')); }
    const opts = exs.map(e => `<option value="${e.id}">${e.id} · ${esc(e.titulo)}${etiquetaOpcion(e)}</option>`).join('');
    $('#selEj').innerHTML = opts; $('#selEjB').innerHTML = opts; $('#selEjC').innerHTML = opts;
    const id = keep && cur && exs.some(e => e.id === cur.id) ? cur.id : (exs[0] && exs[0].id);
    selectEj(id);
  }
  function selectEj(id) {
    cur = exs.find(e => e.id === id) || null;
    $('#actEmpty').classList.toggle('hidden', !!cur); $('#actBody').classList.toggle('hidden', !cur);
    $('#sendB').disabled = !cur;
    if (!cur) { $('#bLang').value = ''; $('#runC').disabled = true; $('#aEstado').innerHTML = ''; return; }
    $('#selEj').value = cur.id; $('#selEjB').value = cur.id; $('#selEjC').value = cur.id;
    $('#aTitulo').textContent = cur.titulo; $('#aEnun').innerHTML = cur.enunciado;
    const pub = cur.pruebas.filter(p => p.visibilidad === 'Pública'), ocultas = cur.pruebas.length - pub.length;
    put('#aTests', (pub.length ? `<div class="table-wrap"><table><thead><tr><th>Entrada</th><th>Salida esperada</th></tr></thead><tbody>` +
      pub.map(p => `<tr><td><code>${esc(p.entrada).replace(/\n/g, '<br>')}</code></td><td><code>${esc(p.salida).replace(/\n/g, '<br>')}</code></td></tr>`).join('') + '</tbody></table></div>' : '<p style="color:var(--muted)">Este ejercicio no tiene casos públicos.</p>') +
      (ocultas ? `<p style="color:var(--muted);margin-top:6px;font-size:.85rem">+ ${ocultas} prueba${ocultas > 1 ? 's' : ''} oculta${ocultas > 1 ? 's' : ''} que se evaluará${ocultas > 1 ? 'n' : ''} al enviar.</p>` : ''));
    $('#aLang').textContent = cur.lenguaje; $('#aTime').textContent = 'Tiempo máximo: ' + cur.timeout + ' s'; $('#bLang').value = cur.lenguaje;
    const code = localStorage.getItem(draftKey(cur)) ?? START[cur.lenguaje] ?? '';
    edA.setLang(cur.lenguaje); edB.setLang(cur.lenguaje); edC.setLang(cur.lenguaje);
    edA.setCode(code); edB.setCode(code);
    // Evaluaciones: el lenguaje lo define el ejercicio, no se elige a mano
    $('#cLang').value = cur.lenguaje; $('#runC').disabled = false;
    const cc = edC.getCode().trim();
    if (!cc || Object.values(START).some(s => s.trim() === cc)) edC.setCode(START[cur.lenguaje] || '');
    pintaEstado();
  }
  [edA, edB].forEach((ed, i) => ed.addEventListener('input', () => { if (!cur) return; const c = ed.getCode(); localStorage.setItem(draftKey(cur), c); (i ? edA : edB).setCode(c); }));
  $('#selEj').addEventListener('change', e => selectEj(e.target.value));
  $('#selEjB').addEventListener('change', e => selectEj(e.target.value));
  initDrop($('#dropA'), $('#fileA'), edA, () => cur && cur.lenguaje); initDrop($('#dropB'), $('#fileB'), edB, () => cur && cur.lenguaje);
  $('#copyA').addEventListener('click', () => navigator.clipboard.writeText(edA.getCode()).then(() => toast('Código copiado')));
  $('#fsA').addEventListener('click', () => { const b = edA.closest('.code-box'); document.fullscreenElement ? document.exitFullscreen() : b.requestFullscreen?.(); });

  // ---------- Plantillas de resultados ----------
  const msg = e => e.error ? `${e.error.tipo} en la línea ${e.error.linea}: ${e.error.mensaje}` : e.estado === 'Aprobado' ? 'Tu código fue evaluado correctamente.' : 'Tu código no superó todas las pruebas. Revisa la lógica.';
  const outHTML = e => `<div class="row">
      <div class="panel-soft"><b><i data-i="file"></i> Reporte de autoevaluación</b><div style="background:#fff;border:1px solid var(--border);border-radius:6px;padding:10px;margin-top:8px">${esc(msg(e))}</div></div>
      <div class="panel-soft"><b><i data-i="check"></i> Estado</b><div style="text-align:center;margin-top:10px"><span class="btn btn-lg" style="background:${e.estado === 'Aprobado' ? 'var(--green)' : 'var(--red)'};color:#fff;cursor:default"><i data-i="${e.estado === 'Aprobado' ? 'check' : 'x'}"></i> ${e.estado}</span></div></div></div>
    <div class="row" style="margin-top:14px">
      <div class="panel-soft"><b><i data-i="trophy"></i> Resultado de práctica (0 – 100 puntos)</b><div class="score" style="font-size:2.2rem;color:var(--teal-text)">${e.puntaje} / 100</div></div>
      <div class="panel-soft"><b><i data-i="task"></i> Resultados de pruebas unitarias</b>
        <p style="margin-top:8px"><span style="color:var(--green)"><i data-i="check"></i></span> ${e.ok} aprobadas</p><p><span style="color:var(--red)"><i data-i="x"></i></span> ${e.ko} fallidas</p></div></div>
    <div class="kv" style="margin-top:14px;background:#EEF3F7;border-radius:8px"><span><i data-i="clock"></i> <b>Tiempo de ejecución</b></span><b>${(e.ms / 1000).toFixed(3)} s</b></div>`;
  const resHTML = e => `<div class="alert ${e.error ? '' : ''}" style="${e.error ? 'background:var(--red-soft);border-color:#F5C2C4' : ''}"><i data-i="${e.error ? 'warn' : 'check'}" ${e.error ? 'style="color:var(--red)"' : ''}></i> ${e.error ? 'Procesamiento finalizado con errores' : 'Procesamiento finalizado'}</div><br>
    <p style="color:var(--muted);margin:-6px 0 12px">${esc(e.titulo)} · ${fmt(e.fecha)}</p>
    <div class="card"><div class="card-head"><i data-i="task"></i> Pruebas unitarias</div><div class="stats">
      <div class="stat"><span class="circle green"><i data-i="check"></i></span><div><strong>${e.ok}</strong><span>Pruebas aprobadas</span></div></div>
      <div class="stat"><span class="circle red"><i data-i="x"></i></span><div><strong>${e.ko}</strong><span>Pruebas fallidas</span></div></div></div></div>
    <div class="card"><div class="card-head"><i data-i="trophy"></i> Puntuación de práctica</div><div class="score"><b>${e.puntaje}</b> / 100</div></div>
    <div class="card"><div class="kv"><span><i data-i="clock"></i> <b>Tiempo de ejecución del programa</b></span><span class="val">${e.ms} ms</span></div></div>
    <div class="card"><div class="card-head"><i data-i="warn"></i> Errores encontrados</div><div class="card-body">${e.error ? `<span class="code-red">${e.error.tipo}</span> · línea ${e.error.linea}: ${esc(e.error.mensaje)}` : 'No se encontraron errores en la ejecución.'}</div></div>
    <div class="alert"><i data-i="shield"></i><div>Ejecución segura en entorno aislado<small>El código se ejecutó en un entorno controlado y aislado.</small></div></div><br>`;

  async function cargarRes() {
    const en = await API.entregas(me);
    put('#resBox', en.length ? resHTML(en[0]) : empty('chart', 'Aún no has enviado ninguna solución. Resuelve un ejercicio y envía tu código.'));
    put('#histBox', en.length ? `<div class="table-wrap card"><table><thead><tr><th>Ejercicio</th><th>Puntaje</th><th>Estado</th><th>Fecha</th></tr></thead><tbody>` +
      en.map(x => `<tr><td>${esc(x.titulo)}</td><td><b>${x.puntaje}/100</b></td><td><span class="tag ${x.estado === 'Aprobado' ? 'green' : 'red'}">${x.estado}</span></td><td>${fmt(x.fecha)}</td></tr>`).join('') + '</tbody></table></div>' : '');
  }
  async function cargarCursos() {
    const [cs0, ex, en, m] = await Promise.all([API.cursos(), API.ejercicios(), API.entregas(me), (API.estudiante ? API.estudiante(me) : Promise.resolve(null)).catch(() => null)]);
    mine = en; misCursos = m ? m.cursos : null;
    const cs = misCursos ? cs0.filter(c => misCursos.includes(c.id)) : cs0;
    put('#coursesBox', !cs.length ? '<div class="empty"><i data-i="book"></i>No estás matriculado en ningún curso. Pide a tu profesor que te matricule.</div>' : cs.map(c => { const l = ex.filter(e => e.curso === c.id);
      return `<div class="card"><div class="card-head teal"><span class="tag teal">${c.id}</span> ${esc(c.nombre)}</div><div class="card-body">` +
        (l.length ? l.map(e => `<div class="kv" style="padding:8px 0;border-bottom:1px solid var(--border)"><span><b>${esc(e.titulo)}</b> <small style="color:var(--muted)">· ${e.lenguaje}</small><br>${chips(e)}</span>
          <button class="btn btn-primary btn-sm" data-ej="${e.id}">Resolver</button></div>`).join('') : '<span style="color:var(--muted)">Sin ejercicios por ahora.</span>') + '</div></div>'; }).join(''));
  }
  // Si la carga falla (red, servidor) se muestra un aviso con "Reintentar" en lugar de dejar la pantalla vacía
  const renderRes = async () => { try { await cargarRes(); } catch (err) { put('#resBox', `<div class="empty" role="alert">${falloHTML('res')}</div>`); put('#histBox', ''); } };
  const renderCursos = async () => { try { await cargarCursos(); } catch (err) { put('#coursesBox', `<div class="empty" role="alert">${falloHTML('cursos')}</div>`); } };
  document.addEventListener('click', e => { const b = e.target.closest('[data-retry]'); if (!b) return; ({ lista: () => loadList(), res: renderRes, cursos: renderCursos })[b.dataset.retry]?.(); });
  document.addEventListener('click', e => { const b = e.target.closest('[data-ej]'); if (b) { selectEj(b.dataset.ej); showView('actividad'); } });

  // ---------- Enviar ----------
  async function enviar(btn, code, goResults) {
    if (!cur) return toast('No hay ejercicio seleccionado');
    if (!code.trim()) return toast('Escribe tu código antes de enviar');
    const s0 = estadoDe(cur);
    if (s0.vencido) return toast('El plazo para este ejercicio terminó');
    if (s0.agotado) return toast('Ya usaste todos tus intentos en este ejercicio');
    const done = busy(btn, 'Evaluando...');
    try {
      const en = await API.enviar({ estudiante: me, ejercicio: cur.id, codigo: code });
      localStorage.removeItem(draftKey(cur));
      try { mine = await API.entregas(me); } catch (err2) { /* se mantiene el estado anterior */ }
      pintaEstado(); refrescaOpciones();
      if (goResults) { await renderRes(); showView('resultados'); } else { put('#outB', outHTML(en)); $('#outB').scrollIntoView({ behavior: 'smooth', block: 'center' }); toast('Código enviado'); }
    } catch (err) { if (!err.manejado) toast('Error al enviar: ' + err.message); }
    done();
  }
  $('#sendA').addEventListener('click', () => enviar($('#sendA'), edA.getCode(), true));
  $('#sendB').addEventListener('click', () => enviar($('#sendB'), edB.getCode(), false));

  // ---------- Ejecutar (captura 6) ----------
  $('#selEjC').addEventListener('change', e => selectEj(e.target.value));
  $('#runC').addEventListener('click', async () => {
    if (!cur) return toast('Selecciona un ejercicio para ejecutar tu código');
    const done = busy($('#runC'), 'Ejecutando...');
    // BACKEND: el tercer parámetro es el ID del ejercicio (ver CONTRATO-API.md). La API simulada actual lo ignora.
    let r; try { r = await API.ejecutar(edC.getCode(), cur.lenguaje, cur.id); } catch (err) { done(); if (!err.manejado) toast('No se pudo ejecutar: ' + err.message); return; }
    const er = r.error; edC.setError(er ? er.linea : 0);
    put('#reportC', `<div style="display:flex;gap:16px;align-items:flex-start"><span class="big-icon" style="background:${er ? 'var(--red)' : 'var(--green)'}"><i data-i="${er ? 'warn' : 'check'}"></i></span>
      <div><div class="err-title" style="color:${er ? 'var(--red)' : 'var(--green)'}">${er ? 'Ejecución interrumpida de forma segura' : 'Ejecución completada correctamente'}</div>
      <p style="color:var(--muted)">${er ? 'Se ha detectado un error en tu código. La ejecución fue detenida en un entorno aislado (Sandbox) para proteger el servidor.' : 'No se detectaron errores. El programa se analizó dentro del entorno aislado (Sandbox).'}</p></div></div>
      <div class="row row-report" style="margin-top:14px"><dl class="err-grid" style="margin:0">
        <dt>Tipo de error:</dt><dd class="${er ? 'code-red' : ''}">${er ? er.tipo : '—'}</dd><dt>Línea:</dt><dd>${er ? er.linea : '—'}</dd><dt>Mensaje:</dt><dd>${er ? esc(er.mensaje) : 'Sin errores'}</dd></dl>
        <div><p><i data-i="clock"></i> <b>Tiempo de ejecución:</b> <b style="color:var(--teal-text)">${(r.ms / 1000).toFixed(2)} s</b></p><p style="margin-top:8px"><i data-i="db"></i> <b>Intento registrado:</b> <span style="color:var(--green)"><i data-i="check"></i></span></p></div></div>
      ${er ? '<div class="alert" style="margin-top:12px;font-weight:400"><i data-i="info" style="font-size:1.1rem"></i> Se ha registrado el intento fallido sin comprometer el funcionamiento del servidor.</div>' : ''}`);
    done();
  });

  // ---------- Vistas: refrescar datos al entrar ----------
  const orig = window.showView;
  window.showView = async name => { orig(name); if (name === 'actividad' || name === 'enviar' || name === 'ejecucion') await loadList(); if (name === 'cursos') renderCursos(); if (name === 'resultados') renderRes(); };
  await loadList(false);
  const h = location.hash.slice(1); if (h === 'cursos') renderCursos(); if (h === 'resultados') renderRes();
});
