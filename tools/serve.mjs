// Local preview for the application files only. No directory listing or build step.
import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { extname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = await realpath(fileURLToPath(new URL('../', import.meta.url)));
const mime = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.webp', 'image/webp'],
]);
const port = Number(process.env.PORT || 8127);
const host = '127.0.0.1';
const allowed = /^\/(?:index\.html|src\/platform-demo\.html|style\.css|vendor\/three\.module\.min\.js|src\/(?:look\/|runtime\/)?[a-z0-9-]+\.js|finish\/[a-z0-9-]+\.webp)$/;

createServer(async (req, res) => {
  const send = (status, body) => res.writeHead(status).end(body);
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405);
  const path = req.url.split('?')[0];
  const asset = path === '/' ? '/index.html' : path;
  if (!allowed.test(asset)) return send(404);
  try {
    const file = await realpath(join(root, asset));
    if (!file.startsWith(root + sep)) return send(403);
    const bytes = await readFile(file);
    res.setHeader('Content-Type', mime.get(extname(asset)));
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Content-Length', bytes.length);
    send(200, req.method === 'HEAD' ? undefined : bytes);
  } catch (err) {
    if (err.code === 'ENOENT') return send(404);
    console.error(err);
    send(500);
  }
}).listen(port, host, () => console.log(`Aeternum · http://${host}:${port}/`));
