import { bootstrap, close } from './database.mjs';
try { console.log(await bootstrap()); }
catch (error) { console.error('Inicialización MySQL:',error.code || error.name); process.exitCode=1; }
finally { await close(); }
