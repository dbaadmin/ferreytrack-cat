// Prueba el servicio real y elimina únicamente los registros que esta ejecución crea.
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { setTimeout as pause } from 'node:timers/promises';
const root = new URL('../',import.meta.url);
const {apiUrl:api} = JSON.parse(await readFile(new URL('public/config.json',root),'utf8'));
if (!/^https:\/\/[a-z0-9]+\.execute-api\.us-east-1\.amazonaws\.com\/api$/.test(api)) throw new Error('Primero configura la URL real de la API de AWS.');
const checks = [];
const tokens = new Set();
let teacherToken, readerToken, studentId, apkId, sessionId, health, failure, cleanupFailure;
const runId = randomUUID().slice(0,8);
async function request(path,{method='GET',body,token}={}) {
  await pause(180);
  const response = await fetch(api+path,{method,signal:AbortSignal.timeout(35000),headers:{...(body?{'Content-Type':'application/json'}:{}),...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined});
  const result = await response.json();
  return {status:response.status,body:result};
}
function check(name,valid) { checks.push({name,passed:!!valid});assert.ok(valid,name);console.log('OK:',name); }
try {
  health = await request('/health');
  check('Health confirma AWS Lambda, MySQL y esquema ferreytrack',health.status===200&&health.body.data?.plataforma==='AWS Lambda'&&health.body.data?.baseDatos==='MySQL'&&health.body.data?.esquema==='ferreytrack');
  check('El panel rechaza solicitudes sin sesión',(await request('/panel')).status===401);
  check('Contraseña incorrecta rechazada',(await request('/auth/login',{method:'POST',body:{usuario:'profesor',contrasena:'incorrecta'}})).status===401);
  check('Una cadena SQL no evita la autenticación',(await request('/auth/login',{method:'POST',body:{usuario:"' OR 1=1 --",contrasena:'incorrecta'}})).status===401);
  const teacher=await request('/auth/login',{method:'POST',body:{usuario:'profesor',contrasena:'ferrey2026'}});
  teacherToken=teacher.body.data?.token;if(teacherToken)tokens.add(teacherToken);
  check('Login instructor devuelve a Roner',teacher.status===200&&teacher.body.data?.usuario?.nombre==='Roner'&&teacher.body.data?.usuario?.rol==='INSTRUCTOR');
  const profile=await request('/auth/perfil',{token:teacherToken});
  check('Perfil autenticado no expone el hash',profile.status===200&&profile.body.data?.nombre==='Roner'&&!Object.hasOwn(profile.body.data,'password_hash'));
  const tampered=teacherToken.slice(0,-10)+(teacherToken.at(-10)==='A'?'B':'A')+teacherToken.slice(-9);
  check('Un JWT manipulado es rechazado',(await request('/panel',{token:tampered})).status===401);
  const initial=await request('/panel',{token:teacherToken});
  check('Panel consulta catálogo, estudiantes y sesiones persistidas',initial.status===200&&initial.body.data.apks.length>=4&&initial.body.data.estudiantes.length>=6&&initial.body.data.sesiones.length>=12);
  const originalCount=initial.body.data.resumen.sesionesRegistradas;
  check('Catálogo y KPIs por módulo usan la misma aprobación',initial.body.data.apks.every(apk=>apk.tasaAprobacion===initial.body.data.kpis[apk.id].indiceAprobacion));
  const reader=await request('/auth/login',{method:'POST',body:{usuario:'consulta',contrasena:'consulta2026'}});
  readerToken=reader.body.data?.token;if(readerToken)tokens.add(readerToken);
  check('Login de solo consulta',reader.status===200&&reader.body.data?.usuario?.rol==='LECTOR');
  check('Lector puede consultar el panel',(await request('/panel',{token:readerToken})).status===200);
  check('Lector no puede crear estudiantes',(await request('/estudiantes',{method:'POST',token:readerToken,body:{nombre:'No crear',codigo:'NO-'+runId}})).status===403);
  const student=await request('/estudiantes',{method:'POST',token:teacherToken,body:{nombre:'Prueba de integración '+runId,codigo:'QA-'+runId}});
  studentId=student.body.data?.id;
  check('POST crea un estudiante en MySQL',student.status===201&&!!studentId);
  check('Un código de estudiante duplicado devuelve 409',(await request('/estudiantes',{method:'POST',token:teacherToken,body:{nombre:'Código duplicado',codigo:'QA-'+runId}})).status===409);
  check('PUT actualiza al estudiante',(await request('/estudiantes/'+studentId,{method:'PUT',token:teacherToken,body:{nombre:'Estudiante editado '+runId,codigo:'QA-'+runId}})).status===200);
  const savedStudent=await request('/estudiantes/'+studentId,{token:teacherToken});
  check('Una consulta nueva confirma la edición persistida',savedStudent.status===200&&savedStudent.body.data.nombre==='Estudiante editado '+runId);
  const module=await request('/apks',{method:'POST',token:teacherToken,body:{id:'qa-'+runId,nombre:'Módulo de validación '+runId,categoria:'Mantenimiento',version:'1.0.0',descripcion:'Muestra temporal para comprobar la integración de FerreyTrack.',duracionEsperadaMin:20,actividades:['Preparar el equipo','Realizar la inspección','Registrar el resultado']}});
  if(module.status===201)apkId=module.body.data?.id;
  check('POST crea un módulo con sus actividades',module.status===201&&!!apkId);
  const readModule=await request('/apks/'+apkId,{token:teacherToken});
  check('GET del módulo devuelve sus pasos y cero sesiones',readModule.status===200&&readModule.body.data.actividades.length===3&&readModule.body.data.totalSesiones===0);
  check('PUT actualiza la versión del módulo',(await request('/apks/'+apkId,{method:'PUT',token:teacherToken,body:{...readModule.body.data,version:'1.0.1'}})).status===200);
  const finish=new Date(),start=new Date(finish.getTime()-1200000);
  const recorded=await request('/sesiones',{method:'POST',token:teacherToken,body:{apkId,estudianteId:studentId,visor:initial.body.data.visores[0].id,inicio:start.toISOString(),fin:finish.toISOString(),avance:1,estado:'Requiere refuerzo',actividades:readModule.body.data.actividades.map(item=>({actividadId:item.id,estado:'Completada'}))}});
  sessionId=recorded.body.data?.id;
  check('POST registra una sesión y el servidor calcula 100% y Óptimo',recorded.status===201&&!!sessionId&&recorded.body.data.avance===100&&recorded.body.data.estado==='Óptimo');
  check('Los tiempos de las actividades suman la duración de sesión',recorded.body.data.actividades.reduce((sum,item)=>sum+item.tiempoSeg,0)===recorded.body.data.duracionSeg);
  const after=await request('/panel',{token:teacherToken});
  check('El resumen se actualiza desde MySQL',after.status===200&&after.body.data.resumen.sesionesRegistradas===originalCount+1&&after.body.data.kpis[apkId].totalSesiones===1&&after.body.data.kpis[apkId].indiceAprobacion===100);
  const history=await request('/estudiantes/'+studentId+'/sesiones',{token:teacherToken});
  check('El historial incluye la nueva sesión',history.status===200&&history.body.data.some(item=>item.id===sessionId));
  check('No se elimina un estudiante con historial',(await request('/estudiantes/'+studentId,{method:'DELETE',token:teacherToken})).status===409);
  check('No se elimina un módulo con historial',(await request('/apks/'+apkId,{method:'DELETE',token:teacherToken})).status===409);
  check('El lector no puede borrar sesiones',(await request('/sesiones/'+sessionId,{method:'DELETE',token:readerToken})).status===403);
  check('DELETE elimina la sesión temporal',(await request('/sesiones/'+sessionId,{method:'DELETE',token:teacherToken})).status===200);
  check('La sesión eliminada ya no se consulta',(await request('/sesiones/'+sessionId,{token:teacherToken})).status===404);sessionId=null;
  check('DELETE elimina el módulo temporal sin historial',(await request('/apks/'+apkId,{method:'DELETE',token:teacherToken})).status===200);apkId=null;
  check('DELETE elimina el estudiante temporal sin historial',(await request('/estudiantes/'+studentId,{method:'DELETE',token:teacherToken})).status===200);studentId=null;
  const finalPanel=await request('/panel',{token:teacherToken});
  check('Los datos previos conservan el total de sesiones',finalPanel.body.data.resumen.sesionesRegistradas===originalCount);
  await request('/auth/logout',{method:'POST',body:{},token:readerToken});
  check('Logout revoca la sesión del lector',(await request('/auth/perfil',{token:readerToken})).status===401);tokens.delete(readerToken);
  await request('/auth/logout',{method:'POST',body:{},token:teacherToken});
  check('Logout revoca la sesión del instructor',(await request('/auth/perfil',{token:teacherToken})).status===401);tokens.delete(teacherToken);
} catch(error) { failure=error instanceof assert.AssertionError?error.message:'No se completó una solicitud a la API.';console.error(failure);process.exitCode=1; }
finally {
  if(teacherToken)for(const [route,id] of [['/sesiones',sessionId],['/apks',apkId],['/estudiantes',studentId]])if(id){try{const response=await request(route+'/'+id,{method:'DELETE',token:teacherToken});if(![200,404].includes(response.status))cleanupFailure='No se completó la limpieza de registros de esta ejecución.';}catch{cleanupFailure='No se completó la limpieza de registros de esta ejecución.';}}
  for(const token of tokens){try{await request('/auth/logout',{method:'POST',body:{},token});}catch{cleanupFailure='No se pudo confirmar un cierre de sesión.';}}
  if(cleanupFailure){console.error(cleanupFailure);process.exitCode=1;}
  const report={verifiedAt:new Date().toISOString(),timeZone:'America/Lima',api,complete:!failure&&!cleanupFailure,health,checks,failure:failure||null,cleanupFailure:cleanupFailure||null};
  const destination=new URL('infra/Comprobaciones_AWS_'+Date.now()+'.json',root);
  await writeFile(destination,JSON.stringify(report,null,2));
  console.log('Informe sin tokens:',destination.pathname);console.log(checks.filter(item=>item.passed).length+' comprobaciones aprobadas.');
}
