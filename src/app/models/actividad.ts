export type EstadoActividad = 'Completada' | 'Con error' | 'Omitida';

export interface Actividad {
  nombre: string;
  estado: EstadoActividad;
  tiempoMin: number;
  detalleFallo?: string;
}
