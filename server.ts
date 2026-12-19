import 'dotenv/config';
import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Lazy/shared Gemini client initialized strictly on the server
let cachedAi: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

// Bounded in-memory rate limiter per IP for public endpoints
const MAX_RATE_BUCKETS = 5000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();
let lastPruneAt = 0;

function pruneRateBuckets(now: number): void {
  if (now - lastPruneAt < 60_000 && rateBuckets.size < MAX_RATE_BUCKETS) {
    return;
  }
  lastPruneAt = now;
  for (const [k, v] of rateBuckets) {
    if (now > v.resetAt) {
      rateBuckets.delete(k);
    }
  }
  while (rateBuckets.size >= MAX_RATE_BUCKETS) {
    const oldestKey = rateBuckets.keys().next().value;
    if (!oldestKey) break;
    rateBuckets.delete(oldestKey);
  }
}

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  pruneRateBuckets(now);
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) {
    return false;
  }
  entry.count += 1;
  return true;
}

/* -------------------------------------------------------------------------- */
/* SSRF PROTECTION & LIVE URL INSPECTOR FOR AMAN QR                           */
/* -------------------------------------------------------------------------- */

function isPrivateOrBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true; // 0.0.0.0/8, 10.0.0.0/8, 127.0.0.0/8
  if (a === 169 && b === 254) return true; // Link-local / Cloud metadata 169.254.0.0/16
  if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
  if (a === 192 && b === 168) return true; // 192.168.0.0/16
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT 100.64.0.0/10
  if (a >= 224) return true; // Multicast & reserved
  return false;
}

function stripIpv6Brackets(host: string): string {
  return host.startsWith('[') && host.endsWith(']') ? host.slice(1, -1) : host;
}

function isPrivateOrBlockedIpv6(ip: string): boolean {
  const normalized = stripIpv6Brackets(ip).toLowerCase();
  if (normalized === '::' || normalized === '::1') return true;
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice('::ffff:'.length);
    if (net.isIPv4(mapped)) return isPrivateOrBlockedIpv4(mapped);
    // Hex-encoded IPv4-mapped IPv6 (e.g. ::ffff:7f00:1)
    const hexMatch = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      return isPrivateOrBlockedIpv4(ipv4);
    }
    return true;
  }
  if (normalized.startsWith('64:ff9b:')) return true; // NAT64 well-known prefix
  if (/^fe[89ab][0-9a-f]:/.test(normalized)) return true; // Link-local fe80::/10
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA fc00::/7
  if (normalized.startsWith('ff')) return true; // Multicast
  return false;
}

function isBlockedIp(ip: string): boolean {
  const cleaned = stripIpv6Brackets(ip);
  if (net.isIPv4(cleaned)) return isPrivateOrBlockedIpv4(cleaned);
  if (net.isIPv6(cleaned)) return isPrivateOrBlockedIpv6(cleaned);
  return true;
}

interface VerifiedTarget {
  url: URL;
  address: string;
  family: 4 | 6;
}

async function assertSafePublicUrl(rawUrl: string): Promise<VerifiedTarget> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('INVALID_URL');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('UNSUPPORTED_PROTOCOL');
  }

  if (parsed.username || parsed.password) {
    throw new Error('BLOCKED_HOST');
  }

  const rawHost = stripIpv6Brackets(parsed.hostname.toLowerCase()).replace(/\.+$/, '');
  if (
    !rawHost ||
    rawHost === 'localhost' ||
    rawHost.endsWith('.localhost') ||
    rawHost.endsWith('.local') ||
    rawHost.endsWith('.internal')
  ) {
    throw new Error('BLOCKED_HOST');
  }

  const ipVersion = net.isIP(rawHost);
  if (ipVersion === 4 || ipVersion === 6) {
    if (isBlockedIp(rawHost)) throw new Error('BLOCKED_IP');
    return { url: parsed, address: rawHost, family: ipVersion };
  }

  const records = await dns.lookup(rawHost, { all: true });
  if (!records || records.length === 0) {
    throw new Error('DNS_NOT_FOUND');
  }
  for (const record of records) {
    if (isBlockedIp(record.address)) {
      throw new Error('BLOCKED_IP');
    }
  }

  const chosen = records[0];
  return {
    url: parsed,
    address: chosen.address,
    family: chosen.family === 6 ? 6 : 4,
  };
}

