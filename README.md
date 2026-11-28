# LMS Tec

Plataforma de ejercicios de programación con panel de **profesor** y panel de **estudiante**.

---

## Frontend

### Cómo correrlo
1. Copia la carpeta `Frontend_LMS` en `C:\xampp\htdocs\`.
2. Inicia **Apache** desde el panel de XAMPP.
3. Abre `http://localhost/Frontend_LMS/` en el navegador (carga `index.html`, que es el inicio de sesión).

No necesita instalar nada: es HTML, CSS y JavaScript puro.

### Estructura
```
Frontend_LMS/
├── index.html          página de entrada: inicio de sesión
├── estudiante.html     panel del estudiante
├── profesor.html       panel del profesor
├── css/estilos.css     estilos de todo el sitio (incluye adaptación a móvil)
├── img/                iconos (icons.svg) y favicon
└── js/
    ├── app.js          utilidades de interfaz: vistas, menú, modales, editor de código, carga de archivos
    ├── datos.js        API SIMULADA con localStorage (ver "Conexión con el backend")
    ├── datos-extra.js  SIMULACIÓN TEMPORAL de métodos nuevos (editar ejercicio, estudiantes, matrícula). Se borra cuando exista el backend
    ├── red.js          manejo de errores de red sobre window.API (cargando, sin conexión, sesión expirada)
    ├── login.js        formulario de login
    ├── estudiante.js   lógica del panel del estudiante
    └── profesor.js     lógica del panel del profesor
```
Orden de carga de scripts en los paneles: `app.js` → `datos.js` → `datos-extra.js` → `red.js` → `estudiante.js` / `profesor.js`.

### Conexión con el backend
Todo el contacto con datos pasa por el objeto `window.API` (hoy definido en `js/datos.js`, que guarda en `localStorage`).
Para conectar el backend real solo hay que reescribir el cuerpo de cada método de `API` con `fetch`, manteniendo
los mismos nombres, parámetros y formas de respuesta. Ver **`CONTRATO-API.md`** (la columna "¿Nuevo?" marca lo que aún no existe en `datos.js`).

`red.js` envuelve cada método de `API` automáticamente, así que los errores de red, 401, 403 y 5xx se muestran sin
código adicional, siempre que los métodos lancen un `Error` con la propiedad `status` (ver el contrato).

### Notas de interfaz
- Archivos que se pueden cargar en los editores: `.py`, `.js`, `.java`, `.cpp`, `.txt` (máx. 200 KB). El servidor debe validarlo otra vez.
- El resaltado de código cubre Python, JavaScript, Java y C++.
- Accesibilidad: los modales se cierran con Esc y atrapan el foco; el editor de código se abandona con Esc y luego Tab.

---

## Backend

_(Sección para completar por quien desarrolla el servidor: requisitos, instalación, base de datos, variables de entorno y cómo iniciarlo.)_
