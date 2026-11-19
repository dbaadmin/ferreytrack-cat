import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Estudiante } from '../../models/estudiante';
import { Sesion } from '../../models/sesion';
import { TelemetryMockService } from '../../services/telemetry-mock.service';

@Component({
  selector: 'app-estudiantes',
  imports: [DatePipe],
  templateUrl: './estudiantes.html',
  styleUrl: './estudiantes.css',
})
export class Estudiantes {
  private readonly telemetry = inject(TelemetryMockService);

  readonly estudiantes: Estudiante[] = this.telemetry.getEstudiantes();
  busqueda = '';
  seleccion: Estudiante | null = null;
  sesiones: Sesion[] = [];

  get estudiantesFiltrados(): Estudiante[] {
    const texto = this.busqueda.trim().toLowerCase();
    return this.estudiantes.filter((estudiante) =>
      !texto || `${estudiante.nombre} ${estudiante.codigo}`.toLowerCase().includes(texto),
    );
  }

  verHistorial(estudiante: Estudiante): void {
    this.seleccion = estudiante;
    this.sesiones = this.telemetry.getSesionesPorEstudiante(estudiante.id);
  }

  cerrarHistorial(): void {
    this.seleccion = null;
    this.sesiones = [];
  }

  nombreApk(id: string): string {
    return this.telemetry.getApk(id)?.nombre ?? id;
  }

  claseEstado(estado: string): string {
    if (estado === 'Óptimo') {
      return 'ok';
    }
    return estado === 'Regular' || estado === 'En progreso' ? 'warn' : 'danger';
  }

  formatoDuracion(segundos: number): string {
    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;
    return `${minutos}m ${resto.toString().padStart(2, '0')}s`;
  }
}
