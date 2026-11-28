import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, statSync, createReadStream, readFileSync } from 'node:fs';
import { createServer } from 'node:https';
import { extname, isAbsolute, join, normalize, relative as pathRelative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist', import.meta.url));
const certificateDirectory = fileURLToPath(new URL('../.e2e-cert', import.meta.url));
const keyPath = join(certificateDirectory, 'key.pem');
const certificatePath = join(certificateDirectory, 'cert.pem');
const port = Number(process.env.CIRN_E2E_PORT ?? 4173);

if (!existsSync(certificateDirectory)) mkdirSync(certificateDirectory, { recursive: true });
if (!existsSync(keyPath) || !existsSync(certificatePath)) {
  execFileSync('openssl', [
    'req', '-x509', '-newkey', 'rsa:2048', '-nodes',
    '-keyout', keyPath,
    '-out', certificatePath,
    '-days', '2',
    '-subj', '/CN=localhost',
    '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1'
  ], { stdio: 'ignore' });
}

const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function safePath(pathname: string): string {
  const decoded = decodeURIComponent(pathname);
  let relative = normalize(decoded);
  while (relative.startsWith('/') || relative.charCodeAt(0) === 92) relative = relative.slice(1);
  const path = join(root, relative === '.' ? 'index.html' : relative);
  const outside = pathRelative(root, path);
  if (outside === '..' || outside.startsWith(`..${sep}`) || isAbsolute(outside)) throw new Error('Invalid request path');
  return path;
}

const server = createServer({ key: readFileSync(keyPath), cert: readFileSync(certificatePath) }, (request, response) => {
  try {
    const url = new URL(request.url ?? '/', 'https://localhost');
    let path = safePath(url.pathname);
    if (!existsSync(path) || statSync(path).isDirectory()) path = join(root, 'index.html');
    response.writeHead(200, {
      'content-type': contentTypes[extname(path)] ?? 'application/octet-stream',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff'
    });
    createReadStream(path).pipe(response);
  } catch {
    response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Bad request');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`CIRN HTTPS e2e server listening at https://127.0.0.1:${port}`);
});
