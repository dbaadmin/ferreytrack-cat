export type EstadoEstudiante = 'Óptimo' | 'Regular' | 'Requiere refuerzo';

export interface Estudiante {
  id: string;
  nombre: string;
  codigo: string;
  ultimaConexion: string;
  apksPracticadas: number;
  tiempoTotalMin: number;
  promedioAvance: number;
  estado: EstadoEstudiante;
}
