import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UsuarioLogin } from '../../models/usuario-login';
import { AuthService } from '../../services/auth.service';
import { TelemetryService } from '../../services/telemetry.service';
import { errorMessage } from '../../services/api';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly telemetry = inject(TelemetryService);
  private readonly cdr = inject(ChangeDetectorRef);

  credenciales: UsuarioLogin = { usuario: '', contrasena: '' };
  error = inject(ActivatedRoute).snapshot.queryParamMap.has('sesion') ? 'Tu sesión venció. Vuelve a ingresar.' : '';
  cargando = false;

  async ingresar(form: NgForm): Promise<void> {
    if (form.invalid || this.cargando) {
      return;
    }

    this.cargando = true; this.error = '';
    try {
      await this.auth.login(this.credenciales.usuario,this.credenciales.contrasena);
      this.telemetry.limpiar();
      await this.router.navigate(['/panel/home']);
    } catch (error) { this.error = errorMessage(error); }
    finally { this.cargando = false; this.cdr.markForCheck(); }
  }
}
