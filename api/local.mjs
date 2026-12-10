import http from 'node:http';
import { handle, envelope } from './app.mjs';
const port = Number(process.env.PORT || 4201);
http.createServer(async (req,res) => {
  res.setHeader('Content-Type','application/json; charset=utf-8');
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Content-Type-Options','nosniff');
  let raw = '';
  for await (const chunk of req) { raw += chunk; if (Buffer.byteLength(raw,'utf8') > 1000000) { res.writeHead(413).end(JSON.stringify(envelope(413,null,'Solicitud demasiado grande.'))); return; } }
  let body;
  try { body = raw ? JSON.parse(raw) : {}; } catch {res.writeHead(400).end(JSON.stringify(envelope(400,null,'JSON no válido.')));return;}
  const result = await handle(req.method,req.url,req.headers,body,req.socket.remoteAddress);
  res.writeHead(result.status).end(JSON.stringify(result.body));
}).listen(port,'127.0.0.1',()=>console.log(`FerreyTrack API local: http://127.0.0.1:${port}/api/health`));
