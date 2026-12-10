import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, HostListener, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Apk } from '../../models/apk';
import { EstadoSesion, KpiResumen, Sesion } from '../../models/sesion';
import { TelemetryService } from '../../services/telemetry.service';
import { AuthService } from '../../services/auth.service';
import { FormsModule, NgForm } from '@angular/forms';
import { errorMessage } from '../../services/api';
import { EstadoActividad } from '../../models/actividad';

@Component({
  selector: 'app-apk-detalle',
  imports: [DatePipe, RouterLink,FormsModule],
  templateUrl: './apk-detalle.html',
  styleUrl: './apk-detalle.css',
})
export class ApkDetalle {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  readonly telemetry = inject(TelemetryService);
  readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  readonly estados: Array<EstadoSesion | 'Todos'> = ['Todos', 'Óptimo', 'En progreso', 'Requiere refuerzo'];

  apk: Apk | null = null;
  kpis!: KpiResumen;
  sesiones: Sesion[] = [];
  sesionSeleccionada: Sesion | null = null;
  busqueda = '';
  estado: EstadoSesion | 'Todos' = 'Todos';
  fecha = '';
  mostrarRegistro = false;
  guardando = false;
  error = '';
  mensaje = '';
  registro = {estudianteId:'',visor:'',inicio:'',duracionMin:20};
  pasosRegistro: {actividadId:string;nombre:string;estado:EstadoActividad;tipoFallo:'leve'|'critico';detalleFallo:string}[] = [];

  prepararRegistro(): void {
    if (!this.apk) return;
    const now = new Date(Date.now()-this.apk.duracionEsperadaMin*60000);
    const local = new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,16);
    this.registro = {estudianteId:this.telemetry.getEstudiantes()[0]?.id || '',visor:this.telemetry.getVisores()[0]?.id || '',inicio:local,duracionMin:this.apk.duracionEsperadaMin};
    this.pasosRegistro = (this.apk.actividades || []).map(item=>({actividadId:item.id,nombre:item.nombre,estado:'Completada',tipoFallo:'leve',detalleFallo:''}));
    this.error = ''; this.mensaje = ''; this.mostrarRegistro = true;
  }
  async registrar(form: NgForm): Promise<void> {
    if (form.invalid || this.guardando || !this.apk) return;
    this.guardando = true; this.error = ''; this.mensaje = '';
    try {
      const inicio = new Date(this.registro.inicio);
      const fin = new Date(inicio.getTime()+Number(this.registro.duracionMin)*60000);
      await this.telemetry.guardar('/sesiones',{apkId:this.apk.id,estudianteId:this.registro.estudianteId,visor:this.registro.visor,inicio:inicio.toISOString(),fin:fin.toISOString(),actividades:this.pasosRegistro});
      this.sesiones = this.telemetry.getSesiones(this.apk.id); this.kpis = this.telemetry.getKpis(this.apk.id); this.apk = this.telemetry.getApk(this.apk.id)!;
      this.busqueda = ''; this.fecha = ''; this.estado = 'Todos'; this.mostrarRegistro = false;
      this.mensaje = 'Sesión guardada. Los indicadores se actualizaron con el nuevo registro.';
    } catch (error) { this.error = errorMessage(error); }
    finally { this.guardando = false; this.cdr.markForCheck(); }
  }
  @HostListener('document:keydown.escape') cerrarConEscape(): void { this.cerrar(); if (!this.guardando) this.mostrarRegistro = false; }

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
