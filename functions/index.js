const { onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');

const OPENAI_API_KEY = defineSecret('OPENAI_API_KEY');

const ALLOWED_MODELS = new Set([
  'gpt-4o-mini',
  'gpt-4.1-mini',
  'gpt-4o'
]);

const DEFAULT_MODEL = 'gpt-4o-mini';

function setCorsHeaders(req, res) {
  const origin = req.headers.origin || '*';
  res.set('Access-Control-Allow-Origin', origin);
  res.set('Vary', 'Origin');
  res.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.set('Access-Control-Allow-Headers', 'Content-Type, x-proxy-token');
  res.set('Access-Control-Max-Age', '3600');
}

exports.gptCopilot = onRequest(
  {
    region: 'asia-southeast1',
    timeoutSeconds: 60,
    memory: '256MiB',
    maxInstances: 10,
    secrets: [OPENAI_API_KEY]
  },
  async (req, res) => {
    setCorsHeaders(req, res);

    if (req.method === 'OPTIONS') {
      res.status(204).send('');
      return;
    }

    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
      return;
    }

    // Kiểm tra mã bảo vệ tùy chọn (nếu đặt biến môi trường PROXY_SHARED_TOKEN)
    const configuredToken = String(process.env.PROXY_SHARED_TOKEN || '').trim();
    if (configuredToken) {
      const reqToken = String(req.headers['x-proxy-token'] || '').trim();
      if (reqToken !== configuredToken) {
        res.status(401).json({ error: 'Sai hoặc thiếu mã bảo vệ Proxy Token.' });
        return;
      }
    }

    const apiKey = (OPENAI_API_KEY.value() || '').trim();
    if (!apiKey) {
      res.status(500).json({ error: 'Chưa cấu hình OPENAI_API_KEY trên Firebase Secret Manager.' });
      return;
    }

    try {
      const body = req.body && typeof req.body === 'object' ? req.body : {};

      // Cho phép kiểm tra nhanh trạng thái proxy từ nút "Kiểm tra kết nối"
      if (body.ping === true) {
        res.status(200).json({ ok: true, service: 'gptCopilot', defaultModel: DEFAULT_MODEL });
        return;
      }

      const prompt = String(body.prompt || '').trim();
      if (!prompt) {
        res.status(400).json({ error: 'Thiếu nội dung câu hỏi (prompt).' });
        return;
      }
      if (prompt.length > 8000) {
        res.status(400).json({ error: 'Câu hỏi quá dài (tối đa 8.000 ký tự).' });
        return;
      }

      const requestedModel = String(body.model || DEFAULT_MODEL).trim();
      const model = ALLOWED_MODELS.has(requestedModel) ? requestedModel : DEFAULT_MODEL;
      const systemInstruction = String(body.systemInstruction || '').slice(0, 32000);

      const messages = [];
      if (systemInstruction) {
        messages.push({ role: 'system', content: systemInstruction });
      }

      if (Array.isArray(body.history)) {
        const recent = body.history.slice(-6);
        for (const msg of recent) {
          if (!msg || typeof msg.text !== 'string') continue;
          const role = msg.role === 'user' ? 'user' : 'assistant';
          const text = msg.text.trim().slice(0, 3000);
          if (text) messages.push({ role, content: text });
        }
      }

      messages.push({ role: 'user', content: prompt });

      const upstream = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model,
          messages,
          temperature: 0.3,
          max_tokens: 1400
        })
      });

      const data = await upstream.json().catch(() => ({}));
      if (!upstream.ok) {
        const errMsg = data?.error?.message || `OpenAI API lỗi HTTP ${upstream.status}`;
        res.status(upstream.status).json({ error: errMsg });
        return;
      }

      const reply = data?.choices?.[0]?.message?.content || '';
      res.status(200).json({
        reply,
        model: data?.model || model,
        usage: data?.usage || null
      });
    } catch (err) {
      console.error('[gptCopilot] Lỗi gọi OpenAI:', err);
      res.status(500).json({ error: 'Lỗi máy chủ proxy khi gọi OpenAI API.' });
    }
  }
);
