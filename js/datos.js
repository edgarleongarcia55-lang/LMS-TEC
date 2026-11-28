/* datos.js · "Backend simulado" con localStorage.
   Todas las funciones devuelven Promesas, igual que un fetch().
   Cuando exista el backend real, solo hay que reemplazar el cuerpo de cada método de API
   (por ejemplo: crearEjercicio -> fetch('/api/ejercicios', {method:'POST', ...})). */
(function () {
  const K = 'lms_db_v1';
  const seed = () => ({
    cursos: [
      { id: 'PRG-101', nombre: 'Programación Avanzada' },
      { id: 'PRG-102', nombre: 'Estructuras de Datos' },
      { id: 'BDD-201', nombre: 'Bases de Datos' }
    ],
    ejercicios: [{
      id: 'EJ-' + new Date().getFullYear() + '-0001', curso: 'PRG-101', titulo: 'Área de un rectángulo',
      enunciado: '<p>Escribe un programa que lea la <b>base</b> y la <b>altura</b> de un rectángulo y muestre su área.</p>',
      lenguaje: 'Python', timeout: 2,
      pruebas: [{ entrada: '4\n5', salida: '20', visibilidad: 'Pública' }, { entrada: '3\n3', salida: '9', visibilidad: 'Oculta' }]
    }],
    entregas: []
  });
  const load = () => { try { return JSON.parse(localStorage.getItem(K)) || seed(); } catch (e) { return seed(); } };
  const save = d => localStorage.setItem(K, JSON.stringify(d));
  const wait = (v, ms = 200) => new Promise(r => setTimeout(() => r(v), ms));

  window.esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  window.clean = h => { const t = document.createElement('template'); t.innerHTML = h;
    t.content.querySelectorAll('script,iframe,style,object').forEach(n => n.remove());
    t.content.querySelectorAll('*').forEach(n => [...n.attributes].forEach(a => { if (/^on/i.test(a.name) || /javascript:/i.test(a.value)) n.removeAttribute(a.name); }));
    return t.innerHTML; };
  window.session = () => { try { return JSON.parse(sessionStorage.getItem('lms_user')); } catch (e) { return null; } };

  // Revisión de sintaxis básica (simula el intérprete del sandbox)
  function sintaxis(code, lang) {
    const lines = code.split('\n'), pairs = { ')': '(', ']': '[', '}': '{' }, st = [];
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i], ln = i + 1;
      let s = raw.replace(/("[^"]*"|'[^']*')/g, '""').replace(/#.*/, '');
      if (/['"]/.test(s.replace(/""/g, ''))) return { tipo: 'SyntaxError', linea: ln, mensaje: 'unterminated string literal' };
      for (const ch of s) {
        if ('([{'.includes(ch)) st.push({ ch, ln });
        else if (pairs[ch]) { const t = st.pop(); if (!t || t.ch !== pairs[ch]) return { tipo: 'SyntaxError', linea: ln, mensaje: `unmatched '${ch}'` }; }
      }
      if (lang === 'Python' && /^\s*(def|if|elif|else|for|while|class|try|except|finally|with)\b[^#:]*[^:\s#]\s*(#.*)?$/.test(raw) && !st.length)
        return { tipo: 'SyntaxError', linea: ln, mensaje: "expected ':'" };
    }
    if (st.length) return { tipo: 'SyntaxError', linea: st[0].ln, mensaje: `'${st[0].ch}' was never closed` };
    return null;
  }

  // Evaluación simulada: sin servidor no se puede ejecutar el código real.
  function evaluar(code, ej) {
    const t0 = 0.05 + Math.random() * 0.35, err = code.trim() ? sintaxis(code, ej.lenguaje) : { tipo: 'EmptyError', linea: 1, mensaje: 'el código está vacío' };
    const total = ej.pruebas.length || 1;
    if (err) return { ok: 0, ko: total, total, puntaje: 0, ms: Math.round(t0 * 1000), estado: 'Error', error: err };
    const lee = /input\(|readline|Scanner|argv|prompt\(|cin\s*>>/.test(code), imprime = /print\(|console\.log|System\.out|cout|return /.test(code);
    let ok = 0; ej.pruebas.forEach(p => { if (imprime && (lee || !p.entrada.trim())) ok++; });
    const puntaje = Math.round(ok / total * 100);
    return { ok, ko: total - ok, total, puntaje, ms: Math.round(t0 * 1000), estado: puntaje >= 60 ? 'Aprobado' : 'Reprobado', error: null };
  }

  window.API = {
    cursos: () => wait(load().cursos),
    ejercicios: async (curso) => wait(load().ejercicios.filter(e => !curso || e.curso === curso)),
    crearEjercicio: async data => { const d = load(), n = String(d.ejercicios.length + 1).padStart(4, '0');
      const e = { ...data, id: `EJ-${new Date().getFullYear()}-${n}` }; e.enunciado = clean(e.enunciado);
      while (d.ejercicios.some(x => x.id === e.id)) e.id = `EJ-${new Date().getFullYear()}-${String(+e.id.slice(-4) + 1).padStart(4, '0')}`;
      d.ejercicios.push(e); save(d); return wait(e); },
    eliminarEjercicio: async id => { const d = load(); d.ejercicios = d.ejercicios.filter(e => e.id !== id); d.entregas = d.entregas.filter(x => x.ejercicio !== id); save(d); return wait(true, 100); },
    entregas: async (est) => wait(load().entregas.filter(x => !est || x.estudiante === est).sort((a, b) => b.fecha - a.fecha)),
    enviar: async ({ estudiante, ejercicio, codigo }) => { const d = load(), ej = d.ejercicios.find(e => e.id === ejercicio);
      if (!ej) throw new Error('Ejercicio no encontrado');
      const r = evaluar(codigo, ej), en = { id: Date.now(), estudiante, ejercicio, titulo: ej.titulo, codigo, fecha: Date.now(), ...r };
      d.entregas.push(en); save(d); return wait(en, 700); },
    ejecutar: async (codigo, lenguaje) => { const err = codigo.trim() ? sintaxis(codigo, lenguaje) : { tipo: 'EmptyError', linea: 1, mensaje: 'el código está vacío' };
      return wait({ error: err, ms: Math.round(50 + Math.random() * 250) }, 600); },
    reset: async () => { localStorage.removeItem(K); return wait(true, 100); }
  };
})();
