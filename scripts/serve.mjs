import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';

const host = '127.0.0.1';
const port = 8080;
const files = new Map([
  ['/', ['../dev/index.html', 'text/html; charset=utf-8']],
  ['/install.js', ['../dev/install.js', 'text/javascript; charset=utf-8']],
  ['/snap.manifest.json', ['../snap.manifest.json', 'application/json; charset=utf-8']],
  ['/dist/bundle.js', ['../dist/bundle.js', 'text/javascript; charset=utf-8']],
  ['/images/helyx-names-icon.svg', ['../images/helyx-names-icon.svg', 'image/svg+xml']],
]);

const server = createServer(async (request, response) => {
  const path = request.url?.split('?', 1)[0];
  const file = files.get(path);
  if (request.headers.host !== `${host}:${port}` || !file || request.method !== 'GET') {
    response.writeHead(404).end();
    return;
  }

  try {
    const [source, type] = file;
    const body = await readFile(new URL(source, import.meta.url));
    const headers = {
      'Content-Type': type,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'none'; script-src 'self'; base-uri 'none'; frame-ancestors 'none'",
    };
    if (path === '/snap.manifest.json' || path === '/dist/bundle.js' || path === '/images/helyx-names-icon.svg') {
      headers['Access-Control-Allow-Origin'] = '*';
    }
    response.writeHead(200, headers).end(body);
  } catch {
    response.writeHead(404).end();
  }
});

server.listen(port, host, () => {
  console.info(`Flask installer available at http://${host}:${port}/`);
});
