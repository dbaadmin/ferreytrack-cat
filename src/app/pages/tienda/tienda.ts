import { ChangeDetectorRef, Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Apk, CategoriaApk } from '../../models/apk';
import { TelemetryService } from '../../services/telemetry.service';
import { AuthService } from '../../services/auth.service';
import { FormsModule, NgForm } from '@angular/forms';
import { errorMessage } from '../../services/api';

@Component({
  selector: 'app-tienda',
  imports: [RouterLink,FormsModule],
  templateUrl: './tienda.html',
  styleUrl: './tienda.css',
})
export class Tienda {
  private readonly telemetry = inject(TelemetryService);
  readonly auth = inject(AuthService);
  private readonly cdr = inject(ChangeDetectorRef);

  get apks(): Apk[] { return this.telemetry.getApks(); }
  readonly categorias: Array<CategoriaApk | 'Todas'> = ['Todas', 'Mantenimiento', 'Diagnóstico', 'Troubleshooting'];
  categoria: CategoriaApk | 'Todas' = 'Todas';
  mostrarFormulario = false;
  editando: string | null = null;
  formulario = {id:'',nombre:'',categoria:'Mantenimiento' as CategoriaApk,version:'1.0.0',descripcion:'',duracionEsperadaMin:20,actividades:''};
  guardando = false;
  error = '';
  mensaje = '';

  editar(apk?: Apk): void {
    this.editando = apk?.id || null;
    this.formulario = {id:apk?.id || '',nombre:apk?.nombre || '',categoria:apk?.categoria || 'Mantenimiento',version:apk?.version || '1.0.0',descripcion:apk?.descripcion || '',duracionEsperadaMin:apk?.duracionEsperadaMin || 20,actividades:apk?.actividades?.map(item=>item.nombre).join('\n') || ''};
    this.error = ''; this.mensaje = ''; this.mostrarFormulario = true;
  }
  async guardar(form: NgForm): Promise<void> {
    if (form.invalid || this.guardando) return;
    this.guardando = true; this.error = ''; this.mensaje = '';
    try {
      await this.telemetry.guardar('/apks',{...this.formulario,actividades:this.formulario.actividades.split('\n').map(item=>item.trim()).filter(Boolean)},this.editando || undefined);
      this.mostrarFormulario = false; this.categoria = 'Todas'; this.mensaje = 'Módulo guardado correctamente.';
    } catch (error) { this.error = errorMessage(error); }
    finally { this.guardando = false; this.cdr.markForCheck(); }
  }
  async eliminar(apk: Apk): Promise<void> {
    if (!confirm(`¿Eliminar el módulo ${apk.nombre}? Esta acción no se puede deshacer.`)) return;
    this.guardando = true; this.error = ''; this.mensaje = '';
    try { await this.telemetry.eliminar('/apks',apk.id); this.mensaje = 'Módulo eliminado.'; }
    catch (error) { this.error = errorMessage(error); }
    finally { this.guardando = false; this.cdr.markForCheck(); }
  }

  get apksFiltrados(): Apk[] {
    return this.categoria === 'Todas' ? this.apks : this.apks.filter((apk) => apk.categoria === this.categoria);
  }

  seleccionar(categoria: CategoriaApk | 'Todas'): void {
    this.categoria = categoria;
  }

  claseSalud(tasa: number, total?: number): string {
    if (total === 0) return 'neutral';
    return tasa >= 90 ? 'ok' : tasa >= 80 ? 'warn' : 'danger';
  }
}
