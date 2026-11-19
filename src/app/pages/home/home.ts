import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TelemetryMockService } from '../../services/telemetry-mock.service';

@Component({
  selector: 'app-home',
  imports: [DatePipe, RouterLink],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly telemetry = inject(TelemetryMockService);

  readonly resumen = this.telemetry.getResumen();

  formatoDuracion(segundos: number): string {
    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;
    return `${minutos}m ${resto.toString().padStart(2, '0')}s`;
  }

  claseEstado(estado: string): string {
    if (estado === 'Óptimo') {
      return 'ok';
    }
    return estado === 'En progreso' ? 'warn' : 'danger';
  }

  nombreEstudiante(id: string): string {
    return this.telemetry.getEstudiante(id)?.nombre ?? id;
  }
}
