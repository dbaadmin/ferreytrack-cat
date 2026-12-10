export type EstadoActividad = 'Completada' | 'Con error' | 'Omitida';

export interface Actividad {
  nombre: string;
  estado: EstadoActividad;
  tiempoMin: number;
  detalleFallo?: string | null;
  actividadId?: string;
  tipoFallo?: 'leve' | 'critico' | null;
  tiempoSeg?: number;
}
