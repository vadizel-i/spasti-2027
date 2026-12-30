// Простой сервер для проверки: node tests/serve.js 8080
const http = require('http'), fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const MT = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', mp4: 'video/mp4', webp: 'image/webp', woff2: 'font/woff2', png: 'image/png' };
module.exports = port => http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]), f = path.join(root, u.endsWith('/') ? u + 'index.html' : u); if (!f.startsWith(root) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
  const n = fs.statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, b = m && m[2] ? +m[2] : n - 1;
  r.writeHead(m ? 206 : 200, { 'content-type': MT[f.split('.').pop()] || 'text/plain', 'accept-ranges': 'bytes', 'content-length': b - a + 1, 'cache-control': 'no-store', ...(m ? { 'content-range': `bytes ${a}-${b}/${n}` } : {}) }); fs.createReadStream(f, { start: a, end: b }).pipe(r);
}).listen(port, '127.0.0.1');
if (require.main === module) { const p = +process.argv[2] || 8080; module.exports(p); console.log('http://localhost:' + p); }
