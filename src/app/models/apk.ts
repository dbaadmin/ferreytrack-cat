export type CategoriaApk = 'Mantenimiento' | 'Diagnóstico' | 'Troubleshooting';

export interface Apk {
  id: string;
  nombre: string;
  categoria: CategoriaApk;
  version: string;
  totalSesiones: number;
  tasaAprobacion: number;
  descripcion: string;
  actividadesTotales: number;
  duracionEsperadaMin: number;
  actividades?: { id: string; nombre: string; orden: number }[];
}
