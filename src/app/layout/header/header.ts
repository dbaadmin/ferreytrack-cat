import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { TelemetryService } from '../../services/telemetry.service';

@Component({
  selector: 'app-header',
  templateUrl: './header.html',
  styleUrl: './header.css',
})
export class Header {
  readonly auth = inject(AuthService);
  private readonly telemetry = inject(TelemetryService);
  private readonly router = inject(Router);

  async cerrarSesion(): Promise<void> {
    try { await this.auth.logout(); } catch { /* La sesión local se limpia también si falla la red. */ }
    this.telemetry.limpiar();
    await this.router.navigate(['/login']);
  }
}
