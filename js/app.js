/*
 * Interfaz: menú, CRUD de cada entidad y consultas (RF04 y RF05).
 */
const ENT = {
  docentes: {
    titulo: 'Docentes',
    campos: [
      { k: 'ID_Docente', l: 'Código', t: 'text', req: true },
      { k: 'Nombre', l: 'Nombres y apellidos', t: 'text', req: true },
      { k: 'Correo', l: 'Correo institucional', t: 'email', req: true }
    ],
    cols: ['ID_Docente', 'Nombre', 'Correo']
  },
  estudiantes: {
    titulo: 'Estudiantes',
    campos: [
      { k: 'ID_Estudiante', l: 'Código', t: 'text', req: true },
      { k: 'Cedula', l: 'Cédula (10 dígitos)', t: 'text', req: true },
      { k: 'Nombre', l: 'Nombres y apellidos', t: 'text', req: true },
      { k: 'Fecha_Nacimiento', l: 'Fecha de nacimiento', t: 'date', req: true }
    ],
    cols: ['ID_Estudiante', 'Cedula', 'Nombre', 'Fecha_Nacimiento']
  },
  cursos: {
    titulo: 'Cursos',
    campos: [
      { k: 'ID_Curso', l: 'Código', t: 'text', req: true },
      { k: 'Nombre_Curso', l: 'Materia', t: 'text', req: true },
      { k: 'Paralelo', l: 'Paralelo', t: 'text', req: true },
      { k: 'ID_Docente', l: 'Docente', t: 'select', ref: 'docentes', req: true }
    ],
    cols: ['ID_Curso', 'Nombre_Curso', 'Paralelo', 'ID_Docente']
  },
  matriculas: {
    titulo: 'Matrículas',
    campos: [
      { k: 'ID_Matricula', l: 'Código', t: 'text', req: true },
      { k: 'ID_Estudiante', l: 'Estudiante', t: 'select', ref: 'estudiantes', req: true },
      { k: 'ID_Curso', l: 'Curso', t: 'select', ref: 'cursos', req: true },
      { k: 'Fecha_Matricula', l: 'Fecha de matrícula', t: 'date', req: true }
    ],
    cols: ['ID_Matricula', 'ID_Estudiante', 'ID_Curso', 'Fecha_Matricula']
  },
  calificaciones: {
    titulo: 'Calificaciones',
    campos: [
      { k: 'ID_Calificacion', l: 'Código', t: 'text', req: true },
      { k: 'ID_Matricula', l: 'Matrícula', t: 'select', ref: 'matriculas', req: true },
      { k: 'Parcial', l: 'Parcial', t: 'select', opts: DB.PARCIALES, req: true },
      { k: 'Nota', l: 'Nota (0 a 10)', t: 'number', req: true },
      { k: 'Fecha_Registro', l: 'Fecha de registro', t: 'date', req: true }
    ],
    cols: ['ID_Calificacion', 'ID_Matricula', 'Parcial', 'Nota', 'Fecha_Registro']
  }
};

let vista = 'inicio';
let editando = null;            // { t, id } ; id === null para registro nuevo
let consulta = { curso: '', cedula: '' };

const esc = v => String(v ?? '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function etiqueta(t, r) {
  switch (t) {
    case 'docentes': return r.Nombre;
    case 'estudiantes': return `${r.Nombre} (${r.Cedula})`;
    case 'cursos': return `${r.Nombre_Curso} - Paralelo ${r.Paralelo}`;
    case 'matriculas': {
      const e = DB.find('estudiantes', r.ID_Estudiante);
      const c = DB.find('cursos', r.ID_Curso);
      return `${e ? e.Nombre : r.ID_Estudiante} | ${c ? c.Nombre_Curso + ' ' + c.Paralelo : r.ID_Curso}`;
    }
  }
  return r[DB.PK[t]];
}

function celda(t, col, r) {
  const campo = ENT[t].campos.find(c => c.k === col);
  let v = r[col];
  if (campo && campo.ref) {
    const ref = DB.find(campo.ref, v);
    v = ref ? etiqueta(campo.ref, ref) : v;
  }
  return esc(v);
}

