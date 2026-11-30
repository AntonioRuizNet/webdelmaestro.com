import { spawn } from 'child_process';

const MAX_BYTES = 30 * 1024 * 1024;

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).end();
  const id = req.query.id;
  if (typeof id !== 'string' || !/^[a-f0-9-]{36}\.pdf$/i.test(id)) return res.status(400).end();
  try {
    const response = await fetch(`https://adminpanel.antonioruiz.net/api/media/${id}`, { signal: AbortSignal.timeout(15000), redirect: 'error' });
    const length = Number(response.headers.get('content-length'));
    if (!response.ok || !response.body || length > MAX_BYTES || !response.headers.get('content-type')?.toLowerCase().includes('application/pdf')) return res.status(404).end();
    const reader = response.body.getReader();
    const chunks = []; let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > MAX_BYTES) { await reader.cancel(); return res.status(413).end(); }
      chunks.push(Buffer.from(value));
    }
    const image = await new Promise((resolve, reject) => {
      const proc = spawn('pdftoppm', ['-f', '1', '-l', '1', '-singlefile', '-scale-to', '600', '-png', '-'], { stdio: ['pipe', 'pipe', 'ignore'] });
      const output = []; let bytes = 0;
      const timeout = setTimeout(() => { proc.kill(); reject(new Error('timeout')); }, 15000);
      proc.stdout.on('data', chunk => { bytes += chunk.length; if (bytes > 8 * 1024 * 1024) proc.kill(); else output.push(chunk); });
      proc.on('error', error => { clearTimeout(timeout); reject(error); });
      proc.on('close', code => { clearTimeout(timeout); code === 0 && output.length ? resolve(Buffer.concat(output)) : reject(new Error('render failed')); });
      proc.stdin.on('error', () => {});
      proc.stdin.end(Buffer.concat(chunks));
    });
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    return res.status(200).send(image);
  } catch { return res.status(502).end(); }
}

