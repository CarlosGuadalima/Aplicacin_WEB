# Sistema de Calificaciones – Aplicación Web (UF2)

Aplicación web para registrar docentes, estudiantes, cursos, matrículas y calificaciones,
basada en el diseño de base de datos de la Unidad Formativa 2.

## Estructura

```
calificaciones_web/
├── index.html        Interfaz principal
├── css/styles.css    Estilos (adaptados a celular)
├── js/db.js          Capa de datos: tablas, llaves y validaciones
├── js/app.js         Interfaz, CRUD y consultas
├── sql/schema.sql    Script MySQL con el modelo físico y datos de ejemplo
└── README.md
```

## Cómo ejecutarla

**Aplicación web:** abra `index.html` en el navegador. No necesita servidor ni instalación.
Los datos se guardan en el navegador (localStorage). En el menú **Inicio** puede cargar
datos de ejemplo.

**Base de datos (MySQL 8.0+):**
```bash
mysql -u root -p < sql/schema.sql
```

## Modelo de datos (según UF2)

| Tabla          | Llave primaria | Llaves foráneas                                   |
|----------------|----------------|---------------------------------------------------|
| DOCENTE        | ID_Docente     | –                                                 |
| ESTUDIANTE     | ID_Estudiante  | –                                                 |
| CURSO          | ID_Curso       | ID_Docente → DOCENTE                              |
| MATRICULA      | ID_Matricula   | ID_Estudiante → ESTUDIANTE, ID_Curso → CURSO      |
| CALIFICACION   | ID_Calificacion| ID_Matricula → MATRICULA                          |

Relaciones: DOCENTE–CURSO (1:N), ESTUDIANTE–CURSO (N:M, resuelta con MATRICULA),
MATRICULA–CALIFICACION (1:N).

## Funcionalidades y requerimientos

> El archivo de la UF2 no incluye el listado de requerimientos. Los RF01–RF05 se dedujeron
> de la columna "Requerimientos que cubre" de la tabla de entidades. Revise que coincidan
> con los de su manual.

| Req. | Descripción (deducida)                              | Dónde está                          |
|------|-----------------------------------------------------|-------------------------------------|
| RF01 | Registrar estudiantes y matricularlos en cursos     | Estudiantes, Matrículas             |
| RF02 | Docente registra calificaciones                     | Calificaciones                      |
| RF03 | Asignar cursos a docentes y registrar matrículas    | Cursos, Matrículas                  |
| RF04 | Docente consulta las notas de su curso              | Consultas → Notas de un curso       |
| RF05 | Estudiante consulta sus notas con su cédula         | Consultas → Mis notas               |

## Reglas de validación

- Código (PK) obligatorio y único.
- Docente: correo con formato válido.
- Estudiante: cédula de 10 dígitos y única; fecha de nacimiento no futura.
- Curso: docente existente.
- Matrícula: estudiante y curso existentes; un estudiante no puede matricularse dos veces en el mismo curso.
- Calificación: matrícula existente; parcial Parcial 1, Parcial 2 o Final; nota entre 0 y 10;
  solo una nota por parcial dentro de cada matrícula.
- No se puede eliminar un registro que tenga registros relacionados (integridad referencial).

## Decisiones y limitaciones

- **Promedio:** se calcula como promedio simple de las notas registradas. Si su manual define
  otra fórmula (por ejemplo, ponderada), cambie la función `promedio()` en `js/app.js`.
- **Correo de docente único** en el script SQL (`UNIQUE`); es una restricción adicional a la del diseño.
- La aplicación web no tiene inicio de sesión: es una demostración de la lógica de datos.
  La versión con base de datos real requiere un servidor y autenticación.
- Los datos del navegador son locales a ese equipo y navegador.