function mostrarMsg(texto, esError = false) {
  const el = document.getElementById('aviso');
  el.textContent = texto;
  el.className = 'aviso' + (esError ? ' error' : '');
  if (texto) clearTimeout(mostrarMsg.t);
  if (texto) mostrarMsg.t = setTimeout(() => { el.textContent = ''; }, 4000);
}

/* ---------- Inicio ---------- */
function vistaInicio() {
  const n = t => DB.list(t).length;
  return `
    <div class="cabecera"><h2>Bienvenido</h2></div>
    <div class="resumen">
      <div><strong>${n('docentes')}</strong>Docentes</div>
      <div><strong>${n('estudiantes')}</strong>Estudiantes</div>
      <div><strong>${n('cursos')}</strong>Cursos</div>
      <div><strong>${n('matriculas')}</strong>Matrículas</div>
      <div><strong>${n('calificaciones')}</strong>Notas registradas</div>
    </div>
    <div class="tarjeta">
      <h3>Datos de prueba</h3>
      <p class="vacio">Puede cargar datos de ejemplo para probar el sistema o borrar todo y empezar desde cero.</p>
      <div class="acc">
        <button class="primario" data-accion="cargar-ejemplo">Cargar datos de ejemplo</button>
        <button class="peligro" data-accion="borrar-todo">Borrar todos los datos</button>
      </div>
    </div>`;
}

/* ---------- CRUD genérico ---------- */
function opcionesRef(ref) {
  return DB.list(ref).map(r => ({ v: r[DB.PK[ref]], l: etiqueta(ref, r) }));
}

