import { InjectionToken } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

export const API_URL = new InjectionToken<string>('FERREYTRACK_API_URL', { providedIn: 'root', factory: () => '/api' });
export interface ApiResponse<T> { statusCode: number; statusMessage: string | null; data: T; isSucess: boolean; error: string | null; }
export function errorMessage(error: unknown): string {
  if (error instanceof HttpErrorResponse) return error.error?.statusMessage || (error.status === 0 ? 'No se pudo conectar con el servicio. Comprueba tu conexión y el estado del laboratorio.' : 'El servicio no pudo completar la operación. Inténtalo de nuevo.');
  return error instanceof Error ? error.message : 'No se pudo completar la operación.';
}
