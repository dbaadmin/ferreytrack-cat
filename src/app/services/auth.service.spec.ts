import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';

describe('Autenticación con el servidor',()=>{
  let auth:AuthService;let http:HttpTestingController;
  const usuario={id:'profesor-roner',usuario:'profesor',correo:'profesor@ferreytrack.demo',nombre:'Roner',rol:'INSTRUCTOR'};
  beforeEach(()=>{
    sessionStorage.clear();TestBed.configureTestingModule({providers:[provideHttpClient(),provideHttpClientTesting()]});
    auth=TestBed.inject(AuthService);http=TestBed.inject(HttpTestingController);
  });
  afterEach(()=>{http.verify();sessionStorage.clear();});
  it('una bandera del prototipo no permite acceder al panel',async()=>{
    sessionStorage.setItem('ferrey-auth','true');expect(await auth.restaurar()).toBe(false);expect(auth.estaAutenticado()).toBe(false);http.expectNone('/api/auth/perfil');
  });
  it('solo crea la sesión con la respuesta de login de la API',async()=>{
    const login=auth.login('profesor','clave-prueba');const request=http.expectOne('/api/auth/login');
    expect(request.request.method).toBe('POST');expect(auth.estaAutenticado()).toBe(false);
    request.flush({data:{token:'token-de-prueba-unitaria',usuario,expiraEn:1800}});await login;
    expect(auth.usuario()?.nombre).toBe('Roner');expect(auth.puedeEditar()).toBe(true);expect(auth.token).toBe('token-de-prueba-unitaria');
  });
  it('un login rechazado no crea una sesión local',async()=>{
    const login=auth.login('profesor','clave-incorrecta');const expectation=expect(login).rejects.toBeTruthy();
    http.expectOne('/api/auth/login').flush({statusMessage:'Usuario o contraseña incorrectos.'},{status:401,statusText:'Unauthorized'});
    await expectation;expect(auth.estaAutenticado()).toBe(false);expect(auth.token).toBeNull();
  });
  it('restaura el perfil consultando al servidor y respeta el rol lector',async()=>{
    sessionStorage.setItem('ferreytrack-token','token-restaurado');sessionStorage.setItem('ferreytrack-expira',String(Date.now()+60000));
    const restoration=auth.restaurar();http.expectOne('/api/auth/perfil').flush({data:{...usuario,rol:'LECTOR'}});
    expect(await restoration).toBe(true);expect(auth.puedeEditar()).toBe(false);
  });
  it('logout solicita la revocación y limpia la sesión aunque falle la red',async()=>{
    sessionStorage.setItem('ferreytrack-token','token-a-cerrar');
    const logout=auth.logout();const expectation=expect(logout).rejects.toBeTruthy();
    const request=http.expectOne('/api/auth/logout');expect(request.request.method).toBe('POST');
    request.flush({}, {status:503,statusText:'Unavailable'});await expectation;expect(auth.token).toBeNull();expect(auth.estaAutenticado()).toBe(false);
  });
});
