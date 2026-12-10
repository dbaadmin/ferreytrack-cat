import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { API_URL } from './app/services/api';

async function start() {
  let apiUrl = '/api';
  try {
    const response = await fetch('/config.json',{cache:'no-store'});
    if (!response.ok) throw new Error('Configuración no disponible.');
    const config = await response.json();
    if (typeof config.apiUrl !== 'string' || (!config.apiUrl.startsWith('/') && !config.apiUrl.startsWith('https://'))) throw new Error('URL de API no válida.');
    apiUrl = config.apiUrl.replace(/\/$/,'');
  } catch { console.warn('Se utiliza la API local configurada en el proxy.'); }
  await bootstrapApplication(App,{...appConfig,providers:[...appConfig.providers,{provide:API_URL,useValue:apiUrl}]});
}
void start().catch(error=>console.error('No se pudo iniciar FerreyTrack.',error));
