# FerreyTrack CAT: análisis del avance y plan para AWS

Revisión realizada el **10 de diciembre de 2026**, hora de Lima. Proyecto de Roner: **panel de métricas de entrenamiento VR para capacitación técnica minera**.

**Actualización posterior a este análisis:** la integración ya se implementó y se desplegó en AWS. Consultar `README.md`, `infra/estado-aws.json` y las comprobaciones del servicio para conocer el estado final. El texto siguiente conserva el diagnóstico inicial previo al desarrollo.

## Estado al terminar esta revisión

El proyecto quedó levantado en **http://127.0.0.1:4200/**, con el panel abierto en el navegador. Compila en producción y sus 15 pruebas existentes pasan. Se comprobaron manualmente los principales flujos de navegación. Todavía funciona con datos simulados; no existe una API ni una base MySQL para este proyecto.

Roner confirmó para la siguiente etapa: **API y MySQL con datos de prueba**. La entrega no necesita recibir sesiones de una aplicación de Meta Quest/Unity. Los datos iniciales pueden representar prácticas VR, pero deben almacenarse y consultarse realmente en MySQL al completar la integración.

En esta revisión se preparó el entorno y se documentó el avance. Se conservaron la lógica y el diseño de la aplicación. Se añadieron este informe y `INICIAR_LOCAL.cmd`. No se crearon ni modificaron recursos de AWS.

## 1. Dónde está el proyecto editable

```text
C:\Users\roner\Desktop\WEB UPC\DESARROLLO_wEB\DESARROLLO_wEB\
  PROMT.txt                  Descripción original del frontend
  index.html                 Copia compilada para distribución
  main-3I3XTC4Q.js            Bundle compilado
  styles-FD73FGDK.css         Estilos compilados
  media/                     Fuentes y recursos de la distribución
  paws-smooth/               PROYECTO ANGULAR EDITABLE
    src/
    public/
    angular.json
    package.json
    package-lock.json
    dist/web-app/            Salida de la compilación
```

Los cambios deben realizarse en **`paws-smooth/src`**, no directamente en los archivos JavaScript compilados del directorio superior. `PROMT.txt` describe el encargo de la primera parte: frontend con datos mock. Es material de referencia del proyecto.

El nombre de carpeta `paws-smooth`, el nombre de paquete `web-app` y algunos archivos de tienda/carrito son restos de la estructura inicial. La aplicación que se ejecuta es FerreyTrack CAT. No se encontró un repositorio Git ni un archivo AGENTS.md dentro del árbol revisado del proyecto.

## 2. Entorno y arranque reproducible

Versiones observadas en las dependencias instaladas:

| Herramienta | Versión |
|---|---|
| Angular core | 22.2.5 |
| Angular CLI | 22.2.6 |
| TypeScript | 6.0.3 |
| Vitest | 5.1.0 |
| Node instalado globalmente | 24.12.0, insuficiente para este Angular |
| Node portátil preparado | **24.24.0** |

