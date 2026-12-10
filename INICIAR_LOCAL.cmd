@echo off
setlocal
pushd "%~dp0"
set "FERREY_NODE=node"
for %%D in ("%~dp0" "%~dp0.." "%~dp0..\.." "%~dp0..\..\..") do if exist "%%~fD\.tools\ferreytrack-runtime\node-v24.24.0-win-x64\node.exe" set "FERREY_NODE=%%~fD\.tools\ferreytrack-runtime\node-v24.24.0-win-x64\node.exe"
if not exist "node_modules\@angular\cli\bin\ng.js" (
  echo Faltan las dependencias. Instala Node compatible y ejecuta npm.cmd ci en esta carpeta.
  popd
  exit /b 1
)
echo FerreyTrack CAT - http://127.0.0.1:4200
echo Para detener el servidor, presiona Ctrl+C.
"%FERREY_NODE%" "node_modules\@angular\cli\bin\ng.js" serve --host 127.0.0.1 --port 4200
set "FERREY_RESULT=%ERRORLEVEL%"
popd
exit /b %FERREY_RESULT%
