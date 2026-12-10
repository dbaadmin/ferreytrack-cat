# FerreyTrack CAT · Angular, API y MySQL en AWS

Versión integrada el **10/12/2026**, hora de Lima. Panel académico para seguimiento de entrenamiento VR en minería, con datos de prueba persistidos.

La aplicación usa **Angular → API Gateway → AWS Lambda → Amazon RDS MySQL**. El frontend se ejecuta localmente; la autenticación, las consultas y el mantenimiento se resuelven en AWS. Los datos representan prácticas de ejemplo, sin una conexión a visores Meta Quest/Unity.

## Abrir la aplicación

El código **Angular está en la raíz de este repositorio**. `src/` contiene los componentes, páginas y servicios; `angular.json` configura el frontend. `api/` contiene el backend y `database/` el script MySQL.

Para obtener el proyecto desde GitHub:

```powershell
git clone https://github.com/dbaadmin/ferreytrack-cat.git
cd ferreytrack-cat
```

El repositorio es privado: cada integrante necesita acceso con su cuenta de GitHub. También se puede descargar desde **Code → Download ZIP**, extraerlo y abrir la carpeta que contiene `package.json`.

URL local: **http://127.0.0.1:4200/**.

Si el servidor está detenido, ejecutar `INICIAR_LOCAL.cmd` dentro de esta carpeta y dejar la ventana abierta. El lanzador utiliza el Node 24.24.0 portátil de `.tools/ferreytrack-runtime` en el equipo actual; en otro equipo usa el Node instalado.

| Cuenta de prueba | Usuario | Contraseña | Permisos |
|---|---|---|---|
| Roner | `profesor` | `ferrey2026` | Consultar y administrar |
| Consulta de demostración | `consulta` | `consulta2026` | Solo lectura |

Estas cuentas pertenecen a FerreyTrack. El acceso a AWS Academy utiliza la cuenta personal de estudiante; sus credenciales no forman parte del código.

Para preparar otro equipo, instalar Node compatible con Angular 22: Node **24.15 o superior de la rama 24**, por ejemplo 24.24.0. Desde esta carpeta:

```powershell
npm.cmd ci
npm.cmd start -- --host 127.0.0.1 --port 4200
```

No se necesita instalar MySQL en el equipo para utilizar el despliegue existente. La URL remota está en `public/config.json`. El laboratorio y RDS deben estar disponibles. Si se cambia esa URL, recargar el servidor de desarrollo o recompilar el paquete estático correspondiente.

## Funciones implementadas

- Inicio de sesión validado en el servidor con contraseña bcrypt y JWT de 30 minutos.
- Restauración de sesión consultando el perfil protegido; cierre de sesión que revoca el token en MySQL.
- Roles Instructor y Lector, comprobados también por la API.
- Resumen con métricas calculadas a partir de registros persistidos.
- Catálogo de módulos, filtros, creación y edición de módulos y actividades iniciales.
- Registro, edición y búsqueda de estudiantes; historial de sus sesiones.
- Registro de sesiones de prueba, resultados por actividad, errores leves/críticos, tiempo y diagnóstico.
- Eliminación de estudiantes y módulos sin historial; los registros con sesiones asociadas se protegen mediante claves foráneas.
- Estados de carga, mensajes del servicio y recuperación ante problemas de conexión.

La instalación inicial contiene **4 módulos, 6 estudiantes y 12 sesiones**. El antiguo total fijo de 451 sesiones se sustituyó por el número real de filas guardadas. Al registrar más sesiones, los indicadores cambian y se conservan después de recargar.

## Recorrido para demostrarlo

1. Iniciar sesión como `profesor` y observar el nombre Roner y los indicadores.
2. Abrir Mis APKs, filtrar por categoría y consultar el detalle de un módulo.
3. Abrir una sesión y revisar actividades, tiempos y diagnóstico.
4. En Estudiantes, crear un alumno con código nuevo, editarlo y recargar para comprobar persistencia.
5. Crear un módulo nuevo con sus actividades y registrar una sesión para el alumno.
6. Comprobar el nuevo registro y la actualización de los indicadores.
7. Cerrar sesión y entrar con `consulta`: las acciones de edición desaparecen y la API rechaza escrituras con 403.
8. Cerrar sesión. Un token revocado devuelve 401.

## AWS desplegado

