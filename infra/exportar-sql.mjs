// Genera una instalación reproducible con cuentas y datos académicos de prueba.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import mysql from '../api/node_modules/mysql2/index.js';
import bcrypt from '../api/node_modules/bcryptjs/index.js';
import { evaluateSession } from '../api/domain.mjs';
const root = new URL('../',import.meta.url);
const seed = JSON.parse(await readFile(new URL('api/seed.json',root),'utf8'));
let sql = '-- FerreyTrack CAT · MySQL 8.4 · Datos de prueba\n-- No incluye credenciales de AWS, de RDS ni secretos JWT.\nCREATE DATABASE IF NOT EXISTS ferreytrack CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;\nUSE ferreytrack;\n\n' + await readFile(new URL('api/schema.sql',root),'utf8') + '\n';
function insert(table, columns, values) { sql += 'INSERT IGNORE INTO '+table+' ('+columns.join(',')+') VALUES ('+values.map(item=>mysql.escape(item)).join(',')+');\n'; }
for (const user of [
  ['profesor-roner','profesor','profesor@ferreytrack.demo','Roner','ferrey2026','INSTRUCTOR'],
  ['lector-demo','consulta','consulta@ferreytrack.demo','Consulta de demostración','consulta2026','LECTOR']
]) insert('ft_usuarios',['id','usuario','correo','nombre','password_hash','rol'],[...user.slice(0,4),await bcrypt.hash(user[4],12),user[5]]);
const templatesByApk = new Map();
for (const apk of seed.apks) {
  insert('ft_apks',['id','nombre','categoria','version','descripcion','duracion_esperada_min'],[apk.id,apk.nombre,apk.categoria,apk.version,apk.descripcion,apk.duracionEsperadaMin]);
  const templates = seed.sesiones.find(item=>item.apkId===apk.id).actividades.map((item,index)=>({id:apk.id+'-p'+(index+1),nombre:item.nombre}));
  templatesByApk.set(apk.id,templates);
  templates.forEach((item,index)=>insert('ft_actividades_apk',['id','apk_id','orden','nombre'],[item.id,apk.id,index+1,item.nombre]));
}
for (const student of seed.estudiantes) insert('ft_estudiantes',['id','codigo','nombre'],[student.id,student.codigo,student.nombre]);
for (const visor of new Set(seed.sesiones.map(item=>item.visor))) insert('ft_visores',['id'],[visor]);
for (const session of seed.sesiones) {
  const apk = seed.apks.find(item=>item.id===session.apkId), templates = templatesByApk.get(apk.id);
  let critical = session.fallosCriticos;
  const activities = session.actividades.map((item,index)=>{
    const estado = item.detalleFallo && item.estado==='Completada' ? 'Con error' : item.estado;
    const tipoFallo = estado==='Con error' && critical-- > 0 ? 'critico' : 'leve';
    return {actividadId:templates[index].id,estado,tipoFallo,detalleFallo:item.detalleFallo || 'Paso ejecutado con una desviación del procedimiento.'};
  });
  const result = evaluateSession(apk,templates,{inicio:session.inicio+'-05:00',fin:session.fin+'-05:00',actividades:activities});
  insert('ft_sesiones_vr',['id','apk_id','estudiante_id','visor_id','creado_por','inicio','fin','duracion_seg','actividades_realizadas','actividades_totales','avance','errores_leves','fallos_criticos','estado','diagnostico','tiempo_excesivo','abandono'],[session.id,session.apkId,session.estudianteId,session.visor,'profesor-roner',result.inicio,result.fin,result.duracionSeg,result.actividadesRealizadas,result.actividadesTotales,result.avance,result.erroresLeves,result.fallosCriticos,result.estado,result.diagnostico,result.tiempoExcesivo,result.abandono]);
  for (const activity of result.actividades) insert('ft_sesion_actividades',['sesion_id','actividad_id','estado','tipo_fallo','tiempo_seg','detalle_fallo'],[session.id,activity.actividadId,activity.estado,activity.tipoFallo,activity.tiempoSeg,activity.detalleFallo]);
}
await mkdir(new URL('database/',root),{recursive:true});
await writeFile(new URL('database/ferreytrack.sql',root),sql);
console.log('database/ferreytrack.sql preparado: 4 módulos, 6 estudiantes y 12 sesiones de prueba.');
