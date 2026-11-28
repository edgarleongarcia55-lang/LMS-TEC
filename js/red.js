/* red.js · manejo de fallos de red para TODAS las llamadas de window.API.
   - Muestra una barra de "cargando" si una llamada tarda más de 300 ms.
   - Fallo de red, tiempo agotado o error 5xx: avisa con un mensaje claro.
   - 401 (sesión expirada): cierra la sesión local y manda al login.
   - 403 (sin permiso): avisa.
   Se carga DESPUÉS de datos.js (o del archivo que defina window.API) y ANTES de profesor.js / estudiante.js.
   No cambia lo que hace API ni lo que devuelve: solo envuelve cada método.
   BACKEND: para que 401/403/5xx se reconozcan, los métodos de API deben lanzar un Error con la propiedad
   `status` igual al código HTTP (ver CONTRATO-API.md). Un error sin `status` se trata como error de la
   aplicación y lo muestra quien llamó. */
(function () {
  if (!window.API) { console.warn('red.js: window.API no existe; cárgalo después de datos.js'); return; }

  // ---------- Indicador "cargando" ----------
  let activas = 0, timer = null, barra = null;
  const getBarra = () => {
    if (!barra) {
      barra = document.createElement('div'); barra.className = 'net-bar'; barra.hidden = true;
      barra.setAttribute('role', 'progressbar'); barra.setAttribute('aria-label', 'Cargando');
      document.body.appendChild(barra);
    }
    return barra;
  };
  const inicio = () => {
    if (++activas === 1) timer = setTimeout(() => { getBarra().hidden = false; document.body.setAttribute('aria-busy', 'true'); }, 300);
  };
  const fin = () => {
    if (--activas > 0) return;
    activas = 0; clearTimeout(timer);
    if (barra) barra.hidden = true;
    document.body.removeAttribute('aria-busy');
  };

  // ---------- Clasificación de errores ----------
  let saliendo = false;
  const sesionExpirada = () => {
    if (saliendo) return; saliendo = true;
    sessionStorage.removeItem('lms_user');
    toast('Tu sesión expiró. Vuelve a iniciar sesión.');
    setTimeout(() => location.replace('index.html'), 1500);
  };
  function tipo(err) {
    const st = err && err.status;
    if (st === 401) return 'sesion';
    if (st === 403) return 'permiso';
    if (st >= 500) return 'servidor';
    if (err && (err.name === 'TimeoutError' || err.name === 'AbortError')) return 'tiempo';
    if (!navigator.onLine || (err instanceof TypeError && /fetch|network|load failed/i.test(err.message))) return 'red';
    return null; // error de la aplicación: lo muestra quien llamó
  }
  const MENSAJES = {
    permiso: 'No tienes permiso para hacer esto.',
    servidor: 'El servidor tuvo un problema. Inténtalo de nuevo en unos minutos.',
    tiempo: 'El servidor tardó demasiado en responder. Inténtalo de nuevo.',
    red: 'No hay conexión con el servidor. Revisa tu red e inténtalo de nuevo.'
  };
  function manejar(err) {
    const t = tipo(err);
    if (!t || !err || typeof err !== 'object') return;
    err.manejado = true; // quien llamó puede usar err.manejado para no repetir el aviso
    if (t === 'sesion') sesionExpirada(); else toast(MENSAJES[t]);
  }

  // ---------- Envoltorio de cada método de API ----------
  Object.keys(window.API).forEach(k => {
    const f = window.API[k];
    if (typeof f !== 'function') return;
    window.API[k] = async (...args) => {
      inicio();
      try { return await f.apply(window.API, args); }
      catch (err) { manejar(err); throw err; }
      finally { fin(); }
    };
  });

  // Errores que nadie capturó: no dejar la pantalla sin respuesta
  window.addEventListener('unhandledrejection', e => {
    if (e.reason && e.reason.manejado) { e.preventDefault(); return; }
    console.error(e.reason);
    toast('Ocurrió un error inesperado. Inténtalo de nuevo.');
  });
  window.addEventListener('offline', () => toast('Sin conexión a internet.'));
  window.addEventListener('online', () => toast('Conexión restablecida.'));
})();
