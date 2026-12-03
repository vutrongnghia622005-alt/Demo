import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const frontend = path.join(root, 'frontend');
const results = path.join(root, 'backend', 'data', 'results.json');
const port = Number(process.env.PORT || 8765);
const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.json': 'application/json' };

createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }

  let file;
  if (pathname === '/api/results') file = results;
  else if (pathname === '/' || pathname === '/index.html') file = path.join(frontend, 'index.html');
  else if (pathname === '/app.js' || pathname === '/style.css') file = path.join(frontend, pathname);
  else if (/^\/assets\/[A-Za-z0-9_-]+\.png$/.test(pathname)) file = path.join(frontend, pathname);
  else {
    response.writeHead(404).end('Not found');
    return;
  }

  try {
    const info = await stat(file);
    response.writeHead(200, {
      'Content-Type': path.extname(file) === '.png' ? 'image/png' : `${types[path.extname(file)]}; charset=utf-8`,
      'Content-Length': info.size,
    });
    if (request.method === 'HEAD') response.end();
    else createReadStream(file).pipe(response);
  } catch {
    response.writeHead(404).end('Not found');
  }
}).listen(port, '127.0.0.1', () => {
  console.log(`CXR Explorer: http://localhost:${port}`);
});
