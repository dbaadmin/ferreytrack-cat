export class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
export function text(value, name, min = 1, max = 120) {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) throw new ApiError(400, `${name}: ingresa entre ${min} y ${max} caracteres.`);
  return value.trim();
}
export function integer(value, name, min, max) {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) throw new ApiError(400, `${name}: ingresa un entero entre ${min} y ${max}.`);
  return value;
}
export const categories = ['Mantenimiento', 'Diagnóstico', 'Troubleshooting'];
export const activityStates = ['Completada', 'Con error', 'Omitida'];
export function studentInput(body) {
  return { nombre: text(body.nombre, 'Nombre', 3), codigo: text(body.codigo, 'Código', 2, 40) };
}
export function apkInput(body, creating = false) {
  const value = { nombre: text(body.nombre, 'Nombre', 3, 150), categoria: body.categoria, version: text(body.version, 'Versión', 1, 30), descripcion: text(body.descripcion, 'Descripción', 5, 2000), duracionEsperadaMin: integer(body.duracionEsperadaMin, 'Duración esperada', 1, 480) };
  if (!categories.includes(value.categoria)) throw new ApiError(400, 'La categoría no es válida.');
  if (creating) {
    value.id = text(body.id, 'Identificador', 2, 60);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value.id)) throw new ApiError(400, 'El identificador admite letras minúsculas, números y guiones.');
    if (!Array.isArray(body.actividades) || body.actividades.length < 1 || body.actividades.length > 50) throw new ApiError(400, 'Agrega entre 1 y 50 actividades.');
    value.actividades = body.actividades.map(item => text(item, 'Actividad', 3, 160));
    if (new Set(value.actividades.map(item => item.toLowerCase())).size !== value.actividades.length) throw new ApiError(400, 'Los nombres de actividades no deben repetirse.');
  }
  return value;
}
const instant = (value, name) => {
  if (typeof value !== 'string' || !/(?:Z|[+-]\d{2}:\d{2})$/.test(value) || !Number.isFinite(Date.parse(value))) throw new ApiError(400, `${name}: utiliza una fecha ISO con zona horaria.`);
  return new Date(value);
};
export const toSqlDate = date => date.toISOString().slice(0, 19).replace('T', ' ');
export function toIso(value) { return value ? new Date(value instanceof Date ? value : String(value).replace(' ', 'T') + 'Z').toISOString() : null; }

export function evaluateSession(apk, templates, body) {
  const inicio = instant(body.inicio, 'Inicio'), fin = instant(body.fin, 'Fin');
  const duracionSeg = Math.floor(fin.getTime()/1000) - Math.floor(inicio.getTime()/1000);
  if (duracionSeg < 1 || duracionSeg > 86400) throw new ApiError(400, 'La sesión debe durar entre un segundo y 24 horas.');
  if (!Array.isArray(body.actividades) || body.actividades.length !== templates.length) throw new ApiError(400, 'Incluye exactamente todos los pasos del módulo.');
  if (body.actividades.some(item=>!item || typeof item!=='object' || Array.isArray(item))) throw new ApiError(400, 'Los resultados de actividades no son válidos.');
  const byId = new Map(body.actividades.map(item => [item.actividadId, item]));
  if (byId.size !== templates.length) throw new ApiError(400, 'No se admiten pasos duplicados.');
  const actividades = templates.map(template => {
    const item = byId.get(template.id);
    if (!item || !activityStates.includes(item.estado)) throw new ApiError(400, 'Una actividad no pertenece al módulo o tiene un estado inválido.');
    const tipoFallo = item.estado === 'Con error' ? item.tipoFallo ?? 'leve' : null;
    if (tipoFallo && !['leve', 'critico'].includes(tipoFallo)) throw new ApiError(400, 'El tipo de fallo no es válido.');
    const detalleFallo = item.estado === 'Con error' ? text(item.detalleFallo, 'Detalle del fallo', 3, 1000) : null;
    return { actividadId: template.id, nombre: template.nombre, estado: item.estado, tipoFallo, detalleFallo, tiempoSeg: 0 };
  });
  const realizadas = actividades.filter(item => item.estado !== 'Omitida');
  if (!realizadas.length) throw new ApiError(400, 'La sesión debe incluir al menos una actividad realizada.');
  const base = Math.floor(duracionSeg / realizadas.length);
  realizadas.forEach((item, index) => { item.tiempoSeg = base + (index < duracionSeg % realizadas.length ? 1 : 0); });
  const avance = Math.round(realizadas.length / templates.length * 100);
  const erroresLeves = actividades.filter(item => item.tipoFallo === 'leve').length;
  const fallosCriticos = actividades.filter(item => item.tipoFallo === 'critico').length;
  const tiempoExcesivo = duracionSeg > apk.duracionEsperadaMin * 60 * 1.5;
  const tiempoCorto = duracionSeg < apk.duracionEsperadaMin * 60 * 0.5;
  const abandono = avance < 100 && tiempoCorto;
  const estado = avance >= 90 && fallosCriticos === 0 && erroresLeves <= 2 && !tiempoExcesivo && !tiempoCorto ? 'Óptimo' : avance >= 60 && fallosCriticos === 0 && !abandono ? 'En progreso' : 'Requiere refuerzo';
  const diagnostico = `${avance}% de actividades realizadas; ${erroresLeves} errores leves y ${fallosCriticos} fallos críticos. ${estado === 'Óptimo' ? 'Procedimiento satisfactorio dentro del rango esperado.' : estado === 'En progreso' ? 'Revisar la duración y reforzar las actividades con error o pendientes.' : 'Repetir la práctica con acompañamiento del instructor.'}${tiempoExcesivo ? ' La duración supera el 150% del tiempo esperado del módulo.' : ''}${tiempoCorto ? ' La duración es inferior al 50% del tiempo esperado.' : ''}${abandono ? ' Se detectó una sesión incompleta y de corta duración.' : ''}`;
  return { inicio: toSqlDate(inicio), fin: toSqlDate(fin), duracionSeg, actividadesRealizadas: realizadas.length, actividadesTotales: templates.length, avance, erroresLeves, fallosCriticos, estado, diagnostico, tiempoExcesivo, abandono, actividades };
}
