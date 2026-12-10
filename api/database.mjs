import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { ApiError, evaluateSession, toIso } from './domain.mjs';

let sharedPool;
const dbName = () => process.env.DB_NAME || 'ferreytrack';
function configuration(withDatabase = true) {
  if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_PASSWORD) throw new Error('Falta configurar la conexión MySQL del servidor.');
  return { host: process.env.DB_HOST, port: Number(process.env.DB_PORT || 3306), user: process.env.DB_USER, password: process.env.DB_PASSWORD, ...(withDatabase ? { database: dbName() } : {}), timezone: 'Z', dateStrings: true, connectTimeout: 10000, connectionLimit: 3, waitForConnections: true, multipleStatements: false };
}
export async function pool() {
  if (!sharedPool) {
    const config = configuration();
    if (process.env.DB_SSL !== 'false') config.ssl = { ca: await readFile(new URL('./aws-rds-ca.pem', import.meta.url), 'utf8'), rejectUnauthorized: true };
    sharedPool = mysql.createPool(config);
  }
  return sharedPool;
}
export async function query(sql, values = []) { const [rows] = await (await pool()).execute(sql, values); return rows; }
export async function transaction(operation) {
  const connection = await (await pool()).getConnection();
  try { await connection.beginTransaction(); const result = await operation(connection); await connection.commit(); return result; }
  catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}
export async function close() { if (sharedPool) { await sharedPool.end(); sharedPool = undefined; } }
export const publicUser = row => ({ id: row.id, usuario: row.usuario, correo: row.correo, nombre: row.nombre, rol: row.rol });

export async function bootstrap() {
  if (!/^[a-z][a-z0-9_]{1,50}$/.test(dbName())) throw new Error('Nombre de base inválido.');
  const config = configuration(false);
  if (process.env.DB_SSL !== 'false') config.ssl = { ca: await readFile(new URL('./aws-rds-ca.pem', import.meta.url), 'utf8'), rejectUnauthorized: true };
  const connection = await mysql.createConnection(config);
  try { await connection.query('CREATE DATABASE IF NOT EXISTS `' + dbName() + '` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci'); }
  finally { await connection.end(); }
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  for (const statement of schema.split(';').map(item => item.trim()).filter(Boolean)) await query(statement);
  const seed = JSON.parse(await readFile(new URL('./seed.json', import.meta.url), 'utf8'));
  await transaction(async connection => {
    const execute = async (sql, values = []) => (await connection.execute(sql, values))[0];
    for (const user of [
      { id: 'profesor-roner', usuario: 'profesor', correo: 'profesor@ferreytrack.demo', nombre: 'Roner', password: 'ferrey2026', rol: 'INSTRUCTOR' },
      { id: 'lector-demo', usuario: 'consulta', correo: 'consulta@ferreytrack.demo', nombre: 'Consulta de demostración', password: 'consulta2026', rol: 'LECTOR' }
    ]) {
      const existing = await execute('SELECT id FROM ft_usuarios WHERE usuario=?', [user.usuario]);
      if (!existing.length) await execute('INSERT INTO ft_usuarios(id,usuario,correo,nombre,password_hash,rol) VALUES(?,?,?,?,?,?)', [user.id,user.usuario,user.correo,user.nombre,await bcrypt.hash(user.password,12),user.rol]);
    }
    for (const apk of seed.apks) {
      await execute('INSERT IGNORE INTO ft_apks(id,nombre,categoria,version,descripcion,duracion_esperada_min) VALUES(?,?,?,?,?,?)', [apk.id,apk.nombre,apk.categoria,apk.version,apk.descripcion,apk.duracionEsperadaMin]);
      const template = seed.sesiones.find(session => session.apkId === apk.id).actividades;
      for (const [index, activity] of template.entries()) await execute('INSERT IGNORE INTO ft_actividades_apk(id,apk_id,orden,nombre) VALUES(?,?,?,?)', [`${apk.id}-p${index + 1}`,apk.id,index + 1,activity.nombre]);
    }
    for (const student of seed.estudiantes) await execute('INSERT IGNORE INTO ft_estudiantes(id,codigo,nombre) VALUES(?,?,?)', [student.id,student.codigo,student.nombre]);
    for (const session of seed.sesiones) {
      if ((await execute('SELECT id FROM ft_sesiones_vr WHERE id=?', [session.id])).length) continue;
      await execute('INSERT IGNORE INTO ft_visores(id) VALUES(?)', [session.visor]);
      const apk = seed.apks.find(item => item.id === session.apkId);
      const templates = (await execute('SELECT id,nombre FROM ft_actividades_apk WHERE apk_id=? ORDER BY orden', [apk.id]));
      let critical = session.fallosCriticos;
      const actividades = session.actividades.map((item, index) => {
        const estado = item.detalleFallo && item.estado === 'Completada' ? 'Con error' : item.estado;
        const tipoFallo = estado === 'Con error' && critical-- > 0 ? 'critico' : 'leve';
        return { actividadId: templates[index].id, estado, tipoFallo, detalleFallo: item.detalleFallo || 'Paso ejecutado con una desviación del procedimiento.' };
      });
      const result = evaluateSession(apk, templates, { inicio: session.inicio + '-05:00', fin: session.fin + '-05:00', actividades });
      await insertSession(connection, { id: session.id, apkId: session.apkId, estudianteId: session.estudianteId, visor: session.visor }, result, 'profesor-roner');
    }
  });
  if (process.env.APP_DB_PASSWORD) {
    if (process.env.APP_DB_USER !== 'ferreytrack_app') throw new Error('Usuario de aplicación no permitido.');
    const admin = await mysql.createConnection(config);
    try {
      await admin.query("CREATE USER IF NOT EXISTS 'ferreytrack_app'@'%' IDENTIFIED BY ?", [process.env.APP_DB_PASSWORD]);
      await admin.query("GRANT SELECT, INSERT, UPDATE, DELETE ON `" + dbName() + "`.* TO 'ferreytrack_app'@'%'");
    } finally { await admin.end(); }
  }
  return { baseDatos: 'MySQL', esquema: dbName(), estado: 'Tablas y muestras preparadas sin reemplazar datos existentes' };
}

