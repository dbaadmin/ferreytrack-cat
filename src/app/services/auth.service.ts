import { Injectable, signal } from '@angular/core';
import { UsuarioLogin } from '../models/usuario-login';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly credenciales: UsuarioLogin = { usuario: 'profesor', contrasena: 'ferrey2026' };
  private readonly estado = signal(false);

  readonly estaAutenticado = this.estado.asReadonly();
  readonly rol = 'Profesor / Instructor';

  constructor() {
    this.estado.set(sessionStorage.getItem('ferrey-auth') === 'true');
  }

  login(usuario: string, contrasena: string): boolean {
    const valido = usuario.trim() === this.credenciales.usuario && contrasena === this.credenciales.contrasena;

    if (valido) {
      this.estado.set(true);
      sessionStorage.setItem('ferrey-auth', 'true');
    }

    return valido;
  }

  logout(): void {
    this.estado.set(false);
    sessionStorage.removeItem('ferrey-auth');
  }
}
