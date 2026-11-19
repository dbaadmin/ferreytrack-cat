import { Sesion } from './sesion';

export interface ResumenGeneral {
  apks: number;
  sesionesRegistradas: number;
  estudiantes: number;
  aprobacionGlobal: number;
  conexionesRecientes: Sesion[];
}
