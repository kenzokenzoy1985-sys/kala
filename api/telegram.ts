export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN || process.env.VITE_TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID || process.env.VITE_TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    return res.status(500).json({ error: 'Telegram env not configured on server' });
  }

  const { text, photo } = req.body || {};
  if (!text || typeof text !== 'string' || text.length > 4000) {
    return res.status(400).json({ error: 'Invalid payload' });
  }

  try {
    if (photo && typeof photo === 'string' && photo.startsWith('data:image/')) {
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
