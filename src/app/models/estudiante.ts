export type EstadoEstudiante = 'Óptimo' | 'Regular' | 'Requiere refuerzo' | 'Sin sesiones';

export interface Estudiante {
  id: string;
  nombre: string;
  codigo: string;
  ultimaConexion: string | null;
  apksPracticadas: number;
  tiempoTotalMin: number;
  promedioAvance: number;
  estado: EstadoEstudiante;
  totalSesiones?: number;
}
