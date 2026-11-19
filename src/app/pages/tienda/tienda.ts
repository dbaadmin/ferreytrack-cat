import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Apk, CategoriaApk } from '../../models/apk';
import { TelemetryMockService } from '../../services/telemetry-mock.service';

@Component({
  selector: 'app-tienda',
  imports: [RouterLink],
  templateUrl: './tienda.html',
  styleUrl: './tienda.css',
})
export class Tienda {
  private readonly telemetry = inject(TelemetryMockService);

  readonly apks: Apk[] = this.telemetry.getApks();
  readonly categorias: Array<CategoriaApk | 'Todas'> = ['Todas', 'Mantenimiento', 'Diagnóstico', 'Troubleshooting'];
  categoria: CategoriaApk | 'Todas' = 'Todas';

  get apksFiltrados(): Apk[] {
    return this.categoria === 'Todas' ? this.apks : this.apks.filter((apk) => apk.categoria === this.categoria);
  }

  seleccionar(categoria: CategoriaApk | 'Todas'): void {
    this.categoria = categoria;
  }

  claseSalud(tasa: number): string {
    return tasa >= 90 ? 'ok' : tasa >= 80 ? 'warn' : 'danger';
  }
}
