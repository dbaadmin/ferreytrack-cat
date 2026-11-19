import { Injectable } from '@angular/core';
import { Actividad, EstadoActividad } from '../models/actividad';
import { Apk } from '../models/apk';
import { Estudiante } from '../models/estudiante';
import { ResumenGeneral } from '../models/resumen';
import { KpiResumen, Sesion } from '../models/sesion';

type AjustePaso = {
  indice: number;
  estado?: EstadoActividad;
  detalle?: string;
  tiempo?: number;
};

@Injectable({ providedIn: 'root' })
export class TelemetryMockService {
  private readonly apks: Apk[] = [
    {
      id: 'hidraulico',
      nombre: 'Diagnóstico de Sistema Hidráulico',
      categoria: 'Diagnóstico',
      version: '2.4.1',
      totalSesiones: 128,
      tasaAprobacion: 92,
      descripcion: 'Identificación de fugas, control de presión residual y validación de circuitos hidráulicos en camiones de carga.',
      actividadesTotales: 10,
      duracionEsperadaMin: 25,
    },
    {
      id: 'loto',
      nombre: 'Bloqueo y Etiquetado LOTO',
      categoria: 'Mantenimiento',
      version: '1.8.0',
      totalSesiones: 96,
      tasaAprobacion: 88,
      descripcion: 'Aplicación segura de procedimientos de bloqueo, etiquetado y verificación de cero energía en maquinaria minera.',
      actividadesTotales: 8,
      duracionEsperadaMin: 18,
    },
    {
      id: 'electrico',
      nombre: 'Troubleshooting Eléctrico',
      categoria: 'Troubleshooting',
      version: '3.1.2',
      totalSesiones: 154,
      tasaAprobacion: 76,
      descripcion: 'Diagnóstico de fallas en motores, sensores y cableado mediante lectura de esquemas y pruebas de continuidad.',
      actividadesTotales: 12,
      duracionEsperadaMin: 30,
    },
    {
      id: 'preventivo',
      nombre: 'Mantenimiento Preventivo de Componentes',
      categoria: 'Mantenimiento',
      version: '2.0.5',
      totalSesiones: 73,
      tasaAprobacion: 95,
      descripcion: 'Revisión programada de componentes críticos, lubricación y registro de desgaste en equipos de excavación.',
      actividadesTotales: 9,
      duracionEsperadaMin: 22,
    },
  ];

  private readonly estudiantes: Estudiante[] = [
    { id: 'e1', nombre: 'Ana Torres', codigo: 'AT-1042', ultimaConexion: '2026-11-19T08:42:00', apksPracticadas: 4, tiempoTotalMin: 312, promedioAvance: 94, estado: 'Óptimo' },
    { id: 'e2', nombre: 'Luis Mendoza', codigo: 'LM-0987', ultimaConexion: '2026-11-19T07:15:00', apksPracticadas: 3, tiempoTotalMin: 268, promedioAvance: 96, estado: 'Óptimo' },
    { id: 'e3', nombre: 'Carla Rojas', codigo: 'CR-2210', ultimaConexion: '2026-11-17T13:05:00', apksPracticadas: 3, tiempoTotalMin: 241, promedioAvance: 72, estado: 'Regular' },
    { id: 'e4', nombre: 'Jorge Silva', codigo: 'JS-3156', ultimaConexion: '2026-11-18T14:10:00', apksPracticadas: 2, tiempoTotalMin: 118, promedioAvance: 38, estado: 'Requiere refuerzo' },
    { id: 'e5', nombre: 'María Pérez', codigo: 'MP-1783', ultimaConexion: '2026-11-18T11:20:00', apksPracticadas: 3, tiempoTotalMin: 205, promedioAvance: 78, estado: 'Regular' },
    { id: 'e6', nombre: 'Diego Núñez', codigo: 'DN-4021', ultimaConexion: '2026-11-19T09:10:00', apksPracticadas: 4, tiempoTotalMin: 296, promedioAvance: 97, estado: 'Óptimo' },
  ];

  private readonly pasosHidraulico = [
    'Verificar presión residual',
    'Aislar línea principal',
    'Desconectar mangueras',
    'Inspeccionar válvula',
    'Reemplazar sello',
    'Rearmar circuito',
    'Prueba de estanqueidad',
    'Registrar lectura final',
    'Validación con supervisor',
    'Cierre de orden',
  ];

