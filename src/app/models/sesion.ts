import { Actividad } from './actividad';

export type EstadoSesion = 'Óptimo' | 'En progreso' | 'Requiere refuerzo';

export interface Sesion {
  id: string;
  apkId: string;
  estudianteId: string;
  visor: string;
  inicio: string;
  fin: string;
  duracionSeg: number;
  actividadesRealizadas: number;
  actividadesTotales: number;
  avance: number;
  erroresLeves: number;
  fallosCriticos: number;
  estado: EstadoSesion;
  actividades: Actividad[];
  diagnostico: string;
  tiempoExcesivo?: boolean;
  abandono?: boolean;
}

export interface KpiResumen {
  totalSesiones: number;
  promedioDuracionSeg: number;
  promedioAvance: number;
  indiceAprobacion: number;
}
