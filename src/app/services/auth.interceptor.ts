import { inject } from '@angular/core';
import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL } from './api';
import { AuthService } from './auth.service';
export const authInterceptor: HttpInterceptorFn = (request,next) => {
  const api = inject(API_URL), auth = inject(AuthService), router = inject(Router);
  const isApi = request.url === api || request.url.startsWith(api + '/');
  const authenticated = isApi && auth.token ? request.clone({setHeaders:{Authorization:'Bearer ' + auth.token}}) : request;
  return next(authenticated).pipe(catchError((error: HttpErrorResponse) => {
    if (isApi && error.status === 401 && !request.url.endsWith('/auth/login')) { auth.limpiar(); void router.navigate(['/login'],{queryParams:{sesion:'vencida'}}); }
    return throwError(() => error);
  }));
};
