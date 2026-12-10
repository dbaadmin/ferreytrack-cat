import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_URL, ApiResponse } from './api';

export interface UsuarioActual { id: string; usuario: string; correo: string; nombre: string; rol: 'INSTRUCTOR' | 'LECTOR'; }
interface LoginResponse { token: string; usuario: UsuarioActual; expiraEn: number; }
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  readonly usuario = signal<UsuarioActual | null>(null);
  readonly estaAutenticado = computed(() => this.usuario() !== null);
  readonly puedeEditar = computed(() => this.usuario()?.rol === 'INSTRUCTOR');
  readonly rol = computed(() => this.puedeEditar() ? 'Profesor / Instructor' : 'Solo consulta');
  private restauracion: Promise<boolean> | null = null;
  get token(): string | null { return sessionStorage.getItem('ferreytrack-token'); }
  async restaurar(): Promise<boolean> {
    const expira = Number(sessionStorage.getItem('ferreytrack-expira'));
    if (!this.token || expira <= Date.now()) { this.limpiar(); return false; }
    if (this.usuario()) return true;
    if (this.restauracion) return this.restauracion;
    this.restauracion = firstValueFrom(this.http.get<ApiResponse<UsuarioActual>>(this.api + '/auth/perfil'))
      .then(response => { this.usuario.set(response.data); return true; })
      .catch(() => { this.limpiar(); return false; })
      .finally(() => { this.restauracion = null; });
    return this.restauracion;
  }
  async login(usuario: string, contrasena: string): Promise<void> {
    const response = await firstValueFrom(this.http.post<ApiResponse<LoginResponse>>(this.api + '/auth/login', { usuario, contrasena }));
    sessionStorage.setItem('ferreytrack-token',response.data.token);
    sessionStorage.setItem('ferreytrack-expira',String(Date.now() + response.data.expiraEn * 1000));
    sessionStorage.removeItem('ferrey-auth');
    this.usuario.set(response.data.usuario);
  }
  async logout(): Promise<void> {
    try { if (this.token) await firstValueFrom(this.http.post(this.api + '/auth/logout',{})); }
    finally { this.limpiar(); }
  }
  limpiar(): void {
    sessionStorage.removeItem('ferreytrack-token'); sessionStorage.removeItem('ferreytrack-expira'); sessionStorage.removeItem('ferrey-auth');
    this.usuario.set(null);
  }
}
