/* datos-extra.js · SIMULACIÓN TEMPORAL de los métodos nuevos de API
   (editar ejercicio, estudiantes y matrícula por curso).

   BACKEND: este archivo NO es el backend. Existe solo para que el frontend se pueda ver y probar
   mientras no hay servidor. Cuando existan los endpoints reales:
     1. Implementar estos métodos en el objeto API real (ver CONTRATO-API.md, sección "NUEVO").
     2. Borrar este archivo y su <script> en profesor.html y estudiante.html.
   No modifica datos.js: solo agrega métodos a window.API (y envuelve reset()).
   Se carga DESPUÉS de datos.js y ANTES de red.js. */
(function () {
  if (!window.API) return;
  const KD = 'lms_db_v1';          // la misma clave que usa datos.js para cursos/ejercicios/entregas
  const KX = 'lms_db_extra_v1';    // clave propia de esta simulación (estudiantes y matrícula)
  const wait = (v, ms = 200) => new Promise(r => setTimeout(() => r(v), ms));
  const leer = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const fallo = (msg, status) => { const e = new Error(msg); e.status = status; return e; };

  // ---- Estudiantes y matrícula ----
  const semilla = () => ({ estudiantes: [
    { id: 'STU1001', nombre: 'Ana Torres', cursos: ['PRG-101', 'PRG-102'] },
    { id: 'STU1002', nombre: 'Luis Pérez', cursos: ['PRG-101'] },
    { id: 'STU1003', nombre: 'María Gómez', cursos: ['BDD-201'] }
  ] });
  const cargarX = () => leer(KX) || semilla();
  const guardarX = x => localStorage.setItem(KX, JSON.stringify(x));

  // Estudiante por su usuario. Si no existe se crea matriculado en todos los cursos
  // (así quien entra con cualquier nombre en la demo sigue viendo los ejercicios).
  window.API.estudiante = async usuario => {
    const x = cargarX(); let e = x.estudiantes.find(s => s.id === usuario);
    if (!e) {
      const cs = await window.API.cursos();
      e = { id: usuario, nombre: usuario, cursos: cs.map(c => c.id) };
      x.estudiantes.push(e); guardarX(x);
    }
    return wait({ ...e }, 100);
  };

  // Lista para el profesor. Incluye a quien ya envió entregas aunque no estuviera registrado.
  window.API.estudiantes = async () => {
    const x = cargarX(), cs = await window.API.cursos(), en = await window.API.entregas();
    let cambio = !localStorage.getItem(KX);
    en.forEach(n => {
      if (!x.estudiantes.some(s => s.id === n.estudiante)) {
        x.estudiantes.push({ id: n.estudiante, nombre: n.estudiante, cursos: cs.map(c => c.id) }); cambio = true;
      }
    });
    if (cambio) guardarX(x);
    return wait(x.estudiantes.map(s => ({ ...s, cursos: [...s.cursos] })), 150);
  };

  // Reemplaza la lista de cursos en los que está matriculado un estudiante.
  window.API.actualizarMatricula = async (usuario, cursos) => {
    const x = cargarX(), e = x.estudiantes.find(s => s.id === usuario);
    if (!e) throw fallo('Estudiante no encontrado', 404);
    const validos = (await window.API.cursos()).map(c => c.id);
    e.cursos = [...new Set(cursos)].filter(c => validos.includes(c));
    guardarX(x);
    return wait({ ...e }, 150);
  };

  // ---- Editar ejercicio ----
  // Lee el estado completo con los métodos públicos de API (por si datos.js aún no guardó nada).
  const base = async () => leer(KD) || {
    cursos: await window.API.cursos(), ejercicios: await window.API.ejercicios(), entregas: await window.API.entregas()
  };
  window.API.actualizarEjercicio = async (id, datos) => {
    const d = await base(), i = d.ejercicios.findIndex(e => e.id === id);
    if (i < 0) throw fallo('Ejercicio no encontrado', 404);
    const nuevo = { ...d.ejercicios[i], ...datos, id };
    nuevo.enunciado = window.clean ? window.clean(nuevo.enunciado) : nuevo.enunciado;
    d.ejercicios[i] = nuevo;
    localStorage.setItem(KD, JSON.stringify(d));
    return wait(nuevo, 200);
  };

  // reset() también limpia la matrícula simulada
  const reset0 = window.API.reset;
  window.API.reset = async () => { localStorage.removeItem(KX); return reset0 ? reset0() : true; };
})();
