import { DatePipe } from '@angular/common';
import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { Estudiante } from '../../models/estudiante';
import { Sesion } from '../../models/sesion';
import { TelemetryService } from '../../services/telemetry.service';
import { AuthService } from '../../services/auth.service';
import { FormsModule, NgForm } from '@angular/forms';
import { errorMessage } from '../../services/api';

@Component({
  selector: 'app-estudiantes',
  imports: [DatePipe,FormsModule],
  templateUrl: './estudiantes.html',
  styleUrl: './estudiantes.css',
})
export class Estudiantes {
  private readonly telemetry = inject(TelemetryService);
  readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  get estudiantes(): Estudiante[] { return this.telemetry.getEstudiantes(); }
  mostrarFormulario = false;
  editando: string | null = null;
  formulario = {nombre:'',codigo:''};
  guardando = false;
  error = '';
  mensaje = '';
  busqueda = '';
  seleccion: Estudiante | null = null;
  sesiones: Sesion[] = [];

  editar(estudiante?: Estudiante): void {
    this.editando = estudiante?.id || null;
    this.formulario = {nombre:estudiante?.nombre || '',codigo:estudiante?.codigo || ''};
    this.error = ''; this.mensaje = ''; this.mostrarFormulario = true;
  }
  async guardar(form: NgForm): Promise<void> {
    if (form.invalid || this.guardando) return;
    this.guardando = true; this.error = ''; this.mensaje = '';
    try {
      await this.telemetry.guardar('/estudiantes',this.formulario,this.editando || undefined);
      this.mostrarFormulario = false; this.busqueda = ''; this.mensaje = 'Estudiante guardado correctamente.';
    } catch (error) { this.error = errorMessage(error); }
    finally { this.guardando = false; this.cdr.markForCheck(); }
  }
  async eliminar(estudiante: Estudiante): Promise<void> {
    if (!confirm(`¿Eliminar al estudiante ${estudiante.nombre}? Esta acción no se puede deshacer.`)) return;
    this.guardando = true; this.error = ''; this.mensaje = '';
    try {
      await this.telemetry.eliminar('/estudiantes',estudiante.id);
      this.cerrarHistorial(); this.mensaje = 'Estudiante eliminado.';
    } catch (error) { this.error = errorMessage(error); }
    finally { this.guardando = false; this.cdr.markForCheck(); }
  }

  get estudiantesFiltrados(): Estudiante[] {
    const texto = this.busqueda.trim().toLowerCase();
    return this.estudiantes.filter((estudiante) =>
      !texto || `${estudiante.nombre} ${estudiante.codigo}`.toLowerCase().includes(texto),
    );
  }

  verHistorial(estudiante: Estudiante): void {
    this.seleccion = estudiante;
    this.sesiones = this.telemetry.getSesionesPorEstudiante(estudiante.id);
  }

  cerrarHistorial(): void {
    this.seleccion = null;
    this.sesiones = [];
  }

  nombreApk(id: string): string {
    return this.telemetry.getApk(id)?.nombre ?? id;
  }

  claseEstado(estado: string): string {
    if (estado === 'Sin sesiones') return 'neutral';
    if (estado === 'Óptimo') {
      return 'ok';
    }
    return estado === 'Regular' || estado === 'En progreso' ? 'warn' : 'danger';
  }

  formatoDuracion(segundos: number): string {
    segundos = Math.round(segundos);
    const minutos = Math.floor(segundos / 60);
    const resto = segundos % 60;
    return `${minutos}m ${Math.round(resto).toString().padStart(2, '0')}s`;
  }
}
