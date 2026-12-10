import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { TelemetryService } from './telemetry.service';
describe('Datos persistentes del panel',()=>{
  let service:TelemetryService;let http:HttpTestingController;
  beforeEach(()=>{TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});service=TestBed.inject(TelemetryService);http=TestBed.inject(HttpTestingController);});
  afterEach(()=>http.verify());
  it('una API caída no se presenta como un panel conectado con datos ficticios',async()=>{
    const loading=service.cargar();const expectation=expect(loading).rejects.toBeTruthy();http.expectOne('/api/panel').flush({statusMessage:'Conexión pendiente.'},{status:503,statusText:'Unavailable'});
    await expectation;expect(service.datos()).toBeNull();expect(service.error()).toBe('Conexión pendiente.');expect(service.cargando()).toBe(false);
  });
  it('consulta los totales calculados por el servidor',async()=>{
    const loading=service.cargar();http.expectOne('/api/panel').flush({data:{apks:[],estudiantes:[],sesiones:[],kpis:{},visores:[],resumen:{apks:0,estudiantes:0,sesionesRegistradas:23,aprobacionGlobal:61,conexionesRecientes:[]},actualizadoEn:'2026-12-10T22:00:00Z',limiteSesiones:500}});
    await loading;expect(service.getResumen().sesionesRegistradas).toBe(23);expect(service.getResumen().aprobacionGlobal).toBe(61);expect(service.error()).toBe('');
  });
});