function formulario(t, ed) {
  const campos = ENT[t].campos.map(c => {
    const val = ed ? ed[c.k] : '';
    const id = `f_${c.k}`;
    const req = c.req ? 'required' : '';
    let input;
    if (c.t === 'select') {
      const ops = c.ref ? opcionesRef(c.ref) : c.opts.map(o => ({ v: o, l: o }));
      input = `<select id="${id}" ${req}>
        <option value="">-- Seleccione --</option>
        ${ops.map(o => `<option value="${esc(o.v)}" ${String(o.v) === String(val) ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}
      </select>`;
    } else if (c.t === 'number') {
      input = `<input id="${id}" type="number" step="0.01" min="0" max="10" value="${esc(val)}" ${req}>`;
    } else {
      const solo = ed && c.k === DB.PK[t] ? 'readonly' : '';
      input = `<input id="${id}" type="${c.t}" value="${esc(val)}" ${req} ${solo}>`;
    }
    return `<label>${esc(c.l)}${input}</label>`;
  }).join('');

  return `
    <form class="tarjeta" data-accion="guardar" data-t="${t}" data-id="${ed ? esc(ed[DB.PK[t]]) : ''}" novalidate>
      <h3>${ed ? 'Editar registro' : 'Nuevo registro'}</h3>
      <div class="grid">${campos}</div>
      <p class="error" id="error-form" role="alert"></p>
      <div class="acc">
        <button type="submit" class="primario">Guardar</button>
        <button type="button" data-accion="cancelar">Cancelar</button>
      </div>
    </form>`;
}

function vistaCrud(t) {
  const cfg = ENT[t];
  const enEdicion = editando && editando.t === t;
  const ed = enEdicion && editando.id !== null ? DB.find(t, editando.id) : null;
  const mostrarForm = enEdicion;
  const filas = DB.list(t);

  return `
    <div class="cabecera">
      <h2>${cfg.titulo}</h2>
      ${mostrarForm ? '' : `<button class="primario" data-accion="nuevo" data-t="${t}">+ Nuevo</button>`}
    </div>
    ${mostrarForm ? formulario(t, ed) : ''}
    <div class="tabla-wrap">
      <table>
        <thead><tr>
          ${cfg.cols.map(c => `<th>${esc(cfg.campos.find(x => x.k === c).l)}</th>`).join('')}
          <th>Acciones</th>
        </tr></thead>
        <tbody>
          ${filas.length ? filas.map(r => `
            <tr>
              ${cfg.cols.map(c => `<td>${celda(t, c, r)}</td>`).join('')}
              <td class="acc">
                <button data-accion="editar" data-t="${t}" data-id="${esc(r[DB.PK[t]])}">Editar</button>
                <button class="peligro" data-accion="borrar" data-t="${t}" data-id="${esc(r[DB.PK[t]])}">Eliminar</button>
              </td>
            </tr>`).join('')
          : `<tr><td colspan="${cfg.cols.length + 1}">Sin registros todavía.</td></tr>`}
        </tbody>
      </table>
    </div>`;
}

/* ---------- Consultas ---------- */
const PARCIALES_TXT = DB.PARCIALES;

function notasDeMatricula(idMatricula) {
  const notas = {};
  DB.list('calificaciones')
    .filter(c => c.ID_Matricula === idMatricula)
    .forEach(c => { notas[c.Parcial] = c.Nota; });
  return notas;
}

// Promedio simple de las notas registradas de la matrícula
function promedio(notas) {
  const v = Object.values(notas);
  if (!v.length) return '—';
  return (v.reduce((a, b) => a + b, 0) / v.length).toFixed(2);
}

const celdaNota = n => (n === undefined ? '—' : esc(n));

function tablaNotas(filas, encabezados) {
  return `
    <div class="tabla-wrap"><table>
      <thead><tr>${encabezados.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${filas.join('')}</tbody>
    </table></div>`;
}

function vistaConsultas() {
  // RF04: docente consulta las notas de un curso
  const opcionesCurso = DB.list('cursos').map(c =>
    `<option value="${esc(c.ID_Curso)}" ${c.ID_Curso === consulta.curso ? 'selected' : ''}>${esc(etiqueta('cursos', c))}</option>`
  ).join('');

  let bloqueCurso = '';
  if (consulta.curso) {
    const mats = DB.list('matriculas').filter(m => m.ID_Curso === consulta.curso);
    const filas = mats.map(m => {
      const est = DB.find('estudiantes', m.ID_Estudiante);
      const notas = notasDeMatricula(m.ID_Matricula);
      return `<tr>
        <td>${esc(est ? est.Nombre : m.ID_Estudiante)}</td>
        <td>${esc(est ? est.Cedula : '')}</td>
        ${PARCIALES_TXT.map(p => `<td>${celdaNota(notas[p])}</td>`).join('')}
        <td><strong>${promedio(notas)}</strong></td>
      </tr>`;
    });
    bloqueCurso = mats.length
      ? tablaNotas(filas, ['Estudiante', 'Cédula', ...PARCIALES_TXT, 'Promedio'])
      : '<p class="vacio">Este curso no tiene estudiantes matriculados.</p>';
  }

  // RF05: estudiante consulta sus notas con su cédula
  let bloqueEstudiante = '';
  if (consulta.cedula) {
    const est = DB.list('estudiantes').find(e => e.Cedula === consulta.cedula);
    if (!est) {
      bloqueEstudiante = '<p class="error">No se encontró ningún estudiante con esa cédula.</p>';
    } else {
      const mats = DB.list('matriculas').filter(m => m.ID_Estudiante === est.ID_Estudiante);
      const filas = mats.map(m => {
        const c = DB.find('cursos', m.ID_Curso);
        const d = c ? DB.find('docentes', c.ID_Docente) : null;
        const notas = notasDeMatricula(m.ID_Matricula);
        return `<tr>
          <td>${esc(c ? c.Nombre_Curso : '')}</td>
          <td>${esc(c ? c.Paralelo : '')}</td>
          <td>${esc(d ? d.Nombre : '')}</td>
          ${PARCIALES_TXT.map(p => `<td>${celdaNota(notas[p])}</td>`).join('')}
          <td><strong>${promedio(notas)}</strong></td>
        </tr>`;
      });
      bloqueEstudiante = `
        <p><strong>${esc(est.Nombre)}</strong> · Cédula ${esc(est.Cedula)}</p>
        ${mats.length
          ? tablaNotas(filas, ['Materia', 'Paralelo', 'Docente', ...PARCIALES_TXT, 'Promedio'])
          : '<p class="vacio">No está matriculado en ningún curso.</p>'}`;
    }
  }

  return `
    <div class="cabecera"><h2>Consultas</h2></div>

    <div class="tarjeta">
      <h3>Notas de un curso (docente)</h3>
      <label>Curso
        <select data-accion="cambiar-curso">
          <option value="">-- Seleccione un curso --</option>
          ${opcionesCurso}
        </select>
      </label>
      <div style="margin-top:12px">${bloqueCurso}</div>
    </div>

    <div class="tarjeta">
      <h3>Mis notas (estudiante)</h3>
      <form data-accion="buscar-cedula" class="acc" style="margin-top:0">
        <input type="text" inputmode="numeric" maxlength="10" placeholder="Cédula (10 dígitos)"
               value="${esc(consulta.cedula)}" required style="flex:1;min-width:200px">
        <button type="submit" class="primario">Consultar</button>
      </form>
      <div style="margin-top:12px">${bloqueEstudiante}</div>
    </div>`;
}

/* ---------- Render y eventos ---------- */
function render() {
  document.querySelectorAll('.menu button').forEach(b =>
    b.classList.toggle('activo', b.dataset.vista === vista));

  const cont = document.getElementById('contenido');
  if (vista === 'inicio') cont.innerHTML = vistaInicio();
  else if (vista === 'consultas') cont.innerHTML = vistaConsultas();
  else cont.innerHTML = vistaCrud(vista);
}

function guardarForm(form) {
  const t = form.dataset.t;
  const id = form.dataset.id || null;
  const row = {};
  ENT[t].campos.forEach(c => {
    const v = form.querySelector(`#f_${c.k}`).value.trim();
    row[c.k] = c.t === 'number' ? (v === '' ? '' : Number(v)) : v;
  });
  try {
    if (id === null) DB.insert(t, row);
    else DB.update(t, id, row);
    editando = null;
    render();
    mostrarMsg('Registro guardado correctamente.');
  } catch (err) {
    form.querySelector('#error-form').textContent = err.message;
  }
}

function borrar(t, id) {
  if (!confirm('¿Eliminar este registro?')) return;
  try {
    DB.remove(t, id);
    if (editando && editando.id === id) editando = null;
    render();
    mostrarMsg('Registro eliminado.');
  } catch (err) {
    mostrarMsg(err.message, true);
  }
}

document.addEventListener('click', e => {
  const menu = e.target.closest('[data-vista]');
  if (menu) {
    vista = menu.dataset.vista;
    editando = null;
    render();
    return;
  }

  const b = e.target.closest('[data-accion]');
  if (!b) return;
  switch (b.dataset.accion) {
    case 'nuevo':
      editando = { t: b.dataset.t, id: null };
      render();
      break;
    case 'editar':
      editando = { t: b.dataset.t, id: b.dataset.id };
      render();
      break;
    case 'cancelar':
      editando = null;
      render();
      break;
    case 'borrar':
      borrar(b.dataset.t, b.dataset.id);
      break;
    case 'cargar-ejemplo':
      if (confirm('Esto reemplazará los datos actuales. ¿Continuar?')) {
        DB.seed();
        render();
        mostrarMsg('Datos de ejemplo cargados.');
      }
      break;
    case 'borrar-todo':
      if (confirm('Se eliminarán TODOS los datos. ¿Continuar?')) {
        DB.reset();
        editando = null;
        render();
        mostrarMsg('Todos los datos fueron eliminados.');
      }
      break;
  }
});

document.addEventListener('submit', e => {
  const form = e.target;
  if (form.dataset.accion === 'guardar') {
    e.preventDefault();
    guardarForm(form);
  } else if (form.dataset.accion === 'buscar-cedula') {
    e.preventDefault();
    consulta.cedula = form.querySelector('input').value.trim();
    render();
  }
});

document.addEventListener('change', e => {
  if (e.target.dataset.accion === 'cambiar-curso') {
    consulta.curso = e.target.value;
    render();
  }
});

render();
