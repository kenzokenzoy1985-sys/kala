const ALLOWED_ORIGINS = [
  'https://ws-store-official.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
];

const rateMap = new Map<string, number>();

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const origin = String(req.headers.origin || '');
  const referer = String(req.headers.referer || '');
  const isAllowed =
    ALLOWED_ORIGINS.some((o) => origin === o || referer.startsWith(o)) ||
    origin.endsWith('.vercel.app');

  if (!isAllowed) {
    return res.status(403).json({ error: 'Forbidden origin' });
  }

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const lastHit = rateMap.get(ip) || 0;
  if (now - lastHit < 10000) {
    return res.status(429).json({ error: 'Too many requests' });
  }
  rateMap.set(ip, now);

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return res.status(500).json({ error: 'Telegram env not configured' });
  }

  const { text, photo } = req.body || {};
  if (!text || typeof text !== 'string' || text.length > 3500) {
    return res.status(400).json({ error: 'Invalid payload' });
  }

  try {
    if (photo && typeof photo === 'string' && photo.startsWith('data:image/')) {
      if (photo.length > 6_000_000) {
        return res.status(413).json({ error: 'Image too large' });
      }
      const base64Data = photo.split(',')[1];
      const buffer = Buffer.from(base64Data, 'base64');
      const form = new FormData();
      form.append('chat_id', chatId);
      form.append('caption', text.slice(0, 1024));
      form.append('parse_mode', 'HTML');
      form.append('photo', new Blob([buffer], { type: 'image/jpeg' }), 'bukti-tf.jpg');

      const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
        method: 'POST',
        body: form,
      });
      const data = await tgRes.json();
      return res.status(tgRes.ok ? 200 : 400).json(data);
    }

    const tgRes = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text,
        parse_mode: 'HTML',
      }),
    });
    const data = await tgRes.json();
    return res.status(tgRes.ok ? 200 : 400).json(data);
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Telegram forward failed' });
  }
}
