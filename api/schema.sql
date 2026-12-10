CREATE TABLE IF NOT EXISTS ft_usuarios (
  id VARCHAR(64) PRIMARY KEY,
  usuario VARCHAR(80) NOT NULL UNIQUE,
  correo VARCHAR(190) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  rol ENUM('INSTRUCTOR','LECTOR') NOT NULL DEFAULT 'INSTRUCTOR',
  activo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ft_sesiones_auth (
  jti CHAR(36) PRIMARY KEY,
  usuario_id VARCHAR(64) NOT NULL,
  expira BIGINT NOT NULL,
  FOREIGN KEY (usuario_id) REFERENCES ft_usuarios(id) ON DELETE CASCADE,
  INDEX idx_auth_expira (expira)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ft_estudiantes (
  id VARCHAR(64) PRIMARY KEY,
  codigo VARCHAR(40) NOT NULL UNIQUE,
  nombre VARCHAR(120) NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ft_apks (
  id VARCHAR(60) PRIMARY KEY,
  nombre VARCHAR(150) NOT NULL,
  categoria ENUM('Mantenimiento','Diagnóstico','Troubleshooting') NOT NULL,
  version VARCHAR(30) NOT NULL,
  descripcion VARCHAR(2000) NOT NULL,
  duracion_esperada_min INT NOT NULL,
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  CHECK (duracion_esperada_min BETWEEN 1 AND 480)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ft_actividades_apk (
  id VARCHAR(90) PRIMARY KEY,
  apk_id VARCHAR(60) NOT NULL,
  orden INT NOT NULL,
  nombre VARCHAR(160) NOT NULL,
  FOREIGN KEY (apk_id) REFERENCES ft_apks(id) ON DELETE CASCADE,
  UNIQUE KEY uq_paso_apk (apk_id, orden)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ft_visores (
  id VARCHAR(40) PRIMARY KEY,
  modelo VARCHAR(80) NOT NULL DEFAULT 'Meta Quest 3',
  activo BOOLEAN NOT NULL DEFAULT TRUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ft_sesiones_vr (
  id VARCHAR(64) PRIMARY KEY,
  apk_id VARCHAR(60) NOT NULL,
  estudiante_id VARCHAR(64) NOT NULL,
  visor_id VARCHAR(40) NOT NULL,
  creado_por VARCHAR(64) NOT NULL,
  inicio DATETIME NOT NULL,
  fin DATETIME NOT NULL,
  duracion_seg INT NOT NULL,
  actividades_realizadas INT NOT NULL,
  actividades_totales INT NOT NULL,
  avance INT NOT NULL,
  errores_leves INT NOT NULL,
  fallos_criticos INT NOT NULL,
  estado ENUM('Óptimo','En progreso','Requiere refuerzo') NOT NULL,
  diagnostico VARCHAR(2000) NOT NULL,
  tiempo_excesivo BOOLEAN NOT NULL DEFAULT FALSE,
  abandono BOOLEAN NOT NULL DEFAULT FALSE,
  FOREIGN KEY (apk_id) REFERENCES ft_apks(id),
  FOREIGN KEY (estudiante_id) REFERENCES ft_estudiantes(id),
  FOREIGN KEY (visor_id) REFERENCES ft_visores(id),
  FOREIGN KEY (creado_por) REFERENCES ft_usuarios(id),
  INDEX idx_sesion_apk_fecha (apk_id,inicio),
  INDEX idx_sesion_estudiante_fecha (estudiante_id,inicio),
  CHECK (fin > inicio),
  CHECK (avance BETWEEN 0 AND 100)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ft_sesion_actividades (
  sesion_id VARCHAR(64) NOT NULL,
  actividad_id VARCHAR(90) NOT NULL,
  estado ENUM('Completada','Con error','Omitida') NOT NULL,
  tipo_fallo ENUM('leve','critico') NULL,
  tiempo_seg INT NOT NULL,
  detalle_fallo VARCHAR(1000) NULL,
  PRIMARY KEY (sesion_id,actividad_id),
  FOREIGN KEY (sesion_id) REFERENCES ft_sesiones_vr(id) ON DELETE CASCADE,
  FOREIGN KEY (actividad_id) REFERENCES ft_actividades_apk(id),
  CHECK (tiempo_seg >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
