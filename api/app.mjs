import { randomUUID, createHash } from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query, transaction, readPanel, findSession, insertSession, publicUser } from './database.mjs';
import { ApiError, text, studentInput, apkInput, evaluateSession } from './domain.mjs';

const attempts = new Map();
const dummyHash = bcrypt.hashSync('ferreytrack-inexistent-user', 12);
const jwtConfig = { algorithm: 'HS256', issuer: 'ferreytrack-cat', audience: 'ferreytrack-web' };
const secret = () => { if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET no está configurado.'); return process.env.JWT_SECRET; };
export const envelope = (status, data = null, message = null) => ({ statusCode: status, statusMessage: message, data, isSucess: status < 400, id: null, error: status >= 400 ? message : null });
function limitLogin(identifier, ip) {
  const key = createHash('sha256').update(identifier.toLowerCase() + '|' + ip).digest('hex');
  const now = Date.now();
  if (attempts.size > 1000) for (const [id, item] of attempts) if (item.until <= now) attempts.delete(id);
  if (attempts.size > 2000) attempts.clear();
  let entry = attempts.get(key);
  if (!entry || entry.until <= now) { entry = { count: 0, until: now + 300000 }; attempts.set(key, entry); }
  if (++entry.count > 12) throw new ApiError(429, 'Demasiados intentos. Espera cinco minutos antes de volver a ingresar.');
  return () => attempts.delete(key);
}
export async function authenticate(headers) {
  const authorization = headers.authorization || headers.Authorization || '';
  if (!/^Bearer [^ ]+$/.test(authorization)) throw new ApiError(401, 'Inicia sesión para continuar.');
  let claims;
  try { claims = jwt.verify(authorization.slice(7), secret(), { algorithms: ['HS256'], issuer: jwtConfig.issuer, audience: jwtConfig.audience }); }
  catch { throw new ApiError(401, 'La sesión venció o no es válida. Vuelve a ingresar.'); }
  if (typeof claims !== 'object' || typeof claims.sub !== 'string' || typeof claims.jti !== 'string') throw new ApiError(401, 'La sesión no es válida.');
  const rows = await query('SELECT u.* FROM ft_sesiones_auth s JOIN ft_usuarios u ON u.id=s.usuario_id WHERE s.jti=? AND s.usuario_id=? AND s.expira>? AND u.activo=1', [claims.jti, claims.sub, Math.floor(Date.now()/1000)]);
  if (!rows.length) throw new ApiError(401, 'La sesión fue cerrada o venció.');
  return { user: publicUser(rows[0]), jti: claims.jti };
}
function instructor(user) { if (user.rol !== 'INSTRUCTOR') throw new ApiError(403, 'Esta operación requiere el rol Instructor.'); }
const get = async (connection, sql, values = []) => (await connection.execute(sql, values))[0];
async function dispatch(method, pathname, headers, body, ip) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new ApiError(400, 'El cuerpo debe ser un objeto JSON.');
  const url = new URL(pathname, 'http://api.local');
  const route = url.pathname.replace(/^\/api(?=\/|$)/, '').replace(/\/$/, '') || '/';
  if (method === 'GET' && route === '/health') {
    await query('SELECT 1 AS conectado');
    return { servicio: 'FerreyTrack CAT API', baseDatos: 'MySQL', esquema: process.env.DB_NAME || 'ferreytrack', plataforma: process.env.AWS_LAMBDA_FUNCTION_NAME ? 'AWS Lambda' : 'Node.js local', datos: 'Sesiones de prueba persistidas', fecha: new Date().toISOString() };
  }
  if (method === 'POST' && route === '/auth/login') {
    const identifier = text(body.usuario, 'Usuario', 3, 190);
    if (typeof body.contrasena !== 'string' || body.contrasena.length < 1 || Buffer.byteLength(body.contrasena,'utf8') > 72) throw new ApiError(400, 'La contraseña no es válida.');
    const reset = limitLogin(identifier, ip);
    const rows = await query('SELECT * FROM ft_usuarios WHERE (usuario=? OR correo=?) AND activo=1 LIMIT 1', [identifier, identifier]);
    const valid = await bcrypt.compare(body.contrasena, rows[0]?.password_hash || dummyHash);
    if (!rows.length || !valid) throw new ApiError(401, 'Usuario o contraseña incorrectos.');
    const user = publicUser(rows[0]), jti = randomUUID(), now = Math.floor(Date.now()/1000);
    const token = jwt.sign({ rol: user.rol, jti }, secret(), { ...jwtConfig, subject: user.id, expiresIn: 1800 });
    await query('DELETE FROM ft_sesiones_auth WHERE expira<?', [now]);
    await query('INSERT INTO ft_sesiones_auth(jti,usuario_id,expira) VALUES(?,?,?)', [jti,user.id,now+1800]);
    reset();
    return { token, usuario: user, expiraEn: 1800 };
  }
  const session = await authenticate(headers), user = session.user;
  if (method === 'GET' && route === '/auth/perfil') return user;
  if (method === 'POST' && route === '/auth/logout') { await query('DELETE FROM ft_sesiones_auth WHERE jti=?', [session.jti]); return { cerrado: true }; }
  if (method === 'GET' && ['/panel','/resumen','/apks','/estudiantes','/visores','/sesiones'].includes(route)) {
    const panel = await readPanel();
    if (route === '/panel') return panel;
    if (route === '/resumen') return panel.resumen;
    if (route === '/apks') return panel.apks;
    if (route === '/estudiantes') {
      const search = (url.searchParams.get('q') || '').trim().toLowerCase();
      return panel.estudiantes.filter(item => !search || `${item.nombre} ${item.codigo}`.toLowerCase().includes(search));
    }
    if (route === '/visores') return panel.visores;
    const apkId = url.searchParams.get('apkId'), studentId = url.searchParams.get('estudianteId');
    return panel.sesiones.filter(item => (!apkId || item.apkId === apkId) && (!studentId || item.estudianteId === studentId));
  }
  const apkMatch = /^\/apks\/([^/]+)(?:\/(sesiones|kpis))?$/.exec(route);
  if (method === 'GET' && apkMatch) {
    const panel = await readPanel(), apk = panel.apks.find(item => item.id === apkMatch[1]);
    if (!apk) throw new ApiError(404, 'El módulo no existe.');
    return apkMatch[2] === 'sesiones' ? panel.sesiones.filter(item => item.apkId === apk.id) : apkMatch[2] === 'kpis' ? panel.kpis[apk.id] : apk;
  }
  const studentMatch = /^\/estudiantes\/([^/]+)(?:\/(sesiones))?$/.exec(route);
  if (method === 'GET' && studentMatch) {
    const panel = await readPanel(), student = panel.estudiantes.find(item => item.id === studentMatch[1]);
    if (!student) throw new ApiError(404, 'El estudiante no existe.');
    return studentMatch[2] ? panel.sesiones.filter(item => item.estudianteId === student.id) : student;
  }
  const sessionMatch = /^\/sesiones\/([^/]+)$/.exec(route);
  if (method === 'GET' && sessionMatch) return findSession(sessionMatch[1]);
  instructor(user);
  if (method === 'POST' && route === '/estudiantes') {
    const value = studentInput(body), id = 'e-' + randomUUID();
    await query('INSERT INTO ft_estudiantes(id,codigo,nombre) VALUES(?,?,?)', [id,value.codigo,value.nombre]);
    return { id, ...value };
  }
  if (method === 'PUT' && studentMatch && !studentMatch[2]) {
    const value = studentInput(body);
    const result = await query('UPDATE ft_estudiantes SET codigo=?,nombre=? WHERE id=? AND activo=1', [value.codigo,value.nombre,studentMatch[1]]);
    if (!result.affectedRows) throw new ApiError(404, 'El estudiante no existe.');
    return { id: studentMatch[1], ...value };
  }
  if (method === 'DELETE' && studentMatch && !studentMatch[2]) {
    const result = await query('DELETE FROM ft_estudiantes WHERE id=?', [studentMatch[1]]);
    if (!result.affectedRows) throw new ApiError(404, 'El estudiante no existe.');
    return { eliminado: true };
  }
  if (method === 'POST' && route === '/apks') {
    const value = apkInput(body, true);
    await transaction(async connection => {
      await connection.execute('INSERT INTO ft_apks(id,nombre,categoria,version,descripcion,duracion_esperada_min) VALUES(?,?,?,?,?,?)', [value.id,value.nombre,value.categoria,value.version,value.descripcion,value.duracionEsperadaMin]);
      for (const [index,nombre] of value.actividades.entries()) await connection.execute('INSERT INTO ft_actividades_apk(id,apk_id,orden,nombre) VALUES(?,?,?,?)', [`${value.id}-p${index+1}`,value.id,index+1,nombre]);
    });
    return { id: value.id };
  }
  if (method === 'PUT' && apkMatch && !apkMatch[2]) {
    const value = apkInput(body);
    const result = await query('UPDATE ft_apks SET nombre=?,categoria=?,version=?,descripcion=?,duracion_esperada_min=? WHERE id=? AND activo=1', [value.nombre,value.categoria,value.version,value.descripcion,value.duracionEsperadaMin,apkMatch[1]]);
    if (!result.affectedRows) throw new ApiError(404, 'El módulo no existe.');
    return { id: apkMatch[1], ...value };
  }
  if (method === 'DELETE' && apkMatch && !apkMatch[2]) {
    const result = await query('DELETE FROM ft_apks WHERE id=?', [apkMatch[1]]);
    if (!result.affectedRows) throw new ApiError(404, 'El módulo no existe.');
    return { eliminado: true };
  }
  if (method === 'POST' && route === '/sesiones') {
    const apkId = text(body.apkId, 'Módulo', 2, 60), estudianteId = text(body.estudianteId,'Estudiante',1,64), visor = text(body.visor,'Visor',2,40);
    const id = 'S-' + randomUUID();
    await transaction(async connection => {
      const [apk] = await get(connection,'SELECT id,duracion_esperada_min FROM ft_apks WHERE id=? AND activo=1 FOR UPDATE',[apkId]);
      if (!apk) throw new ApiError(404, 'El módulo no existe.');
      if (!(await get(connection,'SELECT id FROM ft_estudiantes WHERE id=? AND activo=1 FOR UPDATE',[estudianteId])).length) throw new ApiError(404, 'El estudiante no existe.');
      if (!(await get(connection,'SELECT id FROM ft_visores WHERE id=? AND activo=1',[visor])).length) throw new ApiError(400, 'Selecciona un visor registrado.');
      const templates = await get(connection,'SELECT id,nombre FROM ft_actividades_apk WHERE apk_id=? ORDER BY orden',[apkId]);
      const result = evaluateSession({duracionEsperadaMin:apk.duracion_esperada_min},templates,body);
      await insertSession(connection,{id,apkId,estudianteId,visor},result,user.id);
    });
    return findSession(id);
  }
  if (method === 'DELETE' && sessionMatch) {
    const result = await query('DELETE FROM ft_sesiones_vr WHERE id=?', [sessionMatch[1]]);
    if (!result.affectedRows) throw new ApiError(404, 'La sesión no existe.');
    return { eliminado: true };
  }
  throw new ApiError(404, 'La ruta no existe.');
}
export async function handle(method, path, headers = {}, body = {}, ip = 'unknown') {
  try {
    const data = await dispatch(method,path,headers,body,ip);
    const status = method === 'POST' && /^\/(?:api\/)?(?:estudiantes|apks|sesiones)$/.test(path.split('?')[0]) ? 201 : 200;
    return { status, body: envelope(status,data) };
  } catch (error) {
    const status = error instanceof ApiError ? error.status : ['ER_DUP_ENTRY'].includes(error.code) ? 409 : ['ER_ROW_IS_REFERENCED_2'].includes(error.code) ? 409 : 500;
    const message = error instanceof ApiError ? error.message : error.code === 'ER_DUP_ENTRY' ? 'El código o identificador ya está registrado.' : error.code === 'ER_ROW_IS_REFERENCED_2' ? 'Este registro tiene sesiones asociadas. Conserva su historial.' : 'No se pudo completar la operación. Revisa la conexión del servicio.';
    if (status === 500) console.error('FerreyTrack:', error.code || error.name || 'Error');
    return { status, body: envelope(status,null,message) };
  }
}
