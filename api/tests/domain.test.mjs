import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateSession, apkInput, studentInput } from '../domain.mjs';

const apk = {duracionEsperadaMin:20};
const steps = Array.from({length:10},(_,index)=>({id:'p'+index,nombre:'Paso '+index}));
const input = overrides => ({inicio:'2026-12-10T10:00:00-05:00',fin:'2026-12-10T10:20:00-05:00',actividades:steps.map(item=>({actividadId:item.id,estado:'Completada'})),...overrides});
test('una sesión completa calcula avance, tiempo UTC y suma exacta de tiempos',()=>{
  const result=evaluateSession(apk,steps,input());
  assert.equal(result.avance,100);assert.equal(result.estado,'Óptimo');assert.equal(result.inicio,'2026-12-10 15:00:00');
  assert.equal(result.actividades.reduce((sum,item)=>sum+item.tiempoSeg,0),result.duracionSeg);
});
test('un fallo crítico prevalece sobre el estado o avance enviados por el cliente',()=>{
  const body=input({estado:'Óptimo',avance:100});body.actividades[0]={actividadId:'p0',estado:'Con error',tipoFallo:'critico',detalleFallo:'No verificó energía residual.'};
  const result=evaluateSession(apk,steps,body);assert.equal(result.estado,'Requiere refuerzo');assert.equal(result.fallosCriticos,1);assert.equal(result.erroresLeves,0);
});
test('las omitidas reducen avance y no reciben tiempo',()=>{
  const body=input();body.actividades[9].estado='Omitida';
  const result=evaluateSession(apk,steps,body);assert.equal(result.avance,90);assert.equal(result.actividades[9].tiempoSeg,0);assert.equal(result.actividadesRealizadas,9);
});
test('el tiempo excesivo depende de la duración esperada del módulo',()=>{
  const body=input({fin:'2026-12-10T10:35:00-05:00'});
  assert.equal(evaluateSession({duracionEsperadaMin:20},steps,body).tiempoExcesivo,true);
  assert.equal(evaluateSession({duracionEsperadaMin:30},steps,body).tiempoExcesivo,false);
});
test('el abandono requiere sesión corta e incompleta',()=>{
  const body=input({fin:'2026-12-10T10:05:00-05:00'});body.actividades.slice(3).forEach(item=>item.estado='Omitida');
  const result=evaluateSession(apk,steps,body);assert.equal(result.abandono,true);assert.equal(result.estado,'Requiere refuerzo');
});
test('una sesión completa demasiado corta requiere revisar su duración',()=>{
  const result=evaluateSession(apk,steps,input({fin:'2026-12-10T10:01:00-05:00'}));
  assert.equal(result.avance,100);assert.equal(result.abandono,false);assert.equal(result.estado,'En progreso');
});
test('la duración coincide con las fechas guardadas a precisión de segundos',()=>{
  const result=evaluateSession(apk,steps,input({inicio:'2026-12-10T10:00:00.800-05:00',fin:'2026-12-10T10:20:00.200-05:00'}));
  assert.equal(Date.parse(result.fin.replace(' ','T')+'Z')-Date.parse(result.inicio.replace(' ','T')+'Z'),result.duracionSeg*1000);
});
test('rechaza fechas ambiguas, fin anterior y pasos ajenos o duplicados',()=>{
  assert.throws(()=>evaluateSession(apk,steps,input({inicio:'2026-12-10T10:00:00'})),error=>error.status===400);
  assert.throws(()=>evaluateSession(apk,steps,input({fin:'2026-12-10T09:00:00-05:00'})),error=>error.status===400);
  const body=input();body.actividades[0].actividadId='otro-modulo';assert.throws(()=>evaluateSession(apk,steps,body),error=>error.status===400);
  body.actividades[0].actividadId='p1';assert.throws(()=>evaluateSession(apk,steps,body),error=>error.status===400);
});
test('rechaza sesiones vacías y errores sin descripción',()=>{
  const body=input();body.actividades.forEach(item=>item.estado='Omitida');assert.throws(()=>evaluateSession(apk,steps,body),error=>error.status===400);
  body.actividades[0].estado='Con error';assert.throws(()=>evaluateSession(apk,steps,body),error=>error.status===400);
});
test('el contrato de mantenimiento valida códigos, categorías y pasos repetidos',()=>{
  assert.deepEqual(studentInput({nombre:' Ana Torres ',codigo:'AT-01'}),{nombre:'Ana Torres',codigo:'AT-01'});
  assert.throws(()=>studentInput({nombre:'A',codigo:'AT'}),error=>error.status===400);
  const body={id:'nuevo-modulo',nombre:'Módulo de prueba',categoria:'Mantenimiento',version:'1.0',descripcion:'Procedimiento de prueba',duracionEsperadaMin:20,actividades:['Primer paso','primer paso']};
  assert.throws(()=>apkInput(body,true),error=>error.status===400);
  assert.throws(()=>apkInput({...body,id:'../no'},true),error=>error.status===400);
});
