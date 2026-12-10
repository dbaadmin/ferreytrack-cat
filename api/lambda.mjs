import { handle, envelope } from './app.mjs';
import { bootstrap } from './database.mjs';

export async function handler(event) {
  if (!event.requestContext && event.action === 'inicializar') {
    try { return await bootstrap(); }
    catch (error) { console.error('Inicialización:',error.code || error.name); throw new Error('No se pudo preparar MySQL (' + (error.code || error.name) + ').'); }
  }
  const allowed = (process.env.ALLOWED_ORIGINS || 'http://127.0.0.1:4200,http://localhost:4200').split(',');
  const origin = event.headers?.origin || '';
  const headers = { 'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin' };
  if (allowed.includes(origin)) Object.assign(headers,{'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type,Authorization','Access-Control-Allow-Methods':'GET,POST,PUT,DELETE,OPTIONS'});
  if (origin && !allowed.includes(origin)) return {statusCode:403,headers,body:JSON.stringify(envelope(403,null,'Origen no permitido.'))};
  const method = event.requestContext?.http?.method || 'GET';
  if (method === 'OPTIONS') return {statusCode:204,headers,body:''};
  let body = {};
  try {
    const raw = event.body ? Buffer.from(event.body,event.isBase64Encoded?'base64':'utf8').toString() : '';
    if (Buffer.byteLength(raw,'utf8') > 1000000) return {statusCode:413,headers,body:JSON.stringify(envelope(413,null,'El cuerpo de la solicitud es demasiado grande.'))};
    body = raw ? JSON.parse(raw) : {};
  } catch { return {statusCode:400,headers,body:JSON.stringify(envelope(400,null,'JSON no válido.'))}; }
  const path = (event.rawPath || '/') + (event.rawQueryString ? '?' + event.rawQueryString : '');
  const result = await handle(method,path,event.headers || {},body,event.requestContext?.http?.sourceIp || 'unknown');
  return {statusCode:result.status,headers,body:JSON.stringify(result.body)};
}
