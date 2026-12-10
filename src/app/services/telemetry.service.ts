import { Injectable, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { Apk } from '../models/apk';
import { Estudiante } from '../models/estudiante';
import { Sesion, KpiResumen } from '../models/sesion';
import { ResumenGeneral } from '../models/resumen';
import { API_URL, ApiResponse, errorMessage } from './api';
export interface PanelData { apks: Apk[]; estudiantes: Estudiante[]; sesiones: Sesion[]; kpis: Record<string,KpiResumen>; visores: {id:string;modelo:string}[]; resumen: ResumenGeneral; actualizadoEn: string; limiteSesiones: number; }
@Injectable({ providedIn: 'root' })
export class TelemetryService {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  readonly datos = signal<PanelData | null>(null);
  readonly cargando = signal(false);
  readonly error = signal('');
  private pendiente: Promise<void> | null = null;
  async cargar(): Promise<void> {
    if (this.pendiente) return this.pendiente;
    this.cargando.set(true); this.error.set('');
    this.pendiente = firstValueFrom(this.http.get<ApiResponse<PanelData>>(this.api + '/panel'))
      .then(response => { this.datos.set(response.data); })
      .catch(error => { this.error.set(errorMessage(error)); throw error; })
      .finally(() => { this.cargando.set(false); this.pendiente = null; });
    return this.pendiente;
  }
  limpiar(): void { this.datos.set(null); this.error.set(''); }
  getApks(): Apk[] { return this.datos()?.apks || []; }
  getApk(id: string): Apk | undefined { return this.getApks().find(item => item.id === id); }
  getEstudiantes(): Estudiante[] { return this.datos()?.estudiantes || []; }
  getEstudiante(id: string): Estudiante | undefined { return this.getEstudiantes().find(item => item.id === id); }
  getSesiones(apkId?: string): Sesion[] { return (this.datos()?.sesiones || []).filter(item => !apkId || item.apkId === apkId); }
  getSesionesPorEstudiante(id: string): Sesion[] { return this.getSesiones().filter(item => item.estudianteId === id); }
  getKpis(id: string): KpiResumen { return this.datos()?.kpis[id] || {totalSesiones:0,promedioDuracionSeg:0,promedioAvance:0,indiceAprobacion:0}; }
  getResumen(): ResumenGeneral { return this.datos()!.resumen; }
  getVisores(): {id:string;modelo:string}[] { return this.datos()?.visores || []; }
  async guardar(path: string, body: unknown, id?: string): Promise<void> {
    const response = id ? this.http.put(this.api + path + '/' + encodeURIComponent(id),body) : this.http.post(this.api + path,body);
    await firstValueFrom(response); await this.cargar();
  }
  async eliminar(path: string, id: string): Promise<void> {
    await firstValueFrom(this.http.delete(this.api + path + '/' + encodeURIComponent(id))); await this.cargar();
  }
}
