/* login.js · validación y redirección por rol (index.html) */
document.addEventListener('DOMContentLoaded', () => {
  const body = document.body;
  let role = body.dataset.role || 'estudiante';
  const form = $('#loginForm'), user = $('#user'), pass = $('#pass');
  const DEST = { profesor: 'profesor.html', estudiante: 'estudiante.html' };

  // Selector de rol (solo en index.html)
  $$('#roleTabs button').forEach(b => b.addEventListener('click', () => {
    role = b.dataset.role;
    $$('#roleTabs button').forEach(x => x.classList.toggle('active', x === b));
    user.placeholder = role === 'profesor' ? 'Ej: profesor@lmstec.edu' : 'Ej: STU1001';
    $('#roleText').textContent = role === 'profesor' ? 'Accede al Panel del Profesor' : 'Accede al Panel del Estudiante';
  }));

  // Mostrar / ocultar contraseña
  $('#togglePw').addEventListener('click', () => { pass.type = pass.type === 'password' ? 'text' : 'password'; });
  $('#forgot').addEventListener('click', e => { e.preventDefault(); toast('Contacta al administrador para restablecer tu contraseña'); });

  // Recordar usuario
  const saved = localStorage.getItem('lms_remember_' + role);
  if (saved) { user.value = saved; $('#remember').checked = true; }

  const mark = (el, errEl, bad) => { el.classList.toggle('invalid', bad); errEl.classList.toggle('show', bad); return !bad; };
  [user, pass].forEach(i => i.addEventListener('input', () => { i.classList.remove('invalid'); $('#' + i.id + 'Err').classList.remove('show'); $('#formErr').classList.remove('show'); }));

  form.addEventListener('submit', e => {
    e.preventDefault();
    const okU = mark(user, $('#userErr'), user.value.trim().length < 3);
    const okP = mark(pass, $('#passErr'), pass.value.length < 4);
    if (!okU || !okP) return;

    // DEMO: aquí se conectará el backend (fetch a la API de autenticación)
    if ($('#remember').checked) localStorage.setItem('lms_remember_' + role, user.value.trim());
    else localStorage.removeItem('lms_remember_' + role);
    sessionStorage.setItem('lms_user', JSON.stringify({ name: user.value.trim(), role }));

    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.innerHTML = '<span class="spin"></span> Ingresando...';
    setTimeout(() => { location.href = DEST[role]; }, 600);
  });
});
