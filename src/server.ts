import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import {join} from 'node:path';
import {PAGE_PATHS} from './app/app.routes';

const browserDistFolder = join(import.meta.dirname, '../browser');

const app = express();
app.disable('x-powered-by');
// One proxy hop (Cloud Run / AI Studio) sits in front, so req.ip is the visitor's real address.
app.set('trust proxy', 1);
app.use(express.json({limit: '32kb'}));

// Angular only server-renders for hosts it trusts. APP_URL covers the deployed address,
// NG_ALLOWED_HOSTS (comma separated) covers any extra custom domains.
const rawAppUrl = process.env['APP_URL'];
const appUrl = rawAppUrl && URL.canParse(rawAppUrl) ? new URL(rawAppUrl) : null;
const allowedHosts = [
  'localhost',
  '127.0.0.1',
  ...(appUrl ? [appUrl.hostname] : []),
  ...(process.env['NG_ALLOWED_HOSTS'] ?? '')
    .split(',')
    .map((host) => host.trim())
    .filter(Boolean),
];

// Security headers (kept iframe-compatible for AI Studio preview)
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "img-src 'self' data: blob:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "script-src 'self' 'unsafe-inline'",
      "connect-src 'self'",
      "media-src 'self' data: blob:",
      "object-src 'none'",
      "base-uri 'self'",
    ].join('; '),
  );
  next();
});

// Lightweight in-memory rate limiter for contact submissions
const submissionLog = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 5;

function sanitizeText(raw: unknown, maxLength: number): string {
  if (typeof raw !== 'string') {
    return '';
  }
  let cleaned = '';
  for (const ch of raw) {
    const code = ch.charCodeAt(0);
    if (ch === '<' || ch === '>') {
      continue;
    }
    cleaned += code <= 31 || code === 127 ? ' ' : ch;
  }
  return cleaned.trim().slice(0, maxLength);
}

const VALID_SCOPES = new Set([
  'Interactive Website',
  'Brand & Motion System',
  'Hardware / Product UI',
  'Creative Direction',
]);

app.post('/api/contact', (req, res) => {
  const clientIp = req.ip ?? 'local';
  const now = Date.now();
  for (const [ip, stamps] of submissionLog) {
    if (stamps.every((ts) => now - ts >= RATE_WINDOW_MS)) submissionLog.delete(ip);
  }
  const recent = (submissionLog.get(clientIp) || []).filter((ts) => now - ts < RATE_WINDOW_MS);

  if (recent.length >= RATE_MAX_REQUESTS) {
    res.status(429).json({
      ok: false,
      error: 'Too many inquiries sent recently. Please wait a minute before trying again.',
    });
    return;
  }

  const name = sanitizeText(req.body?.name, 80);
  const email = sanitizeText(req.body?.email, 120);
  const scope = sanitizeText(req.body?.scope, 60);
  const timeline = sanitizeText(req.body?.timeline, 40);
  const message = sanitizeText(req.body?.message, 1500);

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  if (name.length < 2) {
    res.status(400).json({ok: false, error: 'Please enter your name (at least 2 characters).'});
    return;
  }
  if (!emailPattern.test(email)) {
    res.status(400).json({ok: false, error: 'Please provide a valid email address.'});
    return;
  }
  if (!VALID_SCOPES.has(scope)) {
    res.status(400).json({ok: false, error: 'Please choose a valid project scope.'});
    return;
  }
  if (message.length < 12) {
    res.status(400).json({ok: false, error: 'Please include a brief project note (at least 12 characters).'});
    return;
  }

  recent.push(now);
  submissionLog.set(clientIp, recent);

  const referenceCode = `TT-${now.toString(36).slice(-6).toUpperCase()}`;

  res.status(201).json({
    ok: true,
    reference: referenceCode,
    receivedAt: new Date(now).toISOString(),
    summary: {name, scope, timeline: timeline || 'Flexible'},
  });
});

function siteOrigin(req: express.Request): string {
  return appUrl?.origin ?? `${req.protocol}://${req.get('host')}`;
}

app.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(`User-agent: *\nAllow: /\n\nSitemap: ${siteOrigin(req)}/sitemap.xml\n`);
});

app.get('/sitemap.xml', (req, res) => {
  const origin = siteOrigin(req);
  const urls = PAGE_PATHS.map((path) => `  <url><loc>${origin}/${path}</loc></url>`).join('\n');
  res
    .type('application/xml')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    );
});

// Fingerprinted bundles never change; everything else is revalidated after a day.
app.use(
  express.static(browserDistFolder, {
    index: false,
    redirect: false,
    setHeaders: (res, path) => {
      const fingerprinted = /-[A-Z0-9]{8}\.(?:js|css|woff2?)$/.test(path);
      res.setHeader(
        'Cache-Control',
        fingerprinted ? 'public, max-age=31536000, immutable' : 'public, max-age=86400',
      );
    },
  }),
);

const angularApp = new AngularNodeAppEngine({allowedHosts});

app.use((req, res, next) => {
  // Pages differ by language, so shared caches must keep them apart.
  res.setHeader('Vary', 'Accept-Language, Cookie');
  res.setHeader('Cache-Control', 'no-cache');
  angularApp
    .handle(req, {origin: siteOrigin(req)})
    .then((response) => (response ? writeResponseToNodeResponse(response, res) : next()))
    .catch(next);
});

if (isMainModule(import.meta.url) || process.env['pm_id']) {
  const port = process.env['PORT'] || 4000;
  app.listen(port, (error) => {
    if (error) {
      throw error;
    }
    console.log(`Node Express server listening on http://localhost:${port}`);
  });
}

export const reqHandler = createNodeRequestHandler(app);