| Elemento | Valor |
|---|---|
| Cuenta / región | `663911684754` / `us-east-1` |
| API base | `https://kj1t7wunv8.execute-api.us-east-1.amazonaws.com/api` |
| API Gateway HTTP API | `kj1t7wunv8`, nombre `ferreytrack-api` |
| Lambda | `ferreytrack-api`, Node.js 22, handler `api/lambda.handler` |
| Memoria / timeout | 1024 MB / 30 segundos |
| Rol | `LabRole` |
| Instancia RDS reutilizada | `upc-auth-s5`, MySQL 8.4.11, privada |
| Esquema propio | `ferreytrack` |
| Usuario de aplicación | `ferreytrack_app`, permisos SELECT/INSERT/UPDATE/DELETE en su esquema |
| SG Lambda | `sg-01f882b9afddb00cb` |
| SG MySQL | `sg-0fc3adcdaa7b60936` |

Se reutilizó la instancia RDS del laboratorio. FerreyTrack tiene su propio esquema, usuario, Lambda y API. Los datos y funciones de los ejercicios anteriores se conservaron. MySQL permanece privado, con acceso TCP 3306 desde la Lambda; el frontend utiliza HTTPS.

Las credenciales de conexión y el secreto JWT están únicamente en la configuración del servidor. Durante la preparación se usó temporalmente el acceso administrativo para crear tablas y dar permisos al usuario de aplicación; la Lambda quedó configurada con el usuario limitado. El certificado público de RDS está en `api/aws-rds-ca.pem`.

CORS permite `http://127.0.0.1:4200` y `http://localhost:4200`. Si se publica el frontend en otro dominio, agregar ese origen tanto en API Gateway como en `ALLOWED_ORIGINS`. No es necesario hacer pública la base.

## Verificación y evidencias

Se aprobaron **33 comprobaciones reales contra AWS/MySQL**: salud, credenciales incorrectas, rechazo sin sesión y de JWT manipulado, perfil sin hash, permisos de lectura, CRUD, persistencia, consistencia de métricas, claves foráneas y revocación de ambos usuarios. El script crea registros temporales y los elimina al finalizar.

```powershell
node .\infra\comprobar-api.mjs
```

Los informes con fecha están en `infra/Comprobaciones_AWS_*.json`. `infra/Comprobaciones_navegador.json` documenta la revisión visual de formularios, persistencia al recargar, sesión con fallo crítico y rol lector. Los registros creados durante esa validación se limpiaron; los doce ejemplos iniciales se conservaron.

El frontend tiene 22 pruebas existentes y nuevas aprobadas; 14 pertenecen a la plantilla inicial y solo contienen una aserción trivial. Las pruebas añadidas comprueban la autenticación con el servidor, el rechazo de la antigua bandera de sesión, la restauración de permisos y los errores de carga sin datos ficticios. La API tiene **10 pruebas de reglas y validaciones** adicionales.

```powershell
npm.cmd test -- --watch=false
node --test .\api\tests\domain.test.mjs
npm.cmd run build
```

En este equipo el Node global antiguo no sirve para Angular 22. Para estos comandos, usar el Node portátil mediante `& $ferreyNode .\node_modules\@angular\cli\bin\ng.js ...`, como se documenta en el análisis previo, o instalar una versión compatible.

## Código y base de datos

| Carpeta | Contenido |
|---|---|
| `src/` | Angular, rutas, sesión, interceptor y formularios |
| `public/config.json` | URL pública de la API |
| `api/` | Backend Node.js, adaptador Lambda, esquema y seed |
| `api/tests/` | Reglas de sesiones, fechas y validación |
| `database/ferreytrack.sql` | Instalación SQL con tablas y las muestras académicas |
| `infra/` | Empaquetado, comprobaciones y estado AWS sin secretos |
| `docs/informe/` | Aportes editables al informe: objetivo individual de Roner, arquitectura, modelo de datos y backend |

### Material para el informe

- [Documento editable con los cuatro apartados](docs/informe/Aportes_Informe_FerreyTrack.docx).
- [Arquitectura desplegada](docs/informe/Diagramas/Arquitectura_AWS.svg).
- [Modelo de datos](docs/informe/Diagramas/Modelo_de_datos.svg).
- [Texto para integrar al informe](docs/informe/Texto_para_integrar_al_informe.txt).

El objetivo individual corresponde a **Roner Ruiz Rimachi** y es una propuesta que debe ajustarse al código SO de la rúbrica y a su participación real. Los diagramas también se incluyen en PNG y DOT. Las evidencias de funcionamiento están en `infra/Comprobaciones_AWS.json` y `infra/Comprobaciones_navegador.json`.