interface PinnedFetchResult {
  status: number;
  location: string | null;
  contentType: string;
  pageTitle: string;
}

function fetchPinned(
  target: VerifiedTarget,
  timeoutMs = 4500,
  maxBytes = 48 * 1024,
): Promise<PinnedFetchResult> {
  return new Promise((resolve, reject) => {
    const isHttps = target.url.protocol === 'https:';
    const transport = isHttps ? https : http;
    const hostname = stripIpv6Brackets(target.url.hostname);
    const port = target.url.port ? Number(target.url.port) : isHttps ? 443 : 80;
    const pathWithQuery = `${target.url.pathname}${target.url.search}`;

    const req = transport.request(
      {
        host: hostname,
        port,
        path: pathWithQuery,
        method: 'GET',
        servername: isHttps && net.isIP(hostname) === 0 ? hostname : undefined,
        headers: {
          Host: target.url.host,
          'User-Agent': 'AmanQR-Inspector/1.0 (+https://amanqr.local)',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
          Connection: 'close',
        },
        lookup: (_host, _opts, cb) => {
          cb(null, target.address, target.family);
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const rawLocation = res.headers.location;
        const location = typeof rawLocation === 'string' ? rawLocation : null;
        const rawContentType = res.headers['content-type'];
        const contentType =
          typeof rawContentType === 'string' ? rawContentType : '';

        if (status >= 300 && status < 400 && location) {
          res.resume();
          resolve({ status, location, contentType, pageTitle: '' });
          return;
        }

        if (!contentType.toLowerCase().includes('text/html')) {
          res.resume();
          resolve({ status, location: null, contentType, pageTitle: '' });
          return;
        }

        let bytes = 0;
        const chunks: Buffer[] = [];
        let settled = false;

        const finish = () => {
          if (settled) return;
          settled = true;
          const html = Buffer.concat(chunks).toString('utf8');
          resolve({
            status,
            location: null,
            contentType,
            pageTitle: extractTitleFromHtml(html),
          });
        };

        res.on('data', (chunk: Buffer) => {
          if (settled) return;
          bytes += chunk.byteLength;
          chunks.push(chunk);
          const partial = Buffer.concat(chunks).toString('utf8');
          if (/<\/title>/i.test(partial) || bytes >= maxBytes) {
            res.destroy();
            finish();
          }
        });
        res.on('end', finish);
        res.on('close', finish);
        res.on('error', () => {
          if (!settled) finish();
        });
      },
    );

    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('REQUEST_TIMEOUT'));
    });
    req.on('error', reject);
    req.end();
  });
}

