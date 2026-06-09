import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, 'client', 'dist');
const port = Number(process.env.CLIENT_PORT || 5173);
const backend = process.env.API_BACKEND || 'http://127.0.0.1:8787';

const types = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.svg', 'image/svg+xml'],
]);

function proxy(req, res) {
  const target = new URL(req.url, backend);
  const upstream = http.request(target, { method: req.method, headers: { ...req.headers, host: target.host } }, (up) => {
    res.writeHead(up.statusCode || 502, up.headers);
    up.pipe(res);
  });
  upstream.on('error', (err) => {
    res.writeHead(502, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ error: 'backend_unreachable', backend, detail: err.message }));
  });
  req.pipe(upstream);
}

const server = http.createServer(async (req, res) => {
  if (req.url && req.url.startsWith('/api/')) return proxy(req, res);
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  let file = path.join(dist, urlPath === '/' ? 'index.html' : urlPath);
  if (!file.startsWith(dist)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  try {
    const s = await stat(file);
    if (s.isDirectory()) file = path.join(file, 'index.html');
    res.writeHead(200, { 'content-type': types.get(path.extname(file)) || 'application/octet-stream' });
    createReadStream(file).pipe(res);
  } catch {
    const index = await readFile(path.join(dist, 'index.html'));
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    res.end(index);
  }
});
server.listen(port, '127.0.0.1', () => console.log('Periscope client: http://127.0.0.1:' + port + ' -> API ' + backend));
