-- FerreyTrack CAT · MySQL 8.4 · Datos de prueba
-- No incluye credenciales de AWS, de RDS ni secretos JWT.
CREATE DATABASE IF NOT EXISTS ferreytrack CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ferreytrack;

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

INSERT IGNORE INTO ft_usuarios (id,usuario,correo,nombre,password_hash,rol) VALUES ('profesor-roner','profesor','profesor@ferreytrack.demo','Roner','$2b$12$hYllNSUSqAzuATKEwrsHXuKHXBroHI8/9Pku8rCpJpyQsOTlZ2dTa','INSTRUCTOR');
INSERT IGNORE INTO ft_usuarios (id,usuario,correo,nombre,password_hash,rol) VALUES ('lector-demo','consulta','consulta@ferreytrack.demo','Consulta de demostración','$2b$12$yPvNxYps/CfnUUucXSDH9O7HGk4Uk/r2Ak2QDrnmX4VI4XMnXtyi2','LECTOR');
INSERT IGNORE INTO ft_apks (id,nombre,categoria,version,descripcion,duracion_esperada_min) VALUES ('hidraulico','Diagnóstico de Sistema Hidráulico','Diagnóstico','2.4.1','Identificación de fugas, control de presión residual y validación de circuitos hidráulicos en camiones de carga.',25);
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('hidraulico-p1','hidraulico',1,'Verificar presión residual');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('hidraulico-p2','hidraulico',2,'Aislar línea principal');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('hidraulico-p3','hidraulico',3,'Desconectar mangueras');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('hidraulico-p4','hidraulico',4,'Inspeccionar válvula');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('hidraulico-p5','hidraulico',5,'Reemplazar sello');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('hidraulico-p6','hidraulico',6,'Rearmar circuito');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('hidraulico-p7','hidraulico',7,'Prueba de estanqueidad');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('hidraulico-p8','hidraulico',8,'Registrar lectura final');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('hidraulico-p9','hidraulico',9,'Validación con supervisor');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('hidraulico-p10','hidraulico',10,'Cierre de orden');
INSERT IGNORE INTO ft_apks (id,nombre,categoria,version,descripcion,duracion_esperada_min) VALUES ('loto','Bloqueo y Etiquetado LOTO','Mantenimiento','1.8.0','Aplicación segura de procedimientos de bloqueo, etiquetado y verificación de cero energía en maquinaria minera.',18);
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('loto-p1','loto',1,'Identificar fuente de energía');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('loto-p2','loto',2,'Notificar al personal');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('loto-p3','loto',3,'Cerrar válvula principal');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('loto-p4','loto',4,'Colgar candado personal');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('loto-p5','loto',5,'Etiquetar equipo');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('loto-p6','loto',6,'Verificar cero energía');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('loto-p7','loto',7,'Ejecutar intervención');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('loto-p8','loto',8,'Retirar bloqueos y reportar');
INSERT IGNORE INTO ft_apks (id,nombre,categoria,version,descripcion,duracion_esperada_min) VALUES ('electrico','Troubleshooting Eléctrico','Troubleshooting','3.1.2','Diagnóstico de fallas en motores, relés y cableado mediante lectura de esquemas y pruebas de continuidad.',30);
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p1','electrico',1,'Leer esquema eléctrico');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p2','electrico',2,'Verificar tensión de entrada');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p3','electrico',3,'Probar continuidad');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p4','electrico',4,'Aislar circuito');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p5','electrico',5,'Revisar relés');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p6','electrico',6,'Medir corriente de motor');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p7','electrico',7,'Inspeccionar cableado');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p8','electrico',8,'Sustituir fusible');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p9','electrico',9,'Verificar puesta a tierra');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p10','electrico',10,'Rearmar tablero');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p11','electrico',11,'Prueba funcional');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('electrico-p12','electrico',12,'Documentar diagnóstico');
INSERT IGNORE INTO ft_apks (id,nombre,categoria,version,descripcion,duracion_esperada_min) VALUES ('preventivo','Mantenimiento Preventivo de Componentes','Mantenimiento','2.0.5','Revisión programada de componentes críticos, lubricación y registro de desgaste en equipos de excavación.',22);
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('preventivo-p1','preventivo',1,'Revisar ficha del equipo');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('preventivo-p2','preventivo',2,'Inspeccionar filtros');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('preventivo-p3','preventivo',3,'Controlar niveles de aceite');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('preventivo-p4','preventivo',4,'Lubricar puntos críticos');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('preventivo-p5','preventivo',5,'Revisar correas');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('preventivo-p6','preventivo',6,'Medir desgaste');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('preventivo-p7','preventivo',7,'Registrar hallazgos');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('preventivo-p8','preventivo',8,'Validar checklist');
INSERT IGNORE INTO ft_actividades_apk (id,apk_id,orden,nombre) VALUES ('preventivo-p9','preventivo',9,'Cerrar reporte');
INSERT IGNORE INTO ft_estudiantes (id,codigo,nombre) VALUES ('e1','AT-1042','Ana Torres');
INSERT IGNORE INTO ft_estudiantes (id,codigo,nombre) VALUES ('e2','LM-0987','Luis Mendoza');
INSERT IGNORE INTO ft_estudiantes (id,codigo,nombre) VALUES ('e3','CR-2210','Carla Rojas');
INSERT IGNORE INTO ft_estudiantes (id,codigo,nombre) VALUES ('e4','JS-3156','Jorge Silva');
INSERT IGNORE INTO ft_estudiantes (id,codigo,nombre) VALUES ('e5','MP-1783','María Pérez');
INSERT IGNORE INTO ft_estudiantes (id,codigo,nombre) VALUES ('e6','DN-4021','Diego Núñez');
INSERT IGNORE INTO ft_visores (id) VALUES ('MQ3-09');
INSERT IGNORE INTO ft_visores (id) VALUES ('MQ3-04');
INSERT IGNORE INTO ft_visores (id) VALUES ('MQ3-01');
INSERT IGNORE INTO ft_visores (id) VALUES ('MQ3-02');
INSERT IGNORE INTO ft_visores (id) VALUES ('MQ3-05');
INSERT IGNORE INTO ft_visores (id) VALUES ('MQ3-07');
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2402','electrico','e6','MQ3-09','profesor-roner','2026-11-19 14:10:00','2026-11-19 14:41:30',1890,12,12,100,1,0,'Óptimo','100% de actividades realizadas; 1 errores leves y 0 fallos críticos. Procedimiento satisfactorio dentro del rango esperado.',false,false);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p1','Completada',NULL,158,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p2','Completada',NULL,158,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p3','Completada',NULL,158,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p4','Completada',NULL,158,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p5','Completada',NULL,158,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p6','Completada',NULL,158,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p7','Con error','leve',157,'Inspección inicial repetida antes de continuar.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p8','Completada',NULL,157,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p9','Completada',NULL,157,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p10','Completada',NULL,157,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p11','Completada',NULL,157,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2402','electrico-p12','Completada',NULL,157,NULL);
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2401','hidraulico','e1','MQ3-04','profesor-roner','2026-11-19 13:42:00','2026-11-19 14:07:15',1515,10,10,100,0,0,'Óptimo','100% de actividades realizadas; 0 errores leves y 0 fallos críticos. Procedimiento satisfactorio dentro del rango esperado.',false,false);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2401','hidraulico-p1','Completada',NULL,152,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2401','hidraulico-p2','Completada',NULL,152,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2401','hidraulico-p3','Completada',NULL,152,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2401','hidraulico-p4','Completada',NULL,152,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2401','hidraulico-p5','Completada',NULL,152,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2401','hidraulico-p6','Completada',NULL,151,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2401','hidraulico-p7','Completada',NULL,151,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2401','hidraulico-p8','Completada',NULL,151,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2401','hidraulico-p9','Completada',NULL,151,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2401','hidraulico-p10','Completada',NULL,151,NULL);
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2403','loto','e2','MQ3-01','profesor-roner','2026-11-19 12:15:00','2026-11-19 12:32:20',1040,8,8,100,0,0,'Óptimo','100% de actividades realizadas; 0 errores leves y 0 fallos críticos. Procedimiento satisfactorio dentro del rango esperado.',false,false);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2403','loto-p1','Completada',NULL,130,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2403','loto-p2','Completada',NULL,130,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2403','loto-p3','Completada',NULL,130,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2403','loto-p4','Completada',NULL,130,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2403','loto-p5','Completada',NULL,130,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2403','loto-p6','Completada',NULL,130,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2403','loto-p7','Completada',NULL,130,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2403','loto-p8','Completada',NULL,130,NULL);
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2407','preventivo','e2','MQ3-01','profesor-roner','2026-11-18 21:05:00','2026-11-18 21:26:40',1300,9,9,100,0,0,'Óptimo','100% de actividades realizadas; 0 errores leves y 0 fallos críticos. Procedimiento satisfactorio dentro del rango esperado.',false,false);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2407','preventivo-p1','Completada',NULL,145,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2407','preventivo-p2','Completada',NULL,145,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2407','preventivo-p3','Completada',NULL,145,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2407','preventivo-p4','Completada',NULL,145,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2407','preventivo-p5','Completada',NULL,144,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2407','preventivo-p6','Completada',NULL,144,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2407','preventivo-p7','Completada',NULL,144,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2407','preventivo-p8','Completada',NULL,144,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2407','preventivo-p9','Completada',NULL,144,NULL);
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2404','hidraulico','e4','MQ3-02','profesor-roner','2026-11-18 19:10:00','2026-11-18 19:19:30',570,5,10,50,2,1,'Requiere refuerzo','50% de actividades realizadas; 2 errores leves y 1 fallos críticos. Repetir la práctica con acompañamiento del instructor. La duración es inferior al 50% del tiempo esperado. Se detectó una sesión incompleta y de corta duración.',false,true);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2404','hidraulico-p1','Con error','critico',114,'No verificó presión residual antes de desconectar.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2404','hidraulico-p2','Con error','leve',114,'Aisló la línea secundaria en lugar de la principal.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2404','hidraulico-p3','Completada',NULL,114,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2404','hidraulico-p4','Con error','leve',114,'No identificó la válvula defectuosa.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2404','hidraulico-p5','Completada',NULL,114,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2404','hidraulico-p6','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2404','hidraulico-p7','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2404','hidraulico-p8','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2404','hidraulico-p9','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2404','hidraulico-p10','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2406','loto','e5','MQ3-05','profesor-roner','2026-11-18 16:20:00','2026-11-18 16:39:10',1150,6,8,75,1,0,'En progreso','75% de actividades realizadas; 1 errores leves y 0 fallos críticos. Revisar la duración y reforzar las actividades con error o pendientes.',false,false);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2406','loto-p1','Completada',NULL,192,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2406','loto-p2','Completada',NULL,192,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2406','loto-p3','Completada',NULL,192,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2406','loto-p4','Completada',NULL,192,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2406','loto-p5','Con error','leve',191,'Etiqueta colocada en punto incorrecto.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2406','loto-p6','Completada',NULL,191,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2406','loto-p7','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2406','loto-p8','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2405','electrico','e1','MQ3-04','profesor-roner','2026-11-18 14:30:00','2026-11-18 15:02:00',1920,11,12,92,1,0,'Óptimo','92% de actividades realizadas; 1 errores leves y 0 fallos críticos. Procedimiento satisfactorio dentro del rango esperado.',false,false);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p1','Completada',NULL,175,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p2','Completada',NULL,175,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p3','Completada',NULL,175,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p4','Completada',NULL,175,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p5','Completada',NULL,175,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p6','Completada',NULL,175,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p7','Completada',NULL,174,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p8','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p9','Completada',NULL,174,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p10','Completada',NULL,174,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p11','Con error','leve',174,'Prueba funcional reintentada.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2405','electrico-p12','Completada',NULL,174,NULL);
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2409','electrico','e3','MQ3-07','profesor-roner','2026-11-17 18:05:00','2026-11-17 18:38:45',2025,10,12,83,3,1,'Requiere refuerzo','83% de actividades realizadas; 3 errores leves y 1 fallos críticos. Repetir la práctica con acompañamiento del instructor.',false,false);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p1','Completada',NULL,203,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p2','Completada',NULL,203,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p3','Con error','critico',203,'Continuidad interpretada incorrectamente.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p4','Completada',NULL,203,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p5','Completada',NULL,203,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p6','Con error','leve',202,'Lectura de corriente fuera de rango no detectada.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p7','Completada',NULL,202,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p8','Completada',NULL,202,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p9','Con error','leve',202,'No verificó puesta a tierra.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p10','Con error','leve',202,'Rearme realizado con circuito energizado.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p11','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2409','electrico-p12','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2408','hidraulico','e3','MQ3-07','profesor-roner','2026-11-17 15:05:00','2026-11-17 15:29:40',1480,8,10,80,1,0,'En progreso','80% de actividades realizadas; 1 errores leves y 0 fallos críticos. Revisar la duración y reforzar las actividades con error o pendientes.',false,false);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2408','hidraulico-p1','Completada',NULL,185,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2408','hidraulico-p2','Completada',NULL,185,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2408','hidraulico-p3','Completada',NULL,185,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2408','hidraulico-p4','Completada',NULL,185,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2408','hidraulico-p5','Con error','leve',185,'Sello seleccionado de medida incorrecta.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2408','hidraulico-p6','Completada',NULL,185,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2408','hidraulico-p7','Completada',NULL,185,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2408','hidraulico-p8','Completada',NULL,185,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2408','hidraulico-p9','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2408','hidraulico-p10','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2411','loto','e4','MQ3-02','profesor-roner','2026-11-16 20:45:00','2026-11-16 20:52:05',425,4,8,50,1,1,'Requiere refuerzo','50% de actividades realizadas; 1 errores leves y 1 fallos críticos. Repetir la práctica con acompañamiento del instructor. La duración es inferior al 50% del tiempo esperado. Se detectó una sesión incompleta y de corta duración.',false,true);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2411','loto-p1','Completada',NULL,107,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2411','loto-p2','Completada',NULL,106,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2411','loto-p3','Con error','critico',106,'No cerró válvula principal.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2411','loto-p4','Con error','leve',106,'Candado sin registro.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2411','loto-p5','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2411','loto-p6','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2411','loto-p7','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2411','loto-p8','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2412','preventivo','e6','MQ3-09','profesor-roner','2026-11-16 17:12:00','2026-11-16 17:31:25',1165,8,9,89,1,0,'En progreso','89% de actividades realizadas; 1 errores leves y 0 fallos críticos. Revisar la duración y reforzar las actividades con error o pendientes.',false,false);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2412','preventivo-p1','Completada',NULL,146,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2412','preventivo-p2','Completada',NULL,146,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2412','preventivo-p3','Completada',NULL,146,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2412','preventivo-p4','Completada',NULL,146,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2412','preventivo-p5','Completada',NULL,146,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2412','preventivo-p6','Completada',NULL,145,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2412','preventivo-p7','Con error','leve',145,'Hallazgo registrado sin fotografía.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2412','preventivo-p8','Completada',NULL,145,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2412','preventivo-p9','Omitida',NULL,0,NULL);
INSERT IGNORE INTO ft_sesiones_vr (id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES ('S-2410','electrico','e5','MQ3-05','profesor-roner','2026-11-15 13:50:00','2026-11-15 14:19:10',1750,11,12,92,1,0,'Óptimo','92% de actividades realizadas; 1 errores leves y 0 fallos críticos. Procedimiento satisfactorio dentro del rango esperado.',false,false);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p1','Completada',NULL,160,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p2','Completada',NULL,159,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p3','Completada',NULL,159,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p4','Con error','leve',159,'Aislamiento incompleto del circuito.');
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p5','Completada',NULL,159,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p6','Completada',NULL,159,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p7','Completada',NULL,159,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p8','Completada',NULL,159,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p9','Completada',NULL,159,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p10','Completada',NULL,159,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p11','Completada',NULL,159,NULL);
INSERT IGNORE INTO ft_sesion_actividades (sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES ('S-2410','electrico-p12','Omitida',NULL,0,NULL);
