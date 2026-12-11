const ALLOWED_ORIGINS = [
  'https://ws-store-official.vercel.app',
  'http://localhost:5173',
  'http://localhost:4173',
];

const rateMap = new Map<string, number>();

function escapeHtml(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatRupiah(num: unknown): string {
  const n = Number(num) || 0;
  return 'Rp ' + n.toLocaleString('id-ID');
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const origin = String(req.headers.origin || '');
  const referer = String(req.headers.referer || '');
  const isAllowed = ALLOWED_ORIGINS.some((o) => origin === o || referer.startsWith(o));

  if (!isAllowed) {
    return res.status(403).json({ error: 'Forbidden origin' });
  }

  const ip = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown')
    .split(',')[0]
    .trim();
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

  const body = req.body || {};
  let messageText = '';
  let photoDataUrl = '';

  if (typeof body.text === 'string' && body.text.trim()) {
    messageText = body.text.slice(0, 3500);
    photoDataUrl = typeof body.photo === 'string' ? body.photo : '';
  } else if (body.orderId && body.customerName && Array.isArray(body.items)) {
    const itemLines = body.items
      .slice(0, 30)
      .map((it: any, idx: number) => {
        const name = escapeHtml(it.name || 'Produk');
        const size = escapeHtml(it.size || '-');
        const color = it.color ? ` (${escapeHtml(it.color)})` : '';
        const qty = Number(it.quantity) || 1;
        const price = formatRupiah((Number(it.price) || 0) * qty);
        return `${idx + 1}. <b>${name}</b>${color} [${size}] x${qty} — ${price}`;
      })
      .join('\n');

    const promoLine = body.promoCode
      ? `\n🎟 <b>Promo:</b> ${escapeHtml(body.promoCode)} (-${formatRupiah(body.discount)})`
      : '';

    messageText = [
      `🛍 <b>ORDER BARU — WS.STORE</b>`,
      `🆔 <b>Kode:</b> <code>${escapeHtml(body.orderId)}</code>`,
      ``,
      `👤 <b>Nama:</b> ${escapeHtml(body.customerName)}`,
      `📱 <b>No. HP:</b> ${escapeHtml(body.customerPhone)}`,
      `📍 <b>Alamat:</b> ${escapeHtml(body.customerAddress)}`,
      ``,
      `📦 <b>Pesanan:</b>`,
      itemLines,
      promoLine,
      ``,
      `💰 <b>Total Bayar:</b> <b>${formatRupiah(body.total)}</b>`,
    ]
      .filter((line, i, arr) => !(line === '' && arr[i - 1] === ''))
      .join('\n');

    photoDataUrl = typeof body.proofBase64 === 'string' ? body.proofBase64 : '';
  } else {
    return res.status(400).json({ error: 'Invalid payload' });
  }

  try {
    if (photoDataUrl && photoDataUrl.startsWith('data:image/')) {
      if (photoDataUrl.length > 6_000_000) {
        return res.status(413).json({ error: 'Image too large' });
      }
      const base64Data = photoDataUrl.split(',')[1];
      const buffer = Buffer.from(base64Data, 'base64');
      const form = new FormData();
      form.append('chat_id', chatId);
      form.append('caption', messageText.slice(0, 1024));
      form.append('parse_mode', 'HTML');
      const mimeMatch = photoDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/);
      const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
      const ext = mime.split('/')[1]?.replace('jpeg', 'jpg').replace('+xml', '') || 'jpg';
      form.append('photo', new Blob([buffer], { type: mime }), `bukti-tf.${ext}`);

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
        text: messageText,
        parse_mode: 'HTML',
      }),
    });
    const data = await tgRes.json();
    return res.status(tgRes.ok ? 200 : 400).json(data);
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Telegram forward failed' });
  }
}
