-- ============================================================
-- Base de datos SPA
-- Tablas: Usuarios, Producto, Cliente, Cita
-- + tablas puente para Areas y Servicios (uno o varios)
-- Compatible con MySQL / MariaDB (XAMPP)
-- ============================================================

CREATE DATABASE IF NOT EXISTS spa
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE spa;

-- ------------------------------------------------------------
-- Usuarios (empleados / personal)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Usuarios (
  id_Usuarios INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre      VARCHAR(100) NOT NULL,
  correo      VARCHAR(150) NULL,
  pass        VARCHAR(255) NOT NULL,
  num         VARCHAR(20)  NULL,
  puesto      VARCHAR(80)  NOT NULL,
  -- Campos usados por el front ZAMA_APP (empleados / usuarios)
  especialidad VARCHAR(100) NULL,
  horario      VARCHAR(80)  NULL,
  activo       TINYINT(1)   NOT NULL DEFAULT 1,
  -- rol NULL = empleado sin acceso al sistema; con valor = cuenta con acceso
  rol          ENUM('Administrador','Gerente','Recepción') NULL,
  PRIMARY KEY (id_Usuarios),
  UNIQUE KEY uk_usuarios_correo (correo)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Producto (también usable como catálogo de servicios)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Categoria (
  id_Categoria INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre       VARCHAR(80)  NOT NULL,
  descripcion  VARCHAR(255) NULL,
  PRIMARY KEY (id_Categoria),
  UNIQUE KEY uk_categoria_nombre (nombre)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS Producto (
  id_Producto  INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre       VARCHAR(120) NOT NULL,
  precio       DECIMAL(10,2) NOT NULL DEFAULT 0.00,
  id_Categoria INT UNSIGNED NOT NULL,
  duracion     INT UNSIGNED NOT NULL DEFAULT 60,   -- minutos
  descripcion  TEXT         NULL,
  activo       TINYINT(1)   NOT NULL DEFAULT 1,
  PRIMARY KEY (id_Producto),
  KEY idx_producto_categoria (id_Categoria),
  CONSTRAINT fk_producto_categoria
    FOREIGN KEY (id_Categoria) REFERENCES Categoria (id_Categoria)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Cliente
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Cliente (
  id_cliente INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre     VARCHAR(100) NOT NULL,
  numero     VARCHAR(20)  NOT NULL,
  email      VARCHAR(150) NULL,
  cumpleanos DATE         NULL,
  notas      TEXT         NULL,
  PRIMARY KEY (id_cliente)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Catálogo de áreas (para el arreglo de Areas en Cita)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Area (
  id_Area INT UNSIGNED NOT NULL AUTO_INCREMENT,
  nombre  VARCHAR(80) NOT NULL,
  PRIMARY KEY (id_Area),
  UNIQUE KEY uk_area_nombre (nombre)
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Cita
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Cita (
  id_Cita        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  horarios       TIME         NOT NULL,
  fecha          DATE         NOT NULL,
  id_cliente     INT UNSIGNED NOT NULL,
  numero_cliente VARCHAR(20)  NULL,
  id_usuarios    INT UNSIGNED NOT NULL,
  tipo_pago      ENUM('efectivo','tarjeta','transferencia','otro') NOT NULL DEFAULT 'efectivo',
  estatus        ENUM('pendiente','confirmada','en_proceso','completada','cancelada') NOT NULL DEFAULT 'pendiente',
  notas          TEXT         NULL,
  PRIMARY KEY (id_Cita),
  KEY idx_cita_fecha (fecha),
  KEY idx_cita_estatus (estatus),
  CONSTRAINT fk_cita_cliente
    FOREIGN KEY (id_cliente) REFERENCES Cliente (id_cliente)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_cita_usuario
    FOREIGN KEY (id_usuarios) REFERENCES Usuarios (id_Usuarios)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Cita_Area: Areas como arreglo (una cita → varias áreas)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Cita_Area (
  id_Cita INT UNSIGNED NOT NULL,
  id_Area INT UNSIGNED NOT NULL,
  PRIMARY KEY (id_Cita, id_Area),
  CONSTRAINT fk_cita_area_cita
    FOREIGN KEY (id_Cita) REFERENCES Cita (id_Cita)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_cita_area_area
    FOREIGN KEY (id_Area) REFERENCES Area (id_Area)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Cita_Servicio: servicios uno o varios por cita
-- (relaciona Cita con Producto)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS Cita_Servicio (
  id_Cita     INT UNSIGNED NOT NULL,
  id_Producto INT UNSIGNED NOT NULL,
  cantidad    INT UNSIGNED NOT NULL DEFAULT 1,
  PRIMARY KEY (id_Cita, id_Producto),
  CONSTRAINT fk_cita_servicio_cita
    FOREIGN KEY (id_Cita) REFERENCES Cita (id_Cita)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_cita_servicio_producto
    FOREIGN KEY (id_Producto) REFERENCES Producto (id_Producto)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ------------------------------------------------------------
-- Datos de ejemplo (opcionales)
-- ------------------------------------------------------------
INSERT INTO Usuarios (nombre, correo, pass, num, puesto, rol) VALUES
-- Contraseña de ejemplo para ambos usuarios: spa123 (guardada con password_hash)
('Ana López', 'ana@spa.com', '$2y$10$JOyYpurK6YjEDyKP67EEn./4/VPbxfJdxRv7MPcVOE2ijIFN6Zx32', '5551112233', 'Esteticista', 'Administrador'),
('Carlos Ruiz', 'carlos@spa.com', '$2y$10$JOyYpurK6YjEDyKP67EEn./4/VPbxfJdxRv7MPcVOE2ijIFN6Zx32', '5554445566', 'Recepcionista', 'Recepción');

INSERT INTO Categoria (nombre, descripcion) VALUES
('Masajes', 'Terapias corporales de relajación'),
('Faciales', 'Tratamientos para el rostro'),
('Depilación', 'Servicios de depilación');

INSERT INTO Producto (nombre, precio, id_Categoria) VALUES
('Masaje relajante', 450.00, 1),
('Facial hidratante', 380.00, 2),
('Depilación láser', 600.00, 3);

INSERT INTO Area (nombre) VALUES
('Rostro'),
('Espalda'),
('Piernas'),
('Brazos'),
('Cuerpo completo');

INSERT INTO Cliente (nombre, numero) VALUES
('María Pérez', '5559876543'),
('Luis Gómez', '5551234567');

INSERT INTO Cita (horarios, fecha, id_cliente, numero_cliente, id_usuarios, tipo_pago, estatus) VALUES
('10:00:00', '2026-11-25', 1, '5559876543', 1, 'efectivo', 'confirmada'),
('12:30:00', '2026-11-26', 2, '5551234567', 1, 'tarjeta', 'pendiente');

INSERT INTO Cita_Area (id_Cita, id_Area) VALUES
(1, 1), (1, 2),
(2, 5);

INSERT INTO Cita_Servicio (id_Cita, id_Producto, cantidad) VALUES
(1, 1, 1), (1, 2, 1),
(2, 3, 1);
