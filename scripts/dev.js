'use strict';
// Servidor local que imita as rotas do vercel.json. Uso: npm run dev
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const rotas = {
  '/': require('../api/app'),
  '/api/app': require('../api/app'),
  '/api/login': require('../api/login'),
  '/api/logout': require('../api/logout'),
};

const servidor = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  if (rotas[pathname]) return rotas[pathname](req, res);
  if (pathname === '/login' || pathname === '/login.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(fs.readFileSync(path.join(__dirname, '..', 'public', 'login.html')));
  }
  res.writeHead(404);
  res.end('404');
});

module.exports = servidor;
if (require.main === module) {
  const porta = Number(process.env.PORT) || 3000;
  servidor.listen(porta, '127.0.0.1', () => console.log(`http://localhost:${porta}`));
}
