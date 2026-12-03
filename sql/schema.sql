-- Base de datos: Sistema de Calificaciones
-- Modelo físico derivado del diseño de la Unidad Formativa 2 (MySQL 8.0+)

CREATE DATABASE IF NOT EXISTS calificaciones CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE calificaciones;

-- Entidad DOCENTE
CREATE TABLE DOCENTE (
    ID_Docente VARCHAR(20)  PRIMARY KEY,
    Nombre     VARCHAR(120) NOT NULL,
    Correo     VARCHAR(120) NOT NULL UNIQUE
);

-- Entidad ESTUDIANTE (la cédula se guarda como texto)
CREATE TABLE ESTUDIANTE (
    ID_Estudiante    VARCHAR(20)  PRIMARY KEY,
    Cedula           CHAR(10)     NOT NULL UNIQUE,
    Nombre           VARCHAR(120) NOT NULL,
    Fecha_Nacimiento DATE         NOT NULL,
    CONSTRAINT chk_cedula CHECK (Cedula REGEXP '^[0-9]{10}$')
);

-- Entidad CURSO (curso o paralelo que dicta un docente)
CREATE TABLE CURSO (
    ID_Curso     VARCHAR(20)  PRIMARY KEY,
    Nombre_Curso VARCHAR(120) NOT NULL,
    Paralelo     VARCHAR(5)   NOT NULL,
    ID_Docente   VARCHAR(20)  NOT NULL,
    FOREIGN KEY (ID_Docente) REFERENCES DOCENTE(ID_Docente)
);

-- Entidad MATRICULA (resuelve la relación N:M entre ESTUDIANTE y CURSO)
CREATE TABLE MATRICULA (
    ID_Matricula     VARCHAR(20) PRIMARY KEY,
    ID_Estudiante    VARCHAR(20) NOT NULL,
    ID_Curso         VARCHAR(20) NOT NULL,
    Fecha_Matricula  DATE        NOT NULL,
    UNIQUE KEY uq_matricula (ID_Estudiante, ID_Curso),
    FOREIGN KEY (ID_Estudiante) REFERENCES ESTUDIANTE(ID_Estudiante),
    FOREIGN KEY (ID_Curso)      REFERENCES CURSO(ID_Curso)
);

-- Entidad CALIFICACION (una nota por parcial dentro de una matrícula)
CREATE TABLE CALIFICACION (
    ID_Calificacion VARCHAR(20) PRIMARY KEY,
    ID_Matricula    VARCHAR(20) NOT NULL,
    Parcial         VARCHAR(20) NOT NULL,
    Nota            DECIMAL(4,2) NOT NULL,
    Fecha_Registro  DATE        NOT NULL,
    UNIQUE KEY uq_parcial (ID_Matricula, Parcial),
    CONSTRAINT chk_parcial CHECK (Parcial IN ('Parcial 1', 'Parcial 2', 'Final')),
    CONSTRAINT chk_nota    CHECK (Nota BETWEEN 0 AND 10),
    FOREIGN KEY (ID_Matricula) REFERENCES MATRICULA(ID_Matricula)
);

-- Datos de ejemplo (opcional)
INSERT INTO DOCENTE VALUES
    ('DOC001', 'Docente Ejemplo Uno', 'docente1@ejemplo.edu.ec');

INSERT INTO ESTUDIANTE VALUES
    ('EST001', '1100000001', 'Estudiante Ejemplo Uno', '2008-03-15'),
    ('EST002', '1100000002', 'Estudiante Ejemplo Dos', '2007-11-02');

INSERT INTO CURSO VALUES
    ('CUR001', 'Programación Web', 'A', 'DOC001');

INSERT INTO MATRICULA VALUES
    ('MAT001', 'EST001', 'CUR001', '2026-10-01'),
    ('MAT002', 'EST002', 'CUR001', '2026-10-01');

INSERT INTO CALIFICACION VALUES
    ('CAL001', 'MAT001', 'Parcial 1', 8.50, '2026-11-10'),
    ('CAL002', 'MAT001', 'Parcial 2', 9.00, '2026-11-25'),
    ('CAL003', 'MAT002', 'Parcial 1', 7.25, '2026-11-10');
