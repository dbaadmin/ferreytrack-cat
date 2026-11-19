import { Component, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { UsuarioLogin } from '../../models/usuario-login';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [FormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  credenciales: UsuarioLogin = { usuario: '', contrasena: '' };
  error = false;

  ingresar(form: NgForm): void {
    if (form.invalid) {
      return;
    }

    const valido = this.auth.login(this.credenciales.usuario, this.credenciales.contrasena);

    if (valido) {
      this.error = false;
      this.router.navigate(['/panel/home']);
    } else {
      this.error = true;
    }
  }
}
