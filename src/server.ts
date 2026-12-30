import {
  AngularNodeAppEngine,
  createNodeRequestHandler,
  isMainModule,
  writeResponseToNodeResponse,
} from '@angular/ssr/node';
import express from 'express';
import {randomBytes} from 'node:crypto';
import {join} from 'node:path';
import {PAGE_PATHS} from './app/app.routes';
import {ContactResponse, EMAIL_PATTERN, LIMITS, SCOPES, TIMELINES} from './app/data/contact';
import {lanAddresses} from './lan';
import {remoteRelay} from './remote-relay';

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
// Without a deployed address this runs on somebody's own computer, and a phone nearby may open it.
const nearby = appUrl ? [] : lanAddresses();
const allowedHosts = [
  'localhost',
  '127.0.0.1',
  ...(appUrl ? [appUrl.hostname] : []),
  ...nearby,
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
      "style-src 'self' 'unsafe-inline'",
      "font-src 'self'",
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

app.post('/api/contact', async (req, res) => {
  const now = Date.now();
  for (const [ip, stamps] of submissionLog) {
    if (stamps.every((ts) => now - ts >= RATE_WINDOW_MS)) submissionLog.delete(ip);
  }
  const clientIp = req.ip ?? 'local';
  const recent = (submissionLog.get(clientIp) ?? []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (recent.length >= RATE_MAX_REQUESTS) {
    res.status(429).json({error: 'rate-limited'});
    return;
  }

  const name = sanitizeText(req.body?.name, LIMITS.name);
  const email = sanitizeText(req.body?.email, LIMITS.email);
  const message = sanitizeText(req.body?.message, LIMITS.message);
  const {scope, timeline} = req.body ?? {};
  if (
    name.length < LIMITS.nameMin ||
    !EMAIL_PATTERN.test(email) ||
    message.length < LIMITS.messageMin ||
    !SCOPES.includes(scope) ||
    !TIMELINES.includes(timeline)
  ) {
    res.status(400).json({error: 'invalid'});
    return;
  }

  submissionLog.set(clientIp, [...recent, now]);

  // Never confirm a message that nobody will receive.
  const webhook = process.env['CONTACT_WEBHOOK_URL'];
  if (!webhook) {
    res.status(503).json({error: 'not-configured'});
    return;
  }

  const reference = `TT-${randomBytes(4).toString('hex').toUpperCase()}`;
  try {
    const delivery = await fetch(webhook, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({reference, receivedAt: new Date(now).toISOString(), name, email, scope, timeline, message}),
      signal: AbortSignal.timeout(8000),
    });
    if (!delivery.ok) throw new Error(`Webhook answered ${delivery.status}`);
    res.status(201).json({reference} satisfies ContactResponse);
  } catch (error) {
    console.error('Contact message was not delivered:', error);
    res.status(502).json({error: 'not-delivered'});
  }
});

app.use('/api/remote', remoteRelay(nearby[0]));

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
