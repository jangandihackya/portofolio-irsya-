import dns from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';

const MAX_RATE_BUCKETS = 2000;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  if (rateBuckets.size >= MAX_RATE_BUCKETS) {
    for (const [k, v] of rateBuckets) {
      if (now > v.resetAt) rateBuckets.delete(k);
    }
    while (rateBuckets.size >= MAX_RATE_BUCKETS) {
      const oldest = rateBuckets.keys().next().value;
      if (!oldest) break;
      rateBuckets.delete(oldest);
    }
  }
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= maxRequests) return false;
  entry.count += 1;
  return true;
}

function isSameOrigin(req: Request): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return true;
  try {
    const originHost = new URL(origin).host.toLowerCase();
    const headerHost = (
      req.headers.get('x-forwarded-host') ||
      req.headers.get('host') ||
      ''
    ).toLowerCase();
    if (headerHost && originHost === headerHost) return true;
    try {
      const reqUrlHost = new URL(req.url).host.toLowerCase();
      if (reqUrlHost && originHost === reqUrlHost) return true;
    } catch {
      // Ignore invalid req.url
    }
    const configured = process.env.URL?.trim() || process.env.APP_URL?.trim();
    if (configured) {
      const cfgHost = new URL(configured).host.toLowerCase();
      if (originHost === cfgHost) return true;
    }
    return false;
  } catch {
    return false;
  }
}

function jsonResponse(payload: unknown, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

function isPrivateOrBlockedIpv4(ip: string): boolean {
  const parts = ip.split('.').map((n) => Number(n));
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a >= 224) return true;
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
    const hexMatch = mapped.match(/^([0-9a-f]{1,4}):([0-9a-f]{1,4})$/);
    if (hexMatch) {
      const hi = parseInt(hexMatch[1], 16);
      const lo = parseInt(hexMatch[2], 16);
      const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      return isPrivateOrBlockedIpv4(ipv4);
    }
    return true;
  }
  if (normalized.startsWith('64:ff9b:')) return true;
  if (/^fe[89ab][0-9a-f]:/.test(normalized)) return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true;
  if (normalized.startsWith('ff')) return true;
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
        const location = typeof res.headers.location === 'string' ? res.headers.location : null;
        const contentType =
          typeof res.headers['content-type'] === 'string' ? res.headers['content-type'] : '';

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

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Metode tidak diizinkan.' }, 405);
  }

  if (!isSameOrigin(req)) {
    return jsonResponse({ error: 'Permintaan lintas domain tidak diizinkan.' }, 403);
  }

  const contentTypeHeader = req.headers.get('content-type') || '';
  if (!contentTypeHeader.toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'Gunakan header Content-Type: application/json.' }, 415);
  }

  const ip =
    req.headers.get('x-nf-client-connection-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  if (!checkRateLimit(`amanqr:${ip}`, 30, 5 * 60 * 1000)) {
    return jsonResponse({ error: 'Terlalu banyak pemeriksaan dalam waktu singkat.' }, 429);
  }

  let parsedBody: unknown;
  try {
    parsedBody = await req.json();
  } catch {
    return jsonResponse({ error: 'Format JSON tidak valid.' }, 400);
  }

  if (!parsedBody || typeof parsedBody !== 'object' || Array.isArray(parsedBody)) {
    return jsonResponse({ error: 'Format permintaan tidak valid.' }, 400);
  }

  const body = parsedBody as { url?: unknown };
  let candidate = typeof body.url === 'string' ? body.url.trim() : '';
  if (!candidate || candidate.length > 1000) {
    return jsonResponse({ error: 'Format tautan tidak valid atau terlalu panjang.' }, 400);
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
    return jsonResponse(
      {
        error:
          code === 'BLOCKED_IP' || code === 'BLOCKED_HOST'
            ? 'Alamat lokal atau jaringan privat diblokir demi keamanan.'
            : code === 'UNSUPPORTED_PROTOCOL'
              ? 'Hanya protokol http:// dan https:// yang didukung.'
              : 'Domain tidak ditemukan atau format tautan tidak dapat diselesaikan.',
        code,
      },
      status,
    );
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

    return jsonResponse(
      {
        reachable: true,
        httpStatus: finalStatus,
        finalUrl: currentUrl.toString(),
        finalHost,
        httpsEnforced: currentUrl.protocol === 'https:',
        redirectCount: Math.max(0, redirectChain.length - 1),
        redirectChain,
        crossedDomain: redirectChain.length > 1 && firstHost !== finalHost,
        usedShortener: shortenerHosts.some((d) => firstHost === d || firstHost.endsWith(`.${d}`)),
        pageTitle,
        contentType: finalContentType.split(';')[0]?.trim() || '',
      },
      200,
    );
  } catch (err) {
    const code = err instanceof Error ? err.message : 'FETCH_FAILED';
    if (code === 'BLOCKED_IP' || code === 'BLOCKED_HOST') {
      return jsonResponse(
        { error: 'Tujuan pengalihan mengarah ke alamat privat yang diblokir.', code },
        403,
      );
    }
    return jsonResponse(
      {
        reachable: false,
        httpStatus: 0,
        finalUrl: currentUrl.toString(),
        finalHost: stripIpv6Brackets(currentUrl.hostname.toLowerCase()),
        httpsEnforced: currentUrl.protocol === 'https:',
        redirectCount: Math.max(0, redirectChain.length - 1),
        redirectChain,
        crossedDomain: false,
        usedShortener: false,
        pageTitle: '',
        contentType: '',
      },
      200,
    );
  }
}
