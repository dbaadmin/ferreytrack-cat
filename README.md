# FerreyTrack CAT

Frontend académico del Grupo 4 para consultar métricas simuladas de entrenamiento VR.

## Ejecutar

Abrir esta carpeta en Visual Studio Code. En un terminar poner en funcionamiento el servidor:

```powershell
ng serve
```

Abrir http://localhost:4200. Para usar otro puerto: npm.cmd start -- --port 4204.
Compilar: npm.cmd run build. Ejecutar pruebas: npm.cmd test.

Las versiones de Angular y TypeScript están declaradas en package.json.
El proyecto conserva el nombre interno web-app; la carpeta y el repositorio se llaman ferreytrack-cat.

## Demostración

Usuario de prueba: profesor
Contraseña de prueba: ferrey2026

El acceso se simula en el frontend con sessionStorage.
Las métricas se obtienen de TelemetryMockService y no corresponden a conexiones reales de visores.

## Estructura

- src/app/layout-pagina: presentación pública y acceso.
- src/app/layout: estructura común del panel con router-outlet.
- src/app/pages: presentación, login, resumen, catálogo, detalle de APK y estudiantes.
- src/app/models: interfaces TypeScript.
- src/app/services: servicios de datos y sesión.
- src/app/guards: control de navegación hacia el panel.

## Colaboración

Este repositorio parte del proyecto compartido por el equipo.
El primer commit corresponde a su importación y no atribuye la autoría individual de cada archivo.
Cada integrante debe registrar sus cambios posteriores con su propia identidad Git.

node_modules, dist y la caché de Angular están excluidos mediante .gitignore.