Tablas: `ft_usuarios`, `ft_sesiones_auth`, `ft_estudiantes`, `ft_apks`, `ft_actividades_apk`, `ft_visores`, `ft_sesiones_vr`, `ft_sesion_actividades`. Las sesiones y sus actividades se insertan en una transacción. La inicialización utiliza identificadores estables y no reemplaza los datos existentes.

Para una instalación MySQL propia, importar `database/ferreytrack.sql` con un usuario administrador. Después configurar un usuario de aplicación limitado a ese esquema y preparar `api/.env` a partir de `.env.example` con sus valores. Usar TLS para RDS; `DB_SSL=false` del ejemplo se reserva al servidor local de desarrollo.

```powershell
cd .\api
npm.cmd ci --omit=dev
npm.cmd start
```

La API local escucha en 127.0.0.1:4201 y requiere MySQL real; no tiene un reemplazo SQLite. Para usarla desde Angular, configurar `apiUrl` como `/api`; `proxy.conf.json` la envía al puerto 4201. Esa instalación local no se utilizó como evidencia del despliegue AWS.

## Contrato de API

Prefijo común `/api`. Respuestas con `statusCode`, `statusMessage`, `data`, `isSucess`, `id`, `error`; se conserva la escritura `isSucess` utilizada en el material de Unidad03.

| Método | Ruta | Acceso |
|---|---|---|
| GET | `/health` | Público; confirma conexión MySQL |
| POST | `/auth/login` | Público; `{usuario,contrasena}` |
| GET | `/auth/perfil` | Sesión vigente |
| POST | `/auth/logout` | Sesión vigente |
| GET | `/panel`, `/resumen`, `/apks`, `/estudiantes`, `/visores`, `/sesiones` | Instructor/Lector |
| GET | `/apks/{id}`, `/apks/{id}/kpis`, `/apks/{id}/sesiones` | Instructor/Lector |
| GET | `/estudiantes/{id}`, `/estudiantes/{id}/sesiones` | Instructor/Lector |
| GET | `/sesiones/{id}` | Instructor/Lector |
| POST | `/apks`, `/estudiantes`, `/sesiones` | Instructor |
| PUT | `/apks/{id}`, `/estudiantes/{id}` | Instructor |
| DELETE | `/apks/{id}`, `/estudiantes/{id}`, `/sesiones/{id}` | Instructor |

La pantalla mantiene una consulta agregada `/panel` para cargar el conjunto del curso con una solicitud. Las métricas corresponden al historial completo; la lista de conexiones incluye las últimas 500 sesiones. Para volúmenes mayores se necesitaría paginar el historial y los filtros desde la API.

Los historiales de sesiones no se editan desde el panel: se registran resultados de prueba y se consultan. La API permite eliminar una sesión de prueba con permiso de instructor; las operaciones de mantenimiento visibles son las de módulos y estudiantes.

## Reglas de métricas

- Avance: actividades realizadas, incluidas las ejecutadas con error, sobre el total del módulo.
- Un fallo crítico siempre produce “Requiere refuerzo”.
- “Óptimo”: avance de al menos 90 %, hasta dos errores leves, sin fallos críticos y duración entre el 50 % y el 150 % de la esperada.
- Una práctica incompleta con duración inferior al 50 % se considera abandono.
- El tiempo total se distribuye entre las actividades realizadas; las omitidas reciben cero segundos. Es una distribución para datos de prueba, no medición de un visor.
- La aprobación global es el porcentaje de sesiones “Óptimo” sobre todas las sesiones; el catálogo y el detalle usan los mismos agregados por módulo.
- Fechas almacenadas en UTC y presentadas en la hora local del navegador.

## Empaquetar o actualizar Lambda

```powershell
cd .\api
npm.cmd ci --omit=dev
cd ..
python .\infra\empaquetar.py
```

Genera `infra/ferreytrack-api.zip`. Cargarlo en **ferreytrack-api**, manteniendo handler, rol, VPC, subredes, SG, memoria y variables de entorno existentes. Las dependencias quedan dentro de `api/node_modules` en el ZIP.

La inicialización por `{ "action":"inicializar" }` es una invocación administrativa de Lambda mediante IAM; no es una ruta HTTP. No ejecutarla con el usuario limitado para desplegar un cambio de código. La base ya está preparada y el funcionamiento ordinario no realiza operaciones DDL.

El presupuesto y el tiempo de Learner Lab siguen aplicando. La instancia RDS es compartida por ejercicios: detenerla afecta a las aplicaciones que la utilizan. Antes de la presentación, activar el Lab y comprobar el health. Este documento y `infra/estado-aws.json` describen el despliegue del 10/12; el análisis inicial conserva el estado anterior como referencia.
