-- =============================================================================
-- SPA ZAMA — propuesta preliminar de base de datos
-- Motor previsto: MySQL 8 o superior. Codificación utf8mb4.
--
-- Este script NO está integrado con la aplicación.
-- El Front-End no lo ejecuta, no abre una conexión y no depende de que la
-- base exista. Sirve como referencia para el equipo que implemente el Backend.
--
-- Relación con el Front-End actual:
--   Los nombres de columna en español (nombre, telefono, precio, etc.) coinciden
--   con los objetos de js/store.js y con los formularios de js/forms.js.
--   Las citas usan cliente_id, servicio_id y empleado_id en SQL, mientras el
--   JavaScript de demostración usa clienteId, servicioId y empleadoId.
--   Esa diferencia de convención queda pendiente de resolver en la API.
--
-- Tablas: clientes, servicios, empleados y citas.
-- citas referencia a las otras tres. No hay tabla de usuarios ni de auditoría.
-- =============================================================================

CREATE DATABASE IF NOT EXISTS spa_zama CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE spa_zama;

-- clientes
--   id            PK, autonumérica. En demostración el id lo asigna api.js.
--   nombre        Obligatorio.
--   telefono      Obligatorio en esta propuesta.
--   email         Opcional.
--   cumpleanos    Fecha de nacimiento, opcional. En el Front-End se llama igual.
--   notas         Texto libre.
--   created_at    Marca de alta. El Front-End todavía no envía ni muestra este campo.
CREATE TABLE clientes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  telefono VARCHAR(25) NOT NULL,
  email VARCHAR(150),
  cumpleanos DATE,
  notas TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- servicios
--   id, nombre, categoria   Identidad y agrupación del tratamiento.
--   duracion                Minutos. En el Front-End es un número.
--   precio                  DECIMAL. El formulario lo envía como número.
--   descripcion             Texto libre.
--   activo                  Disponible en catálogo. Por defecto TRUE.
--   created_at              Igual que en clientes: previsto, aún no usado por la interfaz.
CREATE TABLE servicios (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  categoria VARCHAR(80) NOT NULL,
  duracion INT NOT NULL,
  precio DECIMAL(10,2) NOT NULL,
  descripcion TEXT,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- empleados
--   id, nombre, puesto      Identidad y rol.
--   especialidad            Opcional. El formulario no la marca como obligatoria.
--   telefono, email         Opcionales en esta propuesta.
--   horario                 Texto libre (por ejemplo "09:00 - 17:00"), no un intervalo tipado.
--   activo                  Permite ocultar a alguien del conteo de "empleados activos".
--   created_at              Previsto para el Backend; la interfaz no lo utiliza.
CREATE TABLE empleados (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(120) NOT NULL,
  puesto VARCHAR(80) NOT NULL,
  especialidad VARCHAR(100),
  telefono VARCHAR(25),
  email VARCHAR(150),
  horario VARCHAR(80),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- citas
--   id                         PK.
--   cliente_id                 FK -> clientes(id).   Equivale a clienteId en JavaScript.
--   servicio_id                FK -> servicios(id).  Equivale a servicioId.
--   empleado_id                FK -> empleados(id).  Equivale a empleadoId.
--   fecha, hora                Día y hora de la cita. No hay restricción de empalme.
--   estado                     Pendiente, Confirmada, Completada o Cancelada.
--   notas                      Texto libre.
--   created_at                 Previsto para el Backend.
--   idx_citas_fecha_hora       Apoyo para listar la agenda.
--   idx_citas_empleado_fecha   Apoyo para consultar el día de un empleado.
-- Las claves foráneas no definen ON DELETE. Ese comportamiento queda por decidir.
CREATE TABLE citas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  cliente_id INT NOT NULL,
  servicio_id INT NOT NULL,
  empleado_id INT NOT NULL,
  fecha DATE NOT NULL,
  hora TIME NOT NULL,
  estado ENUM('Pendiente','Confirmada','Completada','Cancelada') NOT NULL DEFAULT 'Pendiente',
  notas TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_cita_cliente FOREIGN KEY (cliente_id) REFERENCES clientes(id),
  CONSTRAINT fk_cita_servicio FOREIGN KEY (servicio_id) REFERENCES servicios(id),
  CONSTRAINT fk_cita_empleado FOREIGN KEY (empleado_id) REFERENCES empleados(id),
  INDEX idx_citas_fecha_hora (fecha, hora),
  INDEX idx_citas_empleado_fecha (empleado_id, fecha)
);