  private readonly pasosLoto = [
    'Identificar fuente de energía',
    'Notificar al personal',
    'Cerrar válvula principal',
    'Colgar candado personal',
    'Etiquetar equipo',
    'Verificar cero energía',
    'Ejecutar intervención',
    'Retirar bloqueos y reportar',
  ];

  private readonly pasosElectrico = [
    'Leer esquema eléctrico',
    'Verificar tensión de entrada',
    'Probar continuidad',
    'Aislar circuito',
    'Revisar relés',
    'Medir corriente de motor',
    'Inspeccionar cableado',
    'Sustituir fusible',
    'Verificar puesta a tierra',
    'Rearmar tablero',
    'Prueba funcional',
    'Documentar diagnóstico',
  ];

  private readonly pasosPreventivo = [
    'Revisar ficha del equipo',
    'Inspeccionar filtros',
    'Controlar niveles de aceite',
    'Lubricar puntos críticos',
    'Revisar correas',
    'Medir desgaste',
    'Registrar hallazgos',
    'Validar checklist',
    'Cerrar reporte',
  ];

  private readonly sesiones: Sesion[] = [
    {
      id: 'S-2401', apkId: 'hidraulico', estudianteId: 'e1', visor: 'MQ3-04',
      inicio: '2026-11-19T08:42:00', fin: '2026-11-19T09:07:15', duracionSeg: 1515,
      actividadesRealizadas: 10, actividadesTotales: 10, avance: 100, erroresLeves: 0, fallosCriticos: 0,
      estado: 'Óptimo', actividades: this.pasos(this.pasosHidraulico),
      diagnostico: 'Procedimiento completo y dentro del tiempo esperado. No se detectaron desviaciones de seguridad.',
    },
    {
      id: 'S-2402', apkId: 'electrico', estudianteId: 'e6', visor: 'MQ3-09',
      inicio: '2026-11-19T09:10:00', fin: '2026-11-19T09:41:30', duracionSeg: 1890,
      actividadesRealizadas: 12, actividadesTotales: 12, avance: 100, erroresLeves: 1, fallosCriticos: 0,
      estado: 'Óptimo', actividades: this.pasos(this.pasosElectrico, [{ indice: 6, detalle: 'Inspección inicial repetida antes de continuar.' }]),
      diagnostico: 'Diagnóstico correcto. Un error leve corregido de forma autónoma sin impacto en el resultado.',
    },
    {
      id: 'S-2403', apkId: 'loto', estudianteId: 'e2', visor: 'MQ3-01',
      inicio: '2026-11-19T07:15:00', fin: '2026-11-19T07:32:20', duracionSeg: 1030,
      actividadesRealizadas: 8, actividadesTotales: 8, avance: 100, erroresLeves: 0, fallosCriticos: 0,
      estado: 'Óptimo', actividades: this.pasos(this.pasosLoto),
      diagnostico: 'Secuencia LOTO aplicada correctamente con verificación de cero energía.',
    },
    {
      id: 'S-2404', apkId: 'hidraulico', estudianteId: 'e4', visor: 'MQ3-02',
      inicio: '2026-11-18T14:10:00', fin: '2026-11-18T14:19:30', duracionSeg: 570,
      actividadesRealizadas: 4, actividadesTotales: 10, avance: 40, erroresLeves: 3, fallosCriticos: 1,
      estado: 'Requiere refuerzo',
      actividades: this.pasos(this.pasosHidraulico, [
        { indice: 0, estado: 'Con error', detalle: 'No verificó presión residual antes de desconectar.' },
        { indice: 1, estado: 'Con error', detalle: 'Aisló la línea secundaria en lugar de la principal.' },
        { indice: 3, estado: 'Con error', detalle: 'No identificó la válvula defectuosa.' },
        { indice: 5, estado: 'Omitida' }, { indice: 6, estado: 'Omitida' },
        { indice: 7, estado: 'Omitida' }, { indice: 8, estado: 'Omitida' }, { indice: 9, estado: 'Omitida' },
      ]),
      diagnostico: 'Abandono temprano con fallo crítico en seguridad. Requiere repetir el módulo con acompañamiento.',
    },
    {
      id: 'S-2405', apkId: 'electrico', estudianteId: 'e1', visor: 'MQ3-04',
      inicio: '2026-11-18T09:30:00', fin: '2026-11-18T10:02:00', duracionSeg: 1920,
      actividadesRealizadas: 11, actividadesTotales: 12, avance: 92, erroresLeves: 2, fallosCriticos: 0,
      estado: 'Óptimo', actividades: this.pasos(this.pasosElectrico, [{ indice: 7, estado: 'Omitida' }, { indice: 10, detalle: 'Prueba funcional reintentada.' }]),
      diagnostico: 'Alto nivel de avance. Se recomienda reforzar la documentación final del diagnóstico.',
    },
    {
      id: 'S-2406', apkId: 'loto', estudianteId: 'e5', visor: 'MQ3-05',
      inicio: '2026-11-18T11:20:00', fin: '2026-11-18T11:39:10', duracionSeg: 1130,
      actividadesRealizadas: 6, actividadesTotales: 8, avance: 72, erroresLeves: 2, fallosCriticos: 0,
      estado: 'En progreso', actividades: this.pasos(this.pasosLoto, [{ indice: 4, estado: 'Con error', detalle: 'Etiqueta colocada en punto incorrecto.' }, { indice: 6, estado: 'Omitida' }, { indice: 7, estado: 'Omitida' }]),
      diagnostico: 'Avance parcial. Practicar etiquetado y cierre del reporte.',
    },
    {
      id: 'S-2407', apkId: 'preventivo', estudianteId: 'e2', visor: 'MQ3-01',
      inicio: '2026-11-18T16:05:00', fin: '2026-11-18T16:26:40', duracionSeg: 1300,
      actividadesRealizadas: 9, actividadesTotales: 9, avance: 100, erroresLeves: 0, fallosCriticos: 0,
      estado: 'Óptimo', actividades: this.pasos(this.pasosPreventivo),
      diagnostico: 'Checklist completo y registro de desgaste correctamente documentado.',
    },
    {
      id: 'S-2408', apkId: 'hidraulico', estudianteId: 'e3', visor: 'MQ3-07',
      inicio: '2026-11-17T10:05:00', fin: '2026-11-17T10:29:40', duracionSeg: 1480,
      actividadesRealizadas: 8, actividadesTotales: 10, avance: 80, erroresLeves: 2, fallosCriticos: 0,
      estado: 'En progreso', actividades: this.pasos(this.pasosHidraulico, [{ indice: 4, estado: 'Con error', detalle: 'Sello seleccionado de medida incorrecta.' }, { indice: 8, estado: 'Omitida' }, { indice: 9, estado: 'Omitida' }]),
      diagnostico: 'Procedimiento aceptable con dos desviaciones menores. Requiere práctica adicional en cierre.',
    },
    {
      id: 'S-2409', apkId: 'electrico', estudianteId: 'e3', visor: 'MQ3-07',
      inicio: '2026-11-17T13:05:00', fin: '2026-11-17T13:38:45', duracionSeg: 2025,
      actividadesRealizadas: 8, actividadesTotales: 12, avance: 65, erroresLeves: 4, fallosCriticos: 1,
      estado: 'Requiere refuerzo', actividades: this.pasos(this.pasosElectrico, [
        { indice: 2, estado: 'Con error', detalle: 'Continuidad interpretada incorrectamente.' },
        { indice: 5, estado: 'Con error', detalle: 'Lectura de corriente fuera de rango no detectada.' },
        { indice: 8, estado: 'Con error', detalle: 'No verificó puesta a tierra.' },
        { indice: 9, estado: 'Con error', detalle: 'Rearme realizado con circuito energizado.' },
        { indice: 10, estado: 'Omitida' }, { indice: 11, estado: 'Omitida' },
      ]),
      diagnostico: 'Tiempo excesivo y fallo crítico de seguridad. Se recomienda reforzar esquemas eléctricos.',
    },
    {
      id: 'S-2410', apkId: 'electrico', estudianteId: 'e5', visor: 'MQ3-05',
      inicio: '2026-11-15T08:50:00', fin: '2026-11-15T09:19:10', duracionSeg: 1750,
      actividadesRealizadas: 10, actividadesTotales: 12, avance: 84, erroresLeves: 2, fallosCriticos: 0,
      estado: 'En progreso', actividades: this.pasos(this.pasosElectrico, [{ indice: 3, estado: 'Con error', detalle: 'Aislamiento incompleto del circuito.' }, { indice: 11, estado: 'Omitida' }]),
      diagnostico: 'Desempeño aceptable. Completar documentación final y revisar aislamiento.',
    },
    {
      id: 'S-2411', apkId: 'loto', estudianteId: 'e4', visor: 'MQ3-02',
      inicio: '2026-11-16T15:45:00', fin: '2026-11-16T15:52:05', duracionSeg: 425,
      actividadesRealizadas: 3, actividadesTotales: 8, avance: 30, erroresLeves: 3, fallosCriticos: 1,
      estado: 'Requiere refuerzo', actividades: this.pasos(this.pasosLoto, [
        { indice: 2, estado: 'Con error', detalle: 'No cerró válvula principal.' },
        { indice: 3, estado: 'Con error', detalle: 'Candado sin registro.' },
        { indice: 4, estado: 'Omitida' }, { indice: 5, estado: 'Omitida' },
        { indice: 6, estado: 'Omitida' }, { indice: 7, estado: 'Omitida' },
      ]),
      diagnostico: 'Abandono temprano. Requiere repetir la secuencia completa desde cero.',
    },
    {
      id: 'S-2412', apkId: 'preventivo', estudianteId: 'e6', visor: 'MQ3-09',
      inicio: '2026-11-16T12:12:00', fin: '2026-11-16T12:31:25', duracionSeg: 1165,
      actividadesRealizadas: 8, actividadesTotales: 9, avance: 88, erroresLeves: 1, fallosCriticos: 0,
      estado: 'En progreso', actividades: this.pasos(this.pasosPreventivo, [{ indice: 6, estado: 'Con error', detalle: 'Hallazgo registrado sin fotografía.' }, { indice: 8, estado: 'Omitida' }]),
      diagnostico: 'Cierre pendiente. Completar reporte para alcanzar desempeño óptimo.',
    },
  ];