export async function insertSession(connection, identifiers, result, userId) {
  const values = [identifiers.id,identifiers.apkId,identifiers.estudianteId,identifiers.visor,userId,result.inicio,result.fin,result.duracionSeg,result.actividadesRealizadas,result.actividadesTotales,result.avance,result.erroresLeves,result.fallosCriticos,result.estado,result.diagnostico,result.tiempoExcesivo,result.abandono];
  await connection.execute('INSERT INTO ft_sesiones_vr(id,apk_id,estudiante_id,visor_id,creado_por,inicio,fin,duracion_seg,actividades_realizadas,actividades_totales,avance,errores_leves,fallos_criticos,estado,diagnostico,tiempo_excesivo,abandono) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)', values);
  for (const activity of result.actividades) await connection.execute('INSERT INTO ft_sesion_actividades(sesion_id,actividad_id,estado,tipo_fallo,tiempo_seg,detalle_fallo) VALUES(?,?,?,?,?,?)', [identifiers.id,activity.actividadId,activity.estado,activity.tipoFallo,activity.tiempoSeg,activity.detalleFallo]);
}

function mapSession(row, activities = []) {
  return { id: row.id, apkId: row.apk_id, estudianteId: row.estudiante_id, visor: row.visor_id, inicio: toIso(row.inicio), fin: toIso(row.fin), duracionSeg: row.duracion_seg, actividadesRealizadas: row.actividades_realizadas, actividadesTotales: row.actividades_totales, avance: row.avance, erroresLeves: row.errores_leves, fallosCriticos: row.fallos_criticos, estado: row.estado, diagnostico: row.diagnostico, tiempoExcesivo: !!row.tiempo_excesivo, abandono: !!row.abandono, actividades: activities };
}
export async function readPanel() {
  return transaction(async connection => {
    const execute = async (sql, values = []) => (await connection.execute(sql, values))[0];
    const apkRows = await execute(`SELECT a.*,COUNT(s.id) total_sesiones,COALESCE(ROUND(AVG(s.duracion_seg)),0) promedio_duracion,COALESCE(ROUND(AVG(s.avance)),0) promedio_avance,COALESCE(ROUND(100*SUM(s.estado='Óptimo')/NULLIF(COUNT(s.id),0)),0) aprobacion FROM ft_apks a LEFT JOIN ft_sesiones_vr s ON s.apk_id=a.id WHERE a.activo=1 GROUP BY a.id ORDER BY a.nombre`);
    const templates = await execute('SELECT p.* FROM ft_actividades_apk p JOIN ft_apks a ON a.id=p.apk_id WHERE a.activo=1 ORDER BY p.apk_id,p.orden');
    const apks = apkRows.map(row => ({ id: row.id, nombre: row.nombre, categoria: row.categoria, version: row.version, descripcion: row.descripcion, duracionEsperadaMin: row.duracion_esperada_min, actividadesTotales: templates.filter(item => item.apk_id === row.id).length, totalSesiones: Number(row.total_sesiones), tasaAprobacion: Number(row.aprobacion), actividades: templates.filter(item => item.apk_id === row.id).map(item => ({id:item.id,nombre:item.nombre,orden:item.orden})) }));
    const students = await execute(`SELECT e.*,COUNT(s.id) total_sesiones,COUNT(DISTINCT s.apk_id) apks_practicadas,COALESCE(SUM(s.duracion_seg),0) tiempo_seg,COALESCE(ROUND(AVG(s.avance)),0) promedio_avance,MAX(s.inicio) ultima_conexion,(SELECT t.fallos_criticos FROM ft_sesiones_vr t WHERE t.estudiante_id=e.id ORDER BY t.inicio DESC,t.id DESC LIMIT 1) ultimos_criticos FROM ft_estudiantes e LEFT JOIN ft_sesiones_vr s ON s.estudiante_id=e.id WHERE e.activo=1 GROUP BY e.id ORDER BY e.nombre`);
    const estudiantes = students.map(row => ({ id: row.id, codigo: row.codigo, nombre: row.nombre, ultimaConexion: toIso(row.ultima_conexion), apksPracticadas: Number(row.apks_practicadas), tiempoTotalMin: Number(row.tiempo_seg)/60, promedioAvance: Number(row.promedio_avance), totalSesiones: Number(row.total_sesiones), estado: !Number(row.total_sesiones) ? 'Sin sesiones' : Number(row.ultimos_criticos) > 0 || Number(row.promedio_avance) < 60 ? 'Requiere refuerzo' : Number(row.promedio_avance) >= 90 ? 'Óptimo' : 'Regular' }));
    const sessionRows = await execute('SELECT s.* FROM ft_sesiones_vr s ORDER BY inicio DESC,id DESC LIMIT 500');
    const activityRows = sessionRows.length ? await execute('SELECT sa.*,p.nombre,p.orden FROM ft_sesion_actividades sa JOIN ft_actividades_apk p ON p.id=sa.actividad_id WHERE sa.sesion_id IN (' + sessionRows.map(() => '?').join(',') + ') ORDER BY sa.sesion_id,p.orden', sessionRows.map(row => row.id)) : [];
    const sesiones = sessionRows.map(row => mapSession(row, activityRows.filter(item => item.sesion_id === row.id).map(item => ({ actividadId: item.actividad_id, nombre: item.nombre, estado: item.estado, tipoFallo: item.tipo_fallo, tiempoSeg: item.tiempo_seg, tiempoMin: Math.round(item.tiempo_seg/60*100)/100, detalleFallo: item.detalle_fallo }))));
    const [global] = await execute("SELECT COUNT(*) total,COALESCE(ROUND(100*SUM(estado='Óptimo')/NULLIF(COUNT(*),0)),0) aprobacion FROM ft_sesiones_vr");
    const kpis = Object.fromEntries(apkRows.map(row => [row.id, { totalSesiones: Number(row.total_sesiones), promedioDuracionSeg: Number(row.promedio_duracion), promedioAvance: Number(row.promedio_avance), indiceAprobacion: Number(row.aprobacion) }]));
    return { apks, estudiantes, sesiones, kpis, visores: await execute('SELECT id,modelo FROM ft_visores WHERE activo=1 ORDER BY id'), resumen: { apks: apks.length, estudiantes: estudiantes.length, sesionesRegistradas: Number(global.total), aprobacionGlobal: Number(global.aprobacion), conexionesRecientes: sesiones.slice(0,4) }, actualizadoEn: new Date().toISOString(), limiteSesiones: 500 };
  });
}
export async function findSession(id) {
  const rows = await query('SELECT * FROM ft_sesiones_vr WHERE id=?', [id]);
  if (!rows.length) throw new ApiError(404, 'La sesión no existe.');
  const activities = await query('SELECT sa.*,p.nombre FROM ft_sesion_actividades sa JOIN ft_actividades_apk p ON p.id=sa.actividad_id WHERE sa.sesion_id=? ORDER BY p.orden', [id]);
  return mapSession(rows[0], activities.map(item => ({ actividadId:item.actividad_id,nombre:item.nombre,estado:item.estado,tipoFallo:item.tipo_fallo,tiempoSeg:item.tiempo_seg,tiempoMin:Math.round(item.tiempo_seg/60*100)/100,detalleFallo:item.detalle_fallo })));
}
