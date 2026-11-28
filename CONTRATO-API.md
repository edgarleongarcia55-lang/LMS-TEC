# Contrato de la API (guía rápida para el backend)

Este documento dice **qué le pide el frontend al servidor**. No define rutas: esas las decides tú. Si algo cambia, avisa para ajustar el frontend.

## 1. Cómo se conecta

Todo el frontend habla con el servidor a través de un solo objeto: **`window.API`**.
Hoy está en `js/datos.js` y guarda todo en `localStorage` (es una simulación).

**Tu trabajo:** reescribir cada método de `API` para que use `fetch` a tu servidor.
Mantén los **mismos nombres** y que devuelvan la **misma forma de datos** (sección 4). Así no hay que tocar nada más del frontend.

Cada método devuelve una **Promesa**.

## 2. Cómo avisar de un error

Si algo falla, lanza un `Error` con el código HTTP en la propiedad `status`:

```js
const err = new Error('Mensaje claro para el usuario');
err.status = res.status;   // 401, 403, 500...
throw err;
```

El frontend reacciona solo:

| status | Qué pasa en pantalla |
|---|---|
| 401 | Cierra la sesión y manda al login ("Tu sesión expiró") |
| 403 | Avisa "No tienes permiso" |
| 500 o más | Avisa "El servidor tuvo un problema" |
| Otro (400, 404, 409…) | Muestra tu `err.message` tal cual |

Usa mensajes que un estudiante pueda entender (por ejemplo: "Ya usaste todos tus intentos").

## 3. Métodos

| Método | Recibe | Devuelve | ¿Nuevo? |
|---|---|---|---|
| `cursos()` | nada | lista de cursos | |
| `ejercicios(curso?)` | id de curso (opcional) | lista de ejercicios | |
| `crearEjercicio(datos)` | un ejercicio sin `id` | el ejercicio creado, con `id` | |
| `eliminarEjercicio(id)` | id | `true` (también borra sus entregas) | |
| `entregas(estudiante?)` | usuario (opcional) | lista de entregas, la más reciente primero | |
| `enviar({estudiante, ejercicio, codigo})` | los 3 datos | la entrega ya evaluada | |
| `ejecutar(codigo, lenguaje, ejercicioId)` | los 3 datos | `{ error, ms }` | Tercer parámetro nuevo |
| `actualizarEjercicio(id, datos)` | id y campos del ejercicio | el ejercicio actualizado (404 si no existe) | **Sí** |
| `estudiantes()` | nada | lista de estudiantes | **Sí** |
| `estudiante(usuario)` | usuario | un estudiante con sus cursos | **Sí** |
| `actualizarMatricula(usuario, cursos)` | usuario y lista **completa** de ids de curso | el estudiante actualizado | **Sí** |
| `reset()` | nada | `true` | Solo para la demo. No hace falta en el backend real |

**Para los métodos nuevos:** hoy los simula `js/datos-extra.js`. Cuando existan los tuyos, **borra ese archivo** y su línea `<script>` en `profesor.html` y `estudiante.html`.

**Sobre `ejecutar`:** la vista Evaluaciones ahora está ligada a un ejercicio. Úsalo para aplicar su `timeout` y su lenguaje.

## 4. Forma de los datos

**Curso**
```js
{ id: "PRG-101", nombre: "Programación Avanzada" }
```

**Ejercicio**
```js
{
  id: "EJ-2026-0001",
  curso: "PRG-101",
  titulo: "Área de un rectángulo",
  enunciado: "<p>Texto con HTML…</p>",
  lenguaje: "Python",            // Python, JavaScript, Java o C++
  timeout: 2,                    // segundos, de 1 a 60
  fechaLimite: "2026-12-31",     // o "" si no hay
  intentosMax: 3,                // de 1 a 50, o 0 si no hay límite
  pruebas: [
    { entrada: "4\n5", salida: "20", visibilidad: "Pública" },   // "Pública" u "Oculta"
    { entrada: "3\n3", salida: "9",  visibilidad: "Oculta" }
  ]
}
```

**Entrega**
```js
{
  id: 1731000000000,
  estudiante: "STU1001",
  ejercicio: "EJ-2026-0001",
  titulo: "Área de un rectángulo",
  codigo: "print(...)",
  fecha: 1731000000000,          // milisegundos
  ok: 2, ko: 0, total: 2,        // pruebas aprobadas, fallidas y total
  puntaje: 100,                  // 0 a 100
  ms: 120,                       // tiempo de ejecución en milisegundos
  estado: "Aprobado",            // "Aprobado", "Reprobado" o "Error"
  error: null                    // o { tipo: "SyntaxError", linea: 3, mensaje: "..." }
}
```

**Estudiante**
```js
{ id: "STU1001", nombre: "Ana Torres", cursos: ["PRG-101", "PRG-102"] }
```

## 5. Lo que el servidor debe hacer cumplir

El frontend solo **muestra avisos y bloquea botones**. Eso no es seguridad: cualquiera puede saltárselo. El servidor debe:

- [ ] **Login real:** validar usuario y contraseña, y que el **rol lo decida el servidor**.
- [ ] **Intentos y fecha límite:** rechazar `enviar` si ya se agotaron los intentos o pasó la fecha.
- [ ] **Matrícula:** devolver a cada estudiante solo los ejercicios de sus cursos.
- [ ] **Pruebas ocultas:** nunca enviar la `salida` de las pruebas ocultas al estudiante.
- [ ] **Evaluar de verdad:** ejecutar el código y aplicar el `timeout`.
- [ ] **Validar de nuevo** lo que ya valida el frontend: título (máx. 100), `timeout` (1 a 60), `intentosMax` (1 a 50), archivos (máx. 200 KB; `.py`, `.js`, `.java`, `.cpp`, `.txt`).
- [ ] **Limpiar el HTML** del `enunciado` antes de guardarlo.
- [ ] **Cerrar sesión:** en `js/app.js`, la función `cerrarSesion()` tiene un comentario `BACKEND` donde llamar a tu endpoint.

## 6. Cómo cuenta el frontend el estado del estudiante

Para mostrar Pendiente, Resuelto, Vencido o Sin intentos, usa las entregas de ese estudiante:

- **Resuelto:** hay al menos una entrega con `estado === "Aprobado"`.
- **Intentos usados:** cuántas entregas hay de ese ejercicio (cuenta todas, incluso las que dieron error).
- **Vencido o Sin intentos:** según `fechaLimite` e `intentosMax`.

## 7. Detalles que conviene saber

- **Búsqueda y paginación:** hoy se hacen en el navegador (10 por página). Si las listas crecen mucho, pásalas al servidor y avísame.
- **CORS:** si el servidor corre en otro puerto o dirección, habilítalo de tu lado.
- **Errores de red:** el frontend ya muestra "cargando", "sin conexión" y botón "Reintentar". No hay que programar nada extra.
