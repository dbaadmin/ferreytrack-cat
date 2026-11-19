import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Apk } from '../../models/apk';
import { EstadoSesion, KpiResumen, Sesion } from '../../models/sesion';
import { TelemetryMockService } from '../../services/telemetry-mock.service';

@Component({
  selector: 'app-apk-detalle',
  imports: [DatePipe, RouterLink],
  templateUrl: './apk-detalle.html',
  styleUrl: './apk-detalle.css',
})
export class ApkDetalle {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly telemetry = inject(TelemetryMockService);

  readonly estados: Array<EstadoSesion | 'Todos'> = ['Todos', 'Óptimo', 'En progreso', 'Requiere refuerzo'];

  apk!: Apk;
  kpis!: KpiResumen;
  sesiones: Sesion[] = [];
  sesionSeleccionada: Sesion | null = null;
  busqueda = '';
  estado: EstadoSesion | 'Todos' = 'Todos';
  fecha = '';

  constructor() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    const apk = this.telemetry.getApk(id);

    if (!apk) {
      this.router.navigate(['/panel/apks']);
      return;
    }

    this.apk = apk;
    this.kpis = this.telemetry.getKpis(id);
    this.sesiones = this.telemetry.getSesiones(id);
  }

  get sesionesFiltradas(): Sesion[] {
    const texto = this.busqueda.trim().toLowerCase();

    return this.sesiones.filter((sesion) => {
      const estudiante = this.telemetry.getEstudiante(sesion.estudianteId);
      const coincideTexto = !texto || `${estudiante?.nombre ?? ''} ${estudiante?.codigo ?? ''} ${sesion.visor}`.toLowerCase().includes(texto);
      const coincideEstado = this.estado === 'Todos' || sesion.estado === this.estado;
      const coincideFecha = !this.fecha || sesion.inicio.slice(0, 10) === this.fecha;
      return coincideTexto && coincideEstado && coincideFecha;
    });
  }

  nombreEstudiante(id: string): string {
    return this.telemetry.getEstudiante(id)?.nombre ?? id;
  }

  codigoEstudiante(id: string): string {
    return this.telemetry.getEstudiante(id)?.codigo ?? id;
  }

  claseEstado(estado: string): string {
    if (estado === 'Óptimo') {
      return 'ok';
    }
    return estado === 'En progreso' ? 'warn' : 'danger';
  }

  claseActividad(estado: string): string {
    if (estado === 'Completada') {
      return 'ok';
    }
    return estado === 'Con error' ? 'danger' : 'warn';
  }

  formatoDuracion(segundos: number): string {
    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;
    return `${minutos}m ${resto.toString().padStart(2, '0')}s`;
  }

  abrir(sesion: Sesion): void {
    this.sesionSeleccionada = sesion;
  }

  cerrar(): void {
    this.sesionSeleccionada = null;
  }
}
