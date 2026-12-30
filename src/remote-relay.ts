import {Request, Response, Router} from 'express';
import {randomBytes, randomInt} from 'node:crypto';
import {CODE_PATTERN, COMMANDS, RemoteState} from './app/data/remote';
import {CHANNELS} from './app/data/channels';
import {TAPES} from './app/data/projects';

/**
 * Passes button presses from a phone to the television that showed the code.
 * Both sides listen over server-sent events. Nothing is stored beyond this process,
 * so the site has to run as a single instance for phone and television to meet.
 */
interface Session {
  secret: string;
  tv: Response | null;
  phones: Set<Response>;
  state: RemoteState | null;
  abandoned: ReturnType<typeof setTimeout> | undefined;
  presses: number[];
}

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const MAX_SESSIONS = 1000;
const MAX_PHONES = 4;
const TV_MAY_RETURN_WITHIN = 60_000;

const sessions = new Map<string, Session>();
const created = new Map<string, number[]>();

function send(res: Response | null, event: string, data: unknown): void {
  res?.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

function listen(req: Request, res: Response, onClose: () => void): void {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-store',
    Connection: 'keep-alive',
    'X-Accel-Buffering': 'no',
  });
  res.write('retry: 2000\n\n');
  // Proxies close connections that stay silent.
  const beat = setInterval(() => res.write(': beat\n\n'), 25_000);
  req.on('close', () => {
    clearInterval(beat);
    onClose();
  });
}

function abandon(code: string, session: Session): void {
  clearTimeout(session.abandoned);
  session.abandoned = setTimeout(() => {
    sessions.delete(code);
    for (const phone of session.phones) {
      send(phone, 'gone', null);
      phone.end();
    }
  }, TV_MAY_RETURN_WITHIN);
}

function find(req: Request, res: Response): [string, Session] | null {
  const code = String(req.params['code']);
  const session = CODE_PATTERN.test(code) ? sessions.get(code) : undefined;
  if (session) return [code, session];
  res.status(404).json({error: 'unknown-code'});
  return null;
}

/** Keeps the presses of the last window and says whether another one fits. */
function allows(stamps: number[], windowMs: number, max: number): boolean {
  const now = Date.now();
  while (stamps.length && now - stamps[0] >= windowMs) stamps.shift();
  if (stamps.length >= max) return false;
  stamps.push(now);
  return true;
}

const router = Router();

/** A phone cannot open "localhost", so a television opened there is told the computer's address on the network. */
let nearby: string | undefined;

export function remoteRelay(address?: string): Router {
  nearby = address;
  return router;
}

router.post('/', (req, res) => {
  const now = Date.now();
  for (const [ip, stamps] of created) {
    if (now - (stamps.at(-1) ?? 0) >= 60_000) created.delete(ip);
  }
  const ip = req.ip ?? 'local';
  const stamps = created.get(ip) ?? [];
  created.set(ip, stamps);
  if (!allows(stamps, 60_000, 10) || sessions.size >= MAX_SESSIONS) {
    res.status(429).json({error: 'rate-limited'});
    return;
  }
  let code: string;
  do code = Array.from({length: 8}, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  while (sessions.has(code));
  const secret = randomBytes(24).toString('base64url');
  const session: Session = {secret, tv: null, phones: new Set(), state: null, abandoned: undefined, presses: []};
  sessions.set(code, session);
  abandon(code, session);
  const lan = ['localhost', '127.0.0.1'].includes(req.hostname) ? nearby : undefined;
  res.status(201).json({code, secret, lan});
});

router.get('/:code/tv', (req, res) => {
  const [code, session] = find(req, res) ?? [];
  if (!code || !session) return;
  if (req.query['secret'] !== session.secret) {
    res.status(403).json({error: 'not-your-television'});
    return;
  }
  clearTimeout(session.abandoned);
  session.tv?.end();
  session.tv = res;
  listen(req, res, () => {
    if (session.tv !== res) return;
    session.tv = null;
    abandon(code, session);
  });
  send(res, 'phones', session.phones.size);
});

router.get('/:code/phone', (req, res) => {
  const [, session] = find(req, res) ?? [];
  if (!session) return;
  if (session.phones.size >= MAX_PHONES) {
    res.status(409).json({error: 'full'});
    return;
  }
  session.phones.add(res);
  listen(req, res, () => {
    session.phones.delete(res);
    send(session.tv, 'phones', session.phones.size);
  });
  if (session.state) send(res, 'state', session.state);
  send(session.tv, 'phones', session.phones.size);
});

router.post('/:code/press', (req, res) => {
  const [, session] = find(req, res) ?? [];
  if (!session) return;
  const command = req.body?.command;
  if (!COMMANDS.includes(command)) {
    res.status(400).json({error: 'invalid'});
  } else if (!session.tv) {
    res.status(409).json({error: 'television-away'});
  } else if (!allows(session.presses, 1000, 20)) {
    res.status(429).json({error: 'rate-limited'});
  } else {
    send(session.tv, 'press', command);
    res.status(204).end();
  }
});

router.post('/:code/state', (req, res) => {
  const [, session] = find(req, res) ?? [];
  if (!session) return;
  if (req.get('x-remote-secret') !== session.secret) {
    res.status(403).json({error: 'not-your-television'});
    return;
  }
  const {channel, tape, on, muted, lit} = req.body ?? {};
  if (!CHANNELS.some((item) => item.id === channel) || (tape !== null && !TAPES.some((item) => item.id === tape))) {
    res.status(400).json({error: 'invalid'});
    return;
  }
  session.state = {channel, tape, on: on === true, muted: muted === true, lit: lit === true};
  for (const phone of session.phones) send(phone, 'state', session.state);
  res.status(204).end();
});