Angular 22 requiere Node `^22.22.3`, `^24.15.0` o `^26.0.0`; se verificó también el requisito en los paquetes instalados. [Compatibilidad oficial de Angular](https://angular.dev/reference/versions).

Se descargó Node desde **nodejs.org** y se verificó el SHA-256 del ZIP contra el archivo oficial de checksums. Se dejó en:

```text
C:\Users\roner\Desktop\WEB UPC\.tools\ferreytrack-runtime\node-v24.24.0-win-x64\node.exe
```

No se sustituyó el Node global de Windows ni se actualizaron las dependencias del proyecto. `node_modules` ya estaba disponible y permitió compilar y ejecutar las pruebas.

Para volver a iniciar cuando el servidor esté detenido, hacer doble clic en **`INICIAR_LOCAL.cmd`** y dejar su ventana abierta. También se puede ejecutar desde PowerShell situado en `paws-smooth`:

```powershell
.\INICIAR_LOCAL.cmd
```

Si el puerto 4200 ya está ocupado por este mismo proyecto, usar la instancia que está ejecutándose. No cerrar procesos de otros proyectos para liberar el puerto sin identificarlos.

Comandos de compilación y pruebas en este equipo:

```powershell
$ferreyNode = (Resolve-Path '..\..\..\.tools\ferreytrack-runtime\node-v24.24.0-win-x64\node.exe').Path
& $ferreyNode '.\node_modules\@angular\cli\bin\ng.js' build
& $ferreyNode '.\node_modules\@angular\cli\bin\ng.js' test --watch=false
```

En otro equipo se necesita instalar un Node compatible y ejecutar `npm.cmd ci` antes de `npm.cmd start`. Conservar `package-lock.json` para reproducir las dependencias. El comando global `npm.cmd start` en este equipo seguiría usando el Node global antiguo; el lanzador incluido resuelve esa diferencia.

El servidor de esta revisión se inició en segundo plano con Node portátil. Sus logs y metadatos están en `.tools/ferreytrack-run/`, bajo la raíz `WEB UPC`. Para detener esa instancia, identificar el PID del archivo `servidor.json` y comprobar que corresponde a este proyecto. El lanzador de doble clic se detiene con Ctrl+C.

## 3. Funcionalidad existente

| Ruta | Qué contiene |
|---|---|
| `/` | Presentación pública, identidad visual y acceso al panel |
| `/login` | Formulario docente y validación básica |
| `/panel/home` | Resumen, indicadores y conexiones recientes |
| `/panel/apks` | Catálogo de cuatro módulos y filtro por categoría |
| `/panel/apks/:id` | KPIs, conexiones, filtros y detalle de sesión |
| `/panel/estudiantes` | Estudiantes, búsqueda e historial individual |

La interfaz tiene estética industrial oscura, amarillo y verde, header, navegación por pestañas y footer. Se pueden conservar estos componentes durante la integración.

Los cuatro módulos son diagnóstico hidráulico, LOTO, troubleshooting eléctrico y mantenimiento preventivo. Existen seis estudiantes y doce sesiones detalladas, con actividades completadas, con error u omitidas, tiempos, avance, visor y diagnóstico.

El catálogo y el resumen muestran además acumulados fijos: **451 sesiones históricas** y **88 % de aprobación global**. Son valores de demostración, no una lectura de equipos o una base remota.

### Acceso actual

```text
Usuario demo: profesor
Contraseña demo: ferrey2026
```

Son credenciales del prototipo. `AuthService` compara ambos valores en el navegador y guarda `ferrey-auth=true` en `sessionStorage`. El guard revisa ese booleano para permitir `/panel`. Logout lo elimina.

El recorrido de login/logout funciona visualmente, pero el control sigue siendo local. Para AWS hay que reemplazarlo por validación en el servidor y proteger cada endpoint de datos.

## 4. Organización del código

| Archivo o carpeta | Responsabilidad |
|---|---|
| `src/main.ts` | Arranque de Angular |
| `src/app/app.config.ts` | Providers; actualmente router y listeners de errores |
| `src/app/app.routes.ts` | Rutas públicas y panel protegido |
| `src/app/services/auth.service.ts` | Login demo y estado de sesión |
| `src/app/guards/auth.guard.ts` | Redirección si no hay sesión demo |
| `src/app/services/telemetry-mock.service.ts` | Todos los datos de muestra y agregaciones actuales |
| `src/app/models/` | Contratos de APK, estudiante, sesión, actividad y resumen |
| `src/app/pages/home/` | Resumen de indicadores |
| `src/app/pages/tienda/` | Catálogo de APKs, pese a conservar el nombre tienda |
| `src/app/pages/apk-detalle/` | Conexiones, filtros y modal de actividades |
| `src/app/pages/estudiantes/` | Búsqueda e historial |
| `src/app/layout/` | Header, pestañas y footer del panel |
| `src/app/layout-pagina/`, `layoutPagina/` | Contenedor y elementos de las páginas públicas |

`TelemetryMockService` ofrece `getApks`, `getApk`, `getEstudiantes`, `getEstudiante`, `getSesiones`, `getSesionesPorEstudiante`, `getKpis` y `getResumen`. Es el punto principal para sustituir datos en memoria por respuestas de la API.

Las páginas consumen esos métodos síncronamente en sus constructores o inicializadores. Al pasar a HTTP deberán admitir cargas asíncronas, estados de carga, errores y resultados vacíos. `app.config.ts` todavía no registra `provideHttpClient`; tampoco hay interceptor, URL de API ni llamadas HTTP en el código revisado.

`catalogo.service.ts`, `carrito.service.ts`, `ui.service.ts`, los modelos producto/item-carrito y parte de `producto-arte` están vacíos. No aportan funcionalidad al panel actual. Su limpieza puede hacerse después, sin convertirlos en requisitos de la integración.

## 5. Validaciones realizadas el 10/12/2026

| Comprobación | Resultado |
|---|---|
| Compilación de producción | Aprobada; bundle inicial de unos 446 kB |
| Suite existente | 15 archivos y 15 pruebas aprobadas |
| Presentación y login docente | Funcionan |
| Panel resumen | Muestra 4 módulos, 451 sesiones, 6 estudiantes y 88 % |
| Filtro Mantenimiento | Reduce el catálogo a los dos módulos correspondientes |
| Detalle LOTO | Muestra tres sesiones y los KPIs calculados de la muestra |
| Búsqueda Jorge en sesiones | Deja un registro |
| Modal S-2411 | Muestra actividades y diagnóstico del alumno |
| Búsqueda Ana e historial | Muestra dos sesiones de Ana Torres |
| Logout y acceso directo a `/panel/home` | Redirige a login |
| Errores/warnings de consola en el recorrido observado | No registrados |

**Límite de las pruebas:** catorce de las quince pruebas existentes únicamente hacen `expect(true).toBe(true)`. La prueba restante monta la aplicación y comprueba la bienvenida. El resultado verde no acredita reglas de negocio, autorización de servidor ni conexión MySQL. La siguiente etapa necesita pruebas reales de la API y de sus permisos.

No se verificaron permisos ni recursos actuales de Learner Lab en esta revisión. La aplicación no está conectada al ejercicio anterior de gestión de tareas y no deben confundirse sus usuarios ni sus endpoints.

## 6. Aspectos que deben resolverse antes de la entrega final

1. **Autenticación real.** Quitar la comparación de contraseña del cliente y la bandera como prueba de identidad. Validar usuario, hash y sesión en la API; comprobar permisos en cada operación.
2. **Persistencia.** Crear el esquema MySQL e insertar las muestras mediante un seed repetible, sin duplicarlas al arrancar ni reiniciar datos de uso.
3. **Métricas coherentes.** El total histórico de cada APK es fijo, mientras duración, avance y aprobación del detalle se calculan con las doce sesiones disponibles. Por ejemplo, LOTO tiene 88 % en catálogo y 33 % en el detalle de tres sesiones. En AWS, usar el mismo conjunto de datos o declarar claramente el período de cada indicador.
4. **Reglas de desempeño.** El estado de sesión y el diagnóstico están escritos en las muestras. Deben definirse reglas comunes para avance, errores críticos y duración; el backend debe aplicarlas o validarlas.
5. **Duración por módulo.** La vista usa 30 minutos como umbral fijo de tiempo excesivo y 10 minutos para abandono. El modelo ya tiene duración esperada por APK; conviene usarla con una tolerancia acordada y separar abandono de una duración corta.
6. **Fechas y detalle consistentes.** Los ISO de muestra no incluyen zona horaria y los tiempos de actividades se asignan por patrón. Para la base, guardar instantes inequívocos y hacer coincidir duración, pasos ejecutados, porcentajes y estado final.
7. **Operaciones de mantenimiento.** Actualmente las pantallas son de consulta. Para completar un sistema con datos de prueba se propone administrar estudiantes y módulos, y registrar sesiones de prueba con su detalle. El alcance exacto de CRUD se ajustará a la consigna final del curso.
8. **Estado de conexión real.** “Visores conectados”, “Telemetría en vivo” y “Estado: conectado” son textos estáticos. El modo con datos de prueba debe indicarlo; una conexión correcta a la API no acredita visores reales conectados.

## 7. Arquitectura propuesta para la siguiente etapa

La propuesta se ajusta a la confirmación de Roner y al trabajo previo del curso:

```text
Angular FerreyTrack CAT
  -> HTTPS / API Gateway
  -> Lambda con autenticación, validaciones y reglas
  -> RDS MySQL con estudiantes, módulos y sesiones de prueba
```

API Gateway HTTP API puede integrar las solicitudes con Lambda y configurar CORS. Para el desarrollo local de este proyecto deberá permitirse **`http://127.0.0.1:4200`**, además de los orígenes que se decidan para la entrega. [Documentación de HTTP APIs](https://docs.aws.amazon.com/apigateway/latest/developerguide/http-api.html).

Lambda puede acceder a RDS desde la misma VPC. La conexión de base debe quedar en el backend, con validación TLS y reglas de red limitadas al acceso necesario. Angular solo recibe la URL HTTPS de API; no necesita credenciales de MySQL. [Documentación de Lambda y RDS](https://docs.aws.amazon.com/lambda/latest/dg/services-rds.html).

Para esta fase el frontend puede seguir local y demostrar acceso a AWS. Si la entrega requiere un enlace público, se puede publicar después el compilado en S3 con CloudFront y un origen privado mediante OAC, sujeto a las capacidades del Lab. [Control de acceso de CloudFront a S3](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html).

Antes de provisionar, revisar el inventario actual, presupuesto y permisos del Learner Lab. Los patrones de conexión del ejercicio anterior son aprovechables; los datos y contratos de FerreyTrack necesitan su propio esquema y configuración. No se presupone que la base o API anterior siga operativa.

### Modelo relacional inicial propuesto

| Tabla | Contenido |
|---|---|
| `usuarios` | Docente/instructor, usuario único, nombre, hash y estado |
| `sesiones_auth` | Sesiones de acceso y revocación si se usa el patrón JWT del curso |
| `estudiantes` | Código único, nombre y estado |
| `apks` | Nombre, categoría, versión y duración esperada |
| `visores` | Identificadores de los dispositivos representados en las muestras |
| `actividades_apk` | Pasos del módulo, orden y nombre |
| `sesiones_vr` | Estudiante, APK, visor, inicio/fin, avance, errores y desempeño |
| `sesion_actividades` | Resultado de cada paso, tiempo y detalle del fallo |

Los totales y promedios se calcularán a partir de sesiones persistidas. Conviene iniciar con las **doce sesiones detalladas** y sus seis estudiantes/cuatro módulos. Si se requiere un histórico de 451 sesiones, habrá que poblarlo con registros de prueba coherentes y documentados.

### Operaciones de API propuestas

| Método | Ruta orientativa | Función |
|---|---|---|
| GET | `/api/health` | Estado de API y conexión MySQL |
| POST | `/api/auth/login` | Validar el acceso docente |
| GET | `/api/auth/perfil` | Perfil de la sesión actual |
| POST | `/api/auth/logout` | Cerrar/revocar sesión |
| GET | `/api/resumen` | KPIs globales y conexiones recientes |
| GET | `/api/apks` | Catálogo con métricas coherentes |
| GET | `/api/apks/{id}` | Detalle del módulo |
| GET | `/api/apks/{id}/sesiones` | Conexiones con filtros y paginación |
| GET | `/api/sesiones/{id}` | Sesión y desglose de actividades |
| GET | `/api/estudiantes` | Estudiantes con agregados y búsqueda |
| GET | `/api/estudiantes/{id}/sesiones` | Historial individual |
| POST/PUT/DELETE | Recursos de estudiantes/módulos | Mantenimiento autorizado |
| POST | `/api/sesiones` | Registrar una sesión de prueba con sus actividades |

Estas rutas son una propuesta, no endpoints existentes. Si la consigna final mantiene el formato de nombres y envoltura del PDF Unidad03, adaptar ese contrato antes de implementar. Los datos publicados deben conservar las restricciones de identidad y relaciones de la base.

## 8. Orden para completar el trabajo

1. Confirmar el contrato final y usar este frontend como base de presentación.
2. Crear el esquema y el seed MySQL de prueba con relaciones y métricas consistentes.
3. Implementar la API y la autenticación, con pruebas de credenciales, sesión y operaciones protegidas.
4. Reemplazar `TelemetryMockService` y el login local por servicios HTTP; añadir carga, errores y configuración de API.
5. Añadir las pantallas de mantenimiento que exija la entrega y comprobar persistencia tras recargar.
6. Conectar el mismo código backend a AWS, revisar red/permisos/CORS y comprobar el health MySQL real.
7. Verificar el flujo completo: login, catálogo, filtros, detalle, historial, alta o edición y logout. Guardar evidencias con fecha actual.
8. Publicar el frontend o grabar una demostración solo si la entrega lo requiere.

La fase de levantamiento y comprensión ya está completada. El siguiente desarrollo puede concentrarse en la **API, el esquema MySQL y la sustitución de los mocks**, manteniendo la identidad visual de FerreyTrack CAT.
