import { GoogleGenAI } from '@google/genai';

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

export default async function handler(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Metode tidak diizinkan.' }, 405);
  }

  if (!isSameOrigin(req)) {
    return jsonResponse({ error: 'Permintaan lintas domain tidak diizinkan.' }, 403);
  }

  const contentType = req.headers.get('content-type') || '';
  if (!contentType.toLowerCase().includes('application/json')) {
    return jsonResponse({ error: 'Gunakan header Content-Type: application/json.' }, 415);
  }

  const ip =
    req.headers.get('x-nf-client-connection-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  if (!checkRateLimit(`chat:${ip}`, 25, 5 * 60 * 1000)) {
    return jsonResponse(
      { error: 'Terlalu banyak permintaan dalam waktu singkat. Coba lagi sebentar lagi.' },
      429,
    );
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

  const body = parsedBody as {
    message?: unknown;
    history?: unknown;
    lang?: unknown;
  };

  const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
  const lang: 'id' | 'en' = body.lang === 'en' ? 'en' : 'id';

  if (!rawMessage || rawMessage.length > 500) {
    return jsonResponse(
      {
        error:
          lang === 'en'
            ? 'Please enter a short question (1–500 characters).'
            : 'Tulis pertanyaan singkat antara 1–500 karakter.',
      },
      400,
    );
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return jsonResponse(
      {
        error:
          lang === 'en'
            ? 'AI assistant is not configured yet. Add GEMINI_API_KEY in Netlify Environment Variables.'
            : 'Asisten AI belum aktif karena GEMINI_API_KEY belum diisi di Environment Variables Netlify.',
      },
      503,
    );
  }

  const safeHistory: Array<{
    type: 'user_input' | 'model_output';
    content: Array<{ type: 'text'; text: string }>;
  }> = [];

  if (Array.isArray(body.history)) {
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
    const ai = new GoogleGenAI({ apiKey });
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

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        let emittedAny = false;
        try {
          for await (const event of stream) {
            if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
              emittedAny = true;
              controller.enqueue(
                encoder.encode(`data: ${JSON.stringify({ delta: event.delta.text })}\n\n`),
              );
            }
          }
          if (!emittedAny) {
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  error:
                    lang === 'en'
                      ? 'The assistant did not return a text response.'
                      : 'Asisten belum menghasilkan jawaban teks. Silakan coba lagi.',
                })}\n\n`,
              ),
            );
          } else {
            controller.enqueue(encoder.encode(`data: ${JSON.stringify({ done: true })}\n\n`));
          }
        } catch {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                error:
                  lang === 'en'
                    ? 'Unable to reach AI assistant right now.'
                    : 'Tidak dapat terhubung ke asisten AI saat ini.',
              })}\n\n`,
            ),
          );
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      status: 200,
      headers: {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    let statusCode = 502;
    let friendly =
      lang === 'en'
        ? 'Unable to reach AI assistant right now.'
        : 'Tidak dapat terhubung ke asisten AI saat ini.';

    if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
      statusCode = 403;
      friendly =
        lang === 'en'
          ? 'Gemini API key permission error. Check GEMINI_API_KEY in Netlify Environment Variables.'
          : 'Kunci Gemini API tidak valid atau ditolak. Periksa GEMINI_API_KEY di Netlify.';
    } else if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
      statusCode = 429;
      friendly =
        lang === 'en'
          ? 'AI quota reached for the moment. Please try again shortly.'
          : 'Kuota permintaan AI sedang penuh. Coba lagi beberapa saat lagi.';
    }

    return jsonResponse({ error: friendly }, statusCode);
  }
}