function extractTitleFromHtml(html: string): string {
  const match = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (!match?.[1]) return '';
  return match[1]
    .replace(/\s+/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim()
    .slice(0, 120);
}

/* -------------------------------------------------------------------------- */
/* PORTFOLIO AI SYSTEM PROMPT                                                 */
/* -------------------------------------------------------------------------- */

function buildPortfolioSystemPrompt(lang: 'id' | 'en'): string {
  return `You are Irsya's interactive portfolio assistant embedded directly on the personal website of Irsya Wahyudi Rangkuti (Web Developer, Indonesia).

STRICT GROUNDING FACTS (ONLY state facts below; never invent links, GitHub/LinkedIn profiles, client names, or unverified metrics):
- Name: Irsya Wahyudi Rangkuti (short: Irsya Wahyudi)
- Role: Web Developer, Frontend Engineer & Interactive UI Architect based in Indonesia.
- Availability: Open for freelance work, custom web products, interactive UI, and project collaboration.
- Contact: Email jangandihackya99@gmail.com | WhatsApp 0821-7479-0978 | On-page "Kontak & Estimasi Proyek" section (#kontak) includes a Collaboration FAQ, Quick Message form, and an interactive Cost & Timeline Estimator (Standard scope-based pricing starting from Rp 2M for landing pages plus an optional Enterprise tier with audit, RBAC, full docs & priority SLA) whose breakdown can be applied directly into the Quick Message form.
- Core Tech Stack: React, TypeScript, Tailwind CSS, Three.js / WebGL, Motion (Framer Motion), Node.js, Express, Firebase Auth & Firestore, Web Audio API, Vitest.
- Featured Projects (all 4 include live interactive simulations right inside their project modal and 3D plates in the Hero showcase):
  1. ClipForge AI (2025, Full-Stack Web Developer): Browser workflow helping clippers and creators turn long podcasts/streams into 9:16, 1:1, or 16:9 clips with 3 editing presets (Dynamic Podcast, Fast Highlight, Cinematic).
  2. Nusakala (2025, Full-Stack & 3D Game Developer): Browser 3D Nusantara action-puzzle adventure across 9 island regions built with Three.js, React 19, procedural Pelog/Slendro Web Audio gamelan synthesis, Express backend validation, Firebase/Firestore cloud saves, and 70 automated Vitest tests.
  3. Aman QR (2026, Web Developer & UI Architect): Link & QR code safety inspector checking HTTPS encryption, deceptive domains, shortener chains, bait patterns, and live redirect verification paired with an anti-hoax checklist.
  4. KasirLoka (2026, Full-Stack Web Developer & UI Architect): Multi-branch POS & real-time inventory SaaS dashboard built for retail and F&B teams with low-stock threshold alerts, instant SKU restock, and 7/30-day revenue tracking.
- Note on links: Irsya intentionally keeps GitHub/LinkedIn unlisted and showcases interactive live demos directly in each project modal. Visitors can also read code snippets and collaborate on 4 technical notes in the Catatan section (#catatan) via shareable ?note= deep links (transisi-60fps, alur-clipforge, kasirloka-pos-stok, pola-phishing-qr).

TONE & FORMATTING RULES:
- Respond in ${lang === 'en' ? 'natural, concise English' : 'Bahasa Indonesia yang hangat, lugas, dan profesional'}.
- Keep replies crisp and scannable (2-4 short sentences max, no markdown headers, no AI marketing clichés).
- When relevant, point the visitor to the interactive Cost Estimator or Quick Message form below so they can start a project discussion.`;
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Industry-standard security headers via Helmet (iframe & Google popup compatible)
  app.use(
    helmet({
      frameguard: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: false,
      originAgentCluster: false,
      crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      hsts: IS_PROD ? { maxAge: 31536000, includeSubDomains: true } : false,
      contentSecurityPolicy: IS_PROD
        ? {
            useDefaults: true,
            directives: {
              defaultSrc: ["'self'"],
              scriptSrc: [
                "'self'",
                "'unsafe-inline'",
                'https://apis.google.com',
                'https://www.google.com',
                'https://www.gstatic.com',
              ],
              styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
              fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
              imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
              connectSrc: ["'self'", 'https:', 'wss:'],
              frameSrc: [
                "'self'",
                'https://accounts.google.com',
                'https://*.firebaseapp.com',
                'https://www.google.com',
                'https://recaptcha.google.com',
              ],
              objectSrc: ["'none'"],
              baseUri: ["'self'"],
              formAction: ["'self'"],
              frameAncestors: null,
            },
          }
        : false,
    }),
  );

  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    next();
  });

  // Same-origin & Content-Type guard for browser POST requests to /api/*
  const allowedAppHost = (() => {
    const raw = process.env.APP_URL?.trim();
    if (!raw) return null;
    try {
      return new URL(raw).host.toLowerCase();
    } catch {
      return null;
    }
  })();

  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    if (req.method === 'POST' || req.method === 'PUT' || req.method === 'PATCH') {
      const origin = req.headers.origin;
      if (origin) {
        try {
          const originHost = new URL(origin).host.toLowerCase();
          const reqHost = (req.headers.host || '').toLowerCase();
          const matchesHost = Boolean(reqHost && originHost === reqHost);
          const matchesAppUrl = Boolean(allowedAppHost && originHost === allowedAppHost);
          if (!matchesHost && !matchesAppUrl) {
            res.status(403).json({
              error: 'Permintaan lintas domain tidak diizinkan.',
            });
            return;
          }
        } catch {
          res.status(403).json({
            error: 'Asal permintaan tidak valid.',
          });
          return;
        }
      }

      if (!req.is('application/json')) {
        res.status(415).json({
          error: 'Gunakan header Content-Type: application/json.',
        });
        return;
      }
    }
    next();
  });

  app.use(express.json({ limit: '64kb' }));

  // 1. Portfolio AI Q&A Endpoint (Gemini Interactions API, server-only)
  app.post('/api/portfolio-chat', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`chat:${ip}`, 25, 5 * 60 * 1000)) {
      res.status(429).json({
        error: 'Terlalu banyak permintaan dalam waktu singkat. Coba lagi sebentar lagi.',
      });
      return;
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Format permintaan tidak valid.' });
      return;
    }

    const body = req.body as {
      message?: unknown;
      history?: unknown;
      lang?: unknown;
    };

    const rawMessage = typeof body?.message === 'string' ? body.message.trim() : '';
    const lang: 'id' | 'en' = body?.lang === 'en' ? 'en' : 'id';

    if (!rawMessage || rawMessage.length > 500) {
      res.status(400).json({
        error:
          lang === 'en'
            ? 'Please enter a short question (1–500 characters).'
            : 'Tulis pertanyaan singkat antara 1–500 karakter.',
      });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          lang === 'en'
            ? 'AI assistant is not configured yet. Please configure GEMINI_API_KEY in Settings > Secrets.'
            : 'Asisten AI belum aktif karena GEMINI_API_KEY belum tersedia di pengaturan Secrets.',
      });
      return;
    }

    // Build stateless turn replay from validated short history
    const safeHistory: Array<{
      type: 'user_input' | 'model_output';
      content: Array<{ type: 'text'; text: string }>;
    }> = [];

    if (Array.isArray(body?.history)) {
      const recent = body.history.slice(-6);
      for (const item of recent) {
        if (!item || typeof item !== 'object') continue;
        const role = (item as { role?: unknown }).role;
        const text = (item as { text?: unknown }).text;
        if (typeof text !== 'string' || !text.trim()) continue;
        if (role === 'user') {
          safeHistory.push({
            type: 'user_input',
            content: [{ type: 'text', text: text.trim().slice(0, 500) }],
          });
        } else if (role === 'model') {
          safeHistory.push({
            type: 'model_output',
            content: [{ type: 'text', text: text.trim().slice(0, 900) }],
          });
        }
      }
    }

    try {
      const stream = await ai.interactions.create({
        model: 'gemini-3.5-flash-lite',
        input: [
          ...safeHistory,
          { type: 'user_input', content: [{ type: 'text', text: rawMessage }] },
        ],
        system_instruction: buildPortfolioSystemPrompt(lang),
        stream: true,
        store: false,
      });

      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
      res.flushHeaders?.();

      let closed = false;
      req.on('close', () => {
        closed = true;
      });

      let emittedAny = false;
      for await (const event of stream) {
        if (closed) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          emittedAny = true;
          res.write(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`);
        }
      }

      if (!closed) {
        if (!emittedAny) {
          res.write(
            `data: ${JSON.stringify({
              error:
                lang === 'en'
                  ? 'The assistant did not return a text response.'
                  : 'Asisten belum menghasilkan jawaban teks. Silakan coba lagi.',
            })}\n\n`,
          );
        } else {
          res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
        }
        res.end();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      let friendly =
        lang === 'en'
          ? 'Unable to reach AI assistant right now.'
          : 'Tidak dapat terhubung ke asisten AI saat ini.';
      let statusCode = 502;

      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        statusCode = 403;
        friendly =
          lang === 'en'
            ? 'Gemini API key permission error. Verify GEMINI_API_KEY in Settings > Secrets.'
            : 'Kunci Gemini API tidak valid atau ditolak. Periksa GEMINI_API_KEY di Settings > Secrets.';
      } else if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
        statusCode = 429;
        friendly =
          lang === 'en'
            ? 'AI quota reached for the moment. Please try again shortly.'
            : 'Kuota permintaan AI sedang penuh. Coba lagi beberapa saat lagi.';
      }

      if (res.headersSent) {
        res.write(`data: ${JSON.stringify({ error: friendly })}\n\n`);
        res.end();
      } else {
        res.status(statusCode).json({ error: friendly });
      }
    }
  });

  // 2. Aman QR Server-Side Live URL & Redirect Inspector (SSRF-hardened)
  app.post('/api/amanqr/inspect', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`amanqr:${ip}`, 30, 5 * 60 * 1000)) {
      res.status(429).json({ error: 'Terlalu banyak pemeriksaan dalam waktu singkat.' });
      return;
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      res.status(400).json({ error: 'Format permintaan tidak valid.' });
      return;
    }

    const body = req.body as { url?: unknown };
    let candidate = typeof body?.url === 'string' ? body.url.trim() : '';
    if (!candidate || candidate.length > 1000) {
      res.status(400).json({ error: 'Format tautan tidak valid atau terlalu panjang.' });
      return;
    }

    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(candidate)) {
      candidate = `https://${candidate}`;
    }

    const shortenerHosts = ['bit.ly', 'tinyurl.com', 't.co', 's.id', 'cutt.ly', 'rb.gy', 'is.gd'];
    const redirectChain: Array<{ url: string; status: number }> = [];
    let currentUrl: URL;

    let target: VerifiedTarget;
    try {
      target = await assertSafePublicUrl(candidate);
      currentUrl = target.url;
    } catch (err) {
      const code = err instanceof Error ? err.message : 'INVALID_URL';
      const status = code === 'BLOCKED_IP' || code === 'BLOCKED_HOST' ? 403 : 400;
      res.status(status).json({
        error:
          code === 'BLOCKED_IP' || code === 'BLOCKED_HOST'
            ? 'Alamat lokal atau jaringan privat diblokir demi keamanan.'
            : code === 'UNSUPPORTED_PROTOCOL'
              ? 'Hanya protokol http:// dan https:// yang didukung.'
              : 'Domain tidak ditemukan atau format tautan tidak dapat diselesaikan.',
        code,
      });
      return;
    }

    let finalStatus = 0;
    let finalContentType = '';
    let pageTitle = '';

    try {
      for (let hop = 0; hop <= 4; hop += 1) {
        const verified = hop === 0 ? target : await assertSafePublicUrl(currentUrl.toString());
        currentUrl = verified.url;

        const response = await fetchPinned(verified, 4500, 48 * 1024);

        finalStatus = response.status;
        finalContentType = response.contentType;
        redirectChain.push({ url: currentUrl.toString(), status: response.status });

        if (response.status >= 300 && response.status < 400 && response.location) {
          currentUrl = new URL(response.location, currentUrl);
          continue;
        }

        pageTitle = response.pageTitle;
        break;
      }

      const finalHost = stripIpv6Brackets(currentUrl.hostname.toLowerCase());
      let firstHost = finalHost;
      if (redirectChain.length > 0) {
        try {
          firstHost = stripIpv6Brackets(new URL(redirectChain[0].url).hostname.toLowerCase());
        } catch {
          firstHost = finalHost;
        }
      }
      const crossedDomain = redirectChain.length > 1 && firstHost !== finalHost;

      res.json({
        reachable: true,
        httpStatus: finalStatus,
        finalUrl: currentUrl.toString(),
        finalHost,
        httpsEnforced: currentUrl.protocol === 'https:',
        redirectCount: Math.max(0, redirectChain.length - 1),
        redirectChain,
        crossedDomain,
        usedShortener: shortenerHosts.some(
          (d) => firstHost === d || firstHost.endsWith(`.${d}`),
        ),
        pageTitle,
        contentType: finalContentType.split(';')[0]?.trim() || '',
      });
    } catch (err) {
      const code = err instanceof Error ? err.message : 'FETCH_FAILED';
      if (code === 'BLOCKED_IP' || code === 'BLOCKED_HOST') {
        res.status(403).json({
          error: 'Tujuan pengalihan mengarah ke alamat privat yang diblokir.',
          code,
        });
        return;
      }
      res.status(200).json({
        reachable: false,
        httpStatus: 0,
        finalUrl: currentUrl.toString(),
        finalHost: currentUrl.hostname.toLowerCase(),
        httpsEnforced: currentUrl.protocol === 'https:',
        redirectCount: Math.max(0, redirectChain.length - 1),
        redirectChain,
        crossedDomain: false,
        usedShortener: false,
        pageTitle: '',
        contentType: '',
      });
    }
  });

  // Return clean JSON errors instead of HTML stack traces for malformed JSON or unexpected errors
  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (res.headersSent) {
      next(err);
      return;
    }
    if (
      err instanceof SyntaxError &&
      'status' in err &&
      (err as { status?: number }).status === 400
    ) {
      res.status(400).json({ error: 'Format JSON tidak valid.' });
      return;
    }
    if (req.path.startsWith('/api/')) {
      res.status(500).json({ error: 'Terjadi kesalahan internal pada server.' });
      return;
    }
    next(err);
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { dotfiles: 'ignore' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
