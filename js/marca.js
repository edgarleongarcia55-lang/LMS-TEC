/* marca.js · NOMBRE DE LA APLICACIÓN
   Para renombrar el proyecto, cambia SOLO la constante de abajo.
   Se aplica a todos los elementos con [data-marca] y al <title> de cada página
   (el <title> trae "?????" como marcador; si ya lo cambiaste antes, se reemplaza el nombre anterior). */
const NOMBRE_APP = '?????';

(function () {
  const previo = (document.body.dataset.marcaPrevia) || '?????';
  document.querySelectorAll('[data-marca]').forEach(el => { el.textContent = NOMBRE_APP; });
  document.title = document.title.split(previo).join(NOMBRE_APP);
})();
