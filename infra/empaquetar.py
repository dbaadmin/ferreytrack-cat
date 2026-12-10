"""Prepara el ZIP de Lambda sin incluir credenciales ni datos locales."""
from pathlib import Path
import zipfile

root = Path(__file__).resolve().parents[1]
backend = root / 'api'
if not (backend / 'node_modules/mysql2/package.json').is_file():
    raise SystemExit('Ejecuta npm.cmd ci --omit=dev dentro de api antes de empaquetar.')
output = root / 'infra' / 'ferreytrack-api.zip'
allowed = ['app.mjs','domain.mjs','database.mjs','lambda.mjs','schema.sql','seed.json','aws-rds-ca.pem','package.json']
with zipfile.ZipFile(output,'w',zipfile.ZIP_DEFLATED) as archive:
    for filename in allowed:
        archive.write(backend / filename, 'api/' + filename)
    for item in sorted((backend / 'node_modules').rglob('*')):
        if item.is_file() and '.bin' not in item.parts:
            archive.write(item,'api/node_modules/' + item.relative_to(backend / 'node_modules').as_posix())
with zipfile.ZipFile(output) as archive:
    assert archive.testzip() is None
print('Lambda preparada:',output)
print('Handler: api/lambda.handler. No se modificó AWS.')
