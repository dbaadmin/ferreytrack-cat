# FerreyTrack CAT

Frontend académico del Grupo 4 para consultar métricas simuladas de entrenamiento VR.

## Ejecutar

Abrir esta carpeta en Visual Studio Code. En un terminar poner en funcionamiento el servidor:

```powershell
ng serve
```

Abrir http://localhost:4200.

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