  private pasos(nombres: string[], ajustes: AjustePaso[] = []): Actividad[] {
    return nombres.map((nombre, indice) => {
      const ajuste = ajustes.find((item) => item.indice === indice);
      return {
        nombre,
        estado: ajuste?.estado ?? 'Completada',
        tiempoMin: ajuste?.tiempo ?? 2 + (indice % 3),
        detalleFallo: ajuste?.detalle,
      };
    });
  }

  getApks(): Apk[] {
    return this.apks;
  }

  getApk(id: string): Apk | undefined {
    return this.apks.find((apk) => apk.id === id);
  }

  getEstudiantes(): Estudiante[] {
    return this.estudiantes;
  }

  getSesiones(apkId?: string): Sesion[] {
    return this.sesiones
      .filter((sesion) => !apkId || sesion.apkId === apkId)
      .sort((a, b) => b.inicio.localeCompare(a.inicio));
  }

  getSesionesPorEstudiante(estudianteId: string): Sesion[] {
    return this.getSesiones().filter((sesion) => sesion.estudianteId === estudianteId);
  }

  getEstudiante(id: string): Estudiante | undefined {
    return this.estudiantes.find((estudiante) => estudiante.id === id);
  }

  getKpis(apkId: string): KpiResumen {
    const apk = this.getApk(apkId);
    const sesiones = this.getSesiones(apkId);
    const total = sesiones.length;

    if (total === 0) {
      return { totalSesiones: apk?.totalSesiones ?? 0, promedioDuracionSeg: 0, promedioAvance: 0, indiceAprobacion: 0 };
    }

    return {
      totalSesiones: apk?.totalSesiones ?? total,
      promedioDuracionSeg: Math.round(sesiones.reduce((suma, sesion) => suma + sesion.duracionSeg, 0) / total),
      promedioAvance: Math.round(sesiones.reduce((suma, sesion) => suma + sesion.avance, 0) / total),
      indiceAprobacion: Math.round((sesiones.filter((sesion) => sesion.estado === 'Óptimo').length / total) * 100),
    };
  }

  getResumen(): ResumenGeneral {
    return {
      apks: this.apks.length,
      sesionesRegistradas: this.apks.reduce((suma, apk) => suma + apk.totalSesiones, 0),
      estudiantes: this.estudiantes.length,
      aprobacionGlobal: Math.round(this.apks.reduce((suma, apk) => suma + apk.tasaAprobacion, 0) / this.apks.length),
      conexionesRecientes: this.getSesiones().slice(0, 4),
    };
  }
}
