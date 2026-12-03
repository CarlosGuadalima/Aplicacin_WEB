/*
 * Capa de datos: guarda las tablas en localStorage y aplica las reglas
 * del diseño de la Unidad 2 (llaves primarias, foráneas, validaciones).
 */
const DB = (() => {
  const KEY = 'calificaciones_uf2_v1';
  const PK = {
    docentes: 'ID_Docente',
    estudiantes: 'ID_Estudiante',
    cursos: 'ID_Curso',
    matriculas: 'ID_Matricula',
    calificaciones: 'ID_Calificacion'
  };
  const PARCIALES = ['Parcial 1', 'Parcial 2', 'Final'];

  // Qué tablas dependen de cada tabla (tabla hija, campo foráneo)
  const DEPENDENCIAS = {
    docentes: [['cursos', 'ID_Docente']],
    estudiantes: [['matriculas', 'ID_Estudiante']],
    cursos: [['matriculas', 'ID_Curso']],
    matriculas: [['calificaciones', 'ID_Matricula']],
    calificaciones: []
  };

  const emptyData = () => Object.fromEntries(Object.keys(PK).map(t => [t, []]));

  let data = load();

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? Object.assign(emptyData(), JSON.parse(raw)) : emptyData();
    } catch (e) {
      return emptyData();
    }
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      console.warn('No se pudo guardar en el navegador:', e);
    }
  }

  const today = () => {
    const d = new Date();
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  const isDate = s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s));
  const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

  const list = t => data[t].slice();
  const find = (t, id) => data[t].find(r => r[PK[t]] === id) || null;

  function validate(t, r, editingId) {
    const pk = PK[t];
    const need = (k, label) => {
      if (r[k] === undefined || r[k] === null || String(r[k]).trim() === '')
        throw new Error(`${label} es obligatorio.`);
    };

    if (editingId === undefined) {
      need(pk, 'El código');
      if (find(t, r[pk])) throw new Error('Ya existe un registro con ese código.');
    }

    switch (t) {
      case 'docentes': {
        need('Nombre', 'El nombre');
        need('Correo', 'El correo');
        if (!isEmail(r.Correo)) throw new Error('El correo no tiene un formato válido.');
        break;
      }
      case 'estudiantes': {
        need('Nombre', 'El nombre');
        need('Cedula', 'La cédula');
        if (!/^\d{10}$/.test(r.Cedula)) throw new Error('La cédula debe tener 10 dígitos.');
        if (data.estudiantes.some(e => e.Cedula === r.Cedula && e[pk] !== editingId))
          throw new Error('Ya existe un estudiante con esa cédula.');
        if (!isDate(r.Fecha_Nacimiento)) throw new Error('La fecha de nacimiento no es válida.');
        if (r.Fecha_Nacimiento > today()) throw new Error('La fecha de nacimiento no puede ser futura.');
        break;
      }
      case 'cursos': {
        need('Nombre_Curso', 'La materia');
        need('Paralelo', 'El paralelo');
        need('ID_Docente', 'El docente');
        if (!find('docentes', r.ID_Docente)) throw new Error('El docente seleccionado no existe.');
        break;
      }
      case 'matriculas': {
        need('ID_Estudiante', 'El estudiante');
        need('ID_Curso', 'El curso');
        if (!find('estudiantes', r.ID_Estudiante)) throw new Error('El estudiante no existe.');
        if (!find('cursos', r.ID_Curso)) throw new Error('El curso no existe.');
        if (!isDate(r.Fecha_Matricula)) throw new Error('La fecha de matrícula no es válida.');
        if (data.matriculas.some(m => m.ID_Estudiante === r.ID_Estudiante &&
            m.ID_Curso === r.ID_Curso && m[pk] !== editingId))
          throw new Error('El estudiante ya está matriculado en ese curso.');
        break;
      }
      case 'calificaciones': {
        need('ID_Matricula', 'La matrícula');
        if (!find('matriculas', r.ID_Matricula)) throw new Error('La matrícula no existe.');
        if (!PARCIALES.includes(r.Parcial)) throw new Error('El parcial no es válido.');
        const nota = Number(r.Nota);
        if (r.Nota === '' || isNaN(nota) || nota < 0 || nota > 10)
          throw new Error('La nota debe estar entre 0 y 10.');
        if (!isDate(r.Fecha_Registro)) throw new Error('La fecha de registro no es válida.');
        if (data.calificaciones.some(c => c.ID_Matricula === r.ID_Matricula &&
            c.Parcial === r.Parcial && c[pk] !== editingId))
          throw new Error(`Ya existe una nota de ${r.Parcial} para esa matrícula.`);
        r.Nota = Math.round(nota * 100) / 100;
        break;
      }
    }
  }

  function insert(t, row) {
    const r = { ...row };
    validate(t, r);
    data[t].push(r);
    persist();
    return r;
  }

  function update(t, id, row) {
    const r = { ...row, [PK[t]]: id };
    validate(t, r, id);
    const i = data[t].findIndex(x => x[PK[t]] === id);
    if (i < 0) throw new Error('El registro no existe.');
    data[t][i] = r;
    persist();
  }

  function remove(t, id) {
    for (const [hija, campo] of DEPENDENCIAS[t]) {
      if (data[hija].some(r => r[campo] === id))
        throw new Error(`No se puede eliminar: tiene registros relacionados en ${hija}.`);
    }
    data[t] = data[t].filter(r => r[PK[t]] !== id);
    persist();
  }

  function seed() {
    data = emptyData();
    data.docentes.push(
      { ID_Docente: 'DOC001', Nombre: 'Docente Ejemplo Uno', Correo: 'docente1@ejemplo.edu.ec' }
    );
    data.estudiantes.push(
      { ID_Estudiante: 'EST001', Cedula: '1100000001', Nombre: 'Estudiante Ejemplo Uno', Fecha_Nacimiento: '2008-03-15' },
      { ID_Estudiante: 'EST002', Cedula: '1100000002', Nombre: 'Estudiante Ejemplo Dos', Fecha_Nacimiento: '2007-11-02' }
    );
    data.cursos.push(
      { ID_Curso: 'CUR001', Nombre_Curso: 'Programación Web', Paralelo: 'A', ID_Docente: 'DOC001' }
    );
    data.matriculas.push(
      { ID_Matricula: 'MAT001', ID_Estudiante: 'EST001', ID_Curso: 'CUR001', Fecha_Matricula: '2026-10-01' },
      { ID_Matricula: 'MAT002', ID_Estudiante: 'EST002', ID_Curso: 'CUR001', Fecha_Matricula: '2026-10-01' }
    );
    data.calificaciones.push(
      { ID_Calificacion: 'CAL001', ID_Matricula: 'MAT001', Parcial: 'Parcial 1', Nota: 8.5, Fecha_Registro: '2026-11-10' },
      { ID_Calificacion: 'CAL002', ID_Matricula: 'MAT001', Parcial: 'Parcial 2', Nota: 9, Fecha_Registro: '2026-11-25' },
      { ID_Calificacion: 'CAL003', ID_Matricula: 'MAT002', Parcial: 'Parcial 1', Nota: 7.25, Fecha_Registro: '2026-11-10' }
    );
    persist();
  }

  function reset() {
    data = emptyData();
    persist();
  }

  return { PK, PARCIALES, list, find, insert, update, remove, seed, reset };
})();
