// Cloudflare Worker Proxy bảo mật cho AI (Gemini Free + Cloudflare Workers AI dự phòng chống chặn vùng HKG + OpenAI GPT)
// Không cần gói Firebase Blaze, không cần thẻ ngân hàng, API Key ẩn hoàn toàn trên Cloudflare.
//
// Cách cấu hình trên Cloudflare Dashboard (Worker -> Settings):
// 1) Runtime variables and secrets -> + Add variable:
//    - GEMINI_API_KEY (miễn phí tại https://aistudio.google.com/apikey, tích Secret)
//    - OPENAI_API_KEY (tùy chọn nếu dùng GPT, bắt đầu bằng sk-..., tích Secret)
//    - PROXY_SHARED_TOKEN (tùy chọn: mật khẩu bảo vệ nội bộ xưởng, tích Secret)
// 2) Bindings -> + Add binding -> chọn "Workers AI" -> đặt Variable name là: AI
//    (Rất quan trọng tại Việt Nam: khi mạng định tuyến qua Hong Kong HKG bị Google chặn vùng,
//     Worker sẽ tự động chạy ngay bằng Cloudflare Workers AI miễn phí, không bao giờ lỗi 400!)

const ALLOWED_OPENAI_MODELS = new Set([
  'gpt-4o-mini',
  'gpt-4.1-mini',
  'gpt-4o'
]);

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const GEMINI_FALLBACK_CHAIN = [
  'gemini-3.5-flash-lite',
  'gemini-3.8-flash'
];

const CF_AI_FALLBACK_CHAIN = [
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/meta/llama-3.1-8b-instruct-fast'
];

const CF_AI_VISION_MODEL = '@cf/meta/llama-4-scout-17b-16e-instruct';

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, x-proxy-token',
    'Access-Control-Max-Age': '3600',
    'Content-Type': 'application/json; charset=utf-8'
  };
}

function jsonResponse(request, status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: corsHeaders(request)
  });
}

async function callGemini(apiKey, requestedModel, systemInstruction, history, prompt, imagePayload = null) {
  const contents = [];
  if (Array.isArray(history)) {
    for (const msg of history.slice(-6)) {
      if (!msg || typeof msg.text !== 'string') continue;
      const text = msg.text.trim().slice(0, 3000);
      if (!text) continue;
      contents.push({
        role: msg.role === 'user' ? 'user' : 'model',
        parts: [{ text }]
      });
    }
  }
  const userParts = [{ text: prompt }];
  if (imagePayload && imagePayload.base64) {
    userParts.push({
      inlineData: {
        mimeType: imagePayload.mimeType || 'image/jpeg',
        data: imagePayload.base64
      }
    });
  }
  contents.push({ role: 'user', parts: userParts });

  const isValidGemini = /^gemini-[a-z0-9.\-]+$/i.test(requestedModel);
  const primaryModel = isValidGemini ? requestedModel : DEFAULT_GEMINI_MODEL;
  const tryModels = Array.from(new Set([primaryModel, ...GEMINI_FALLBACK_CHAIN]));

  let lastErr = 'Không kết nối được Gemini API';
  let lastStatus = 500;
  const attempts = [];

  for (const model of tryModels) {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const body = {
      contents,
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1600
      }
    };
    if (systemInstruction) {
      body.systemInstruction = { parts: [{ text: systemInstruction }] };
    }

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const data = await res.json().catch(() => ({}));
    if (res.ok) {
      const reply = data?.candidates?.[0]?.content?.parts
        ?.map(p => p.text || '')
        .join('')
        .trim() || '';
      return { ok: true, reply, model, provider: 'gemini' };
    }

    lastStatus = res.status;
    lastErr = data?.error?.message || `Gemini API lỗi HTTP ${res.status}`;
    attempts.push(`${model}(${res.status})`);
    // Dừng sớm nếu key lỗi hoặc bị chặn vùng (ví dụ edge Hong Kong HKG) để chuyển ngay sang Workers AI
    if (res.status === 400 || res.status === 403) break;
  }

  return { ok: false, status: lastStatus, error: `[${attempts.join(', ')}] ${lastErr}` };
}

async function callCloudflareWorkersAI(aiBinding, systemInstruction, history, prompt) {
  const messages = [];
  if (systemInstruction) {
    messages.push({ role: 'system', content: systemInstruction.slice(0, 16000) });
  }
  if (Array.isArray(history)) {
    for (const msg of history.slice(-6)) {
      if (!msg || typeof msg.text !== 'string') continue;
      const text = msg.text.trim().slice(0, 2000);
      if (!text) continue;
      messages.push({ role: msg.role === 'user' ? 'user' : 'assistant', content: text });
    }
  }
  messages.push({ role: 'user', content: prompt });

  let lastErr = 'Lỗi gọi Cloudflare Workers AI';
  for (const model of CF_AI_FALLBACK_CHAIN) {
    try {
      const out = await aiBinding.run(model, {
        messages,
        temperature: 0.3,
        max_tokens: 1400
      });
      const reply = String(
        out?.response ||
        out?.choices?.[0]?.message?.content ||
        ''
      ).trim();
      if (reply) {
        return { ok: true, reply, model, provider: 'cloudflare-ai' };
      }
    } catch (err) {
      lastErr = err?.message || String(err);
    }
  }
  return { ok: false, status: 500, error: `Cloudflare Workers AI lỗi: ${lastErr}` };
}

async function callCloudflareWorkersAIVision(aiBinding, systemInstruction, prompt, imagePayload) {
  const messages = [
    {
      role: 'system',
      content: (systemInstruction || 'You are a precise OCR JSON extractor. Always respond with ONLY a single valid JSON object and no other text.').slice(0, 8000)
    }
  ];
  const dataUri = `data:${imagePayload.mimeType || 'image/jpeg'};base64,${imagePayload.base64}`;
  messages.push({
    role: 'user',
    content: [
      { type: 'text', text: prompt },
      { type: 'image_url', image_url: { url: dataUri } }
    ]
  });

  try {
    const out = await aiBinding.run(CF_AI_VISION_MODEL, {
      messages,
      temperature: 0.1,
      max_tokens: 512,
      stream: false
    });
    const rawOut = out?.response ?? out?.choices?.[0]?.message?.content ?? '';
    const reply = (typeof rawOut === 'string' ? rawOut : JSON.stringify(rawOut)).trim();
    if (reply && reply !== '{}' && reply !== '""') {
      return { ok: true, reply, model: CF_AI_VISION_MODEL, provider: 'cloudflare-ai-vision' };
    }
    return { ok: false, status: 500, error: 'Cloudflare Workers AI Vision không trả về kết quả.' };
  } catch (err) {
    return { ok: false, status: 500, error: `Cloudflare Workers AI Vision lỗi: ${err?.message || String(err)}` };
  }
}

async function callOpenAI(apiKey, requestedModel, systemInstruction, history, prompt, imagePayload = null) {
  const model = ALLOWED_OPENAI_MODELS.has(requestedModel) ? requestedModel : 'gpt-4o-mini';
  const messages = [];
  if (systemInstruction) {
    messages.push({ role: 'system', content: systemInstruction });
  }
  if (Array.isArray(history)) {
    for (const msg of history.slice(-6)) {
      if (!msg || typeof msg.text !== 'string') continue;
      const text = msg.text.trim().slice(0, 3000);
      if (!text) continue;
      messages.push({ role: msg.role === 'user' ? 'user' : 'assistant', content: text });
    }
  }
  if (imagePayload && imagePayload.base64) {
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: prompt },
        {
          type: 'image_url',
          image_url: { url: `data:${imagePayload.mimeType || 'image/jpeg'};base64,${imagePayload.base64}` }
        }
      ]
    });
  } else {
    messages.push({ role: 'user', content: prompt });
  }

  const res = await fetch('https://api.openai.com/v1/chat/completions', {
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

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      error: data?.error?.message || `OpenAI API lỗi HTTP ${res.status}`
    };
  }

  return {
    ok: true,
    reply: data?.choices?.[0]?.message?.content || '',
    model: data?.model || model,
    provider: 'openai'
  };
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    if (request.method !== 'POST') {
      return jsonResponse(request, 405, { error: 'Method Not Allowed. Use POST.' });
    }

    const configuredToken = String(env.PROXY_SHARED_TOKEN || '').trim();
    if (configuredToken) {
      const reqToken = String(request.headers.get('x-proxy-token') || '').trim();
      if (reqToken !== configuredToken) {
        return jsonResponse(request, 401, { error: 'Sai hoặc thiếu mã bảo vệ Proxy Token.' });
      }
    }

    const geminiKey = String(env.GEMINI_API_KEY || '').trim();
    const openaiKey = String(env.OPENAI_API_KEY || '').trim();
    const hasValidOpenAI = openaiKey.startsWith('sk-');
    const hasWorkersAI = Boolean(env.AI && typeof env.AI.run === 'function');

    const providers = [];
    if (geminiKey) providers.push('Gemini Free');
    if (hasWorkersAI) providers.push('Workers AI');
    if (hasValidOpenAI) providers.push('OpenAI GPT');

    try {
      const body = await request.json().catch(() => ({}));

      if (body && body.ping === true) {
        if (providers.length === 0) {
          return jsonResponse(request, 500, {
            error: 'Chưa cấu hình Workers AI binding (AI) hoặc GEMINI_API_KEY / OPENAI_API_KEY!'
          });
        }
        return jsonResponse(request, 200, {
          ok: true,
          service: `Cloudflare Proxy (${providers.join(' + ')})`,
          providers
        });
      }

      if (providers.length === 0) {
        return jsonResponse(request, 500, {
          error: 'Chưa thêm Binding Workers AI (AI) hoặc Secret GEMINI_API_KEY / OPENAI_API_KEY trên Cloudflare Worker.'
        });
      }

      const prompt = String(body?.prompt || '').trim();
      if (!prompt) {
        return jsonResponse(request, 400, { error: 'Thiếu nội dung câu hỏi (prompt).' });
      }
      if (prompt.length > 8000) {
        return jsonResponse(request, 400, { error: 'Câu hỏi quá dài (tối đa 8.000 ký tự).' });
      }

      const requestedModel = String(body?.model || '').trim();
      const systemInstruction = String(body?.systemInstruction || '').slice(0, 32000);
      const history = Array.isArray(body?.history) ? body.history : [];
      const rawImageBase64 = typeof body?.imageBase64 === 'string' ? body.imageBase64.trim() : '';
      const rawImageMime = typeof body?.imageMimeType === 'string' ? body.imageMimeType.trim() : 'image/jpeg';
      if (rawImageBase64 && rawImageBase64.length > 3_000_000) {
        return jsonResponse(request, 400, { error: 'Ảnh quá lớn để phân tích (tối đa ~2MB sau khi nén).' });
      }
      const imagePayload = rawImageBase64 ? { base64: rawImageBase64, mimeType: rawImageMime } : null;

      const wantsOpenAI = requestedModel.startsWith('gpt-');
      let result = null;

      if (imagePayload) {
        // Yêu cầu đọc ảnh: ưu tiên Gemini -> dự phòng Cloudflare Workers AI Vision (chống chặn vùng HKG) -> OpenAI
        if (wantsOpenAI && hasValidOpenAI) {
          result = await callOpenAI(openaiKey, requestedModel, systemInstruction, history, prompt, imagePayload);
        } else if (geminiKey) {
          result = await callGemini(geminiKey, requestedModel, systemInstruction, history, prompt, imagePayload);
          if (!result.ok && hasWorkersAI) {
            result = await callCloudflareWorkersAIVision(env.AI, systemInstruction, prompt, imagePayload);
          }
          if (!result.ok && hasValidOpenAI) {
            result = await callOpenAI(openaiKey, 'gpt-4o-mini', systemInstruction, history, prompt, imagePayload);
          }
        } else if (hasWorkersAI) {
          result = await callCloudflareWorkersAIVision(env.AI, systemInstruction, prompt, imagePayload);
        } else if (hasValidOpenAI) {
          result = await callOpenAI(openaiKey, 'gpt-4o-mini', systemInstruction, history, prompt, imagePayload);
        } else {
          return jsonResponse(request, 400, { error: 'Worker chưa cấu hình GEMINI_API_KEY, Workers AI (AI) hoặc OPENAI_API_KEY hỗ trợ đọc ảnh.' });
        }
      } else if (wantsOpenAI && hasValidOpenAI) {
        result = await callOpenAI(openaiKey, requestedModel, systemInstruction, history, prompt);
      } else if (geminiKey) {
        result = await callGemini(geminiKey, requestedModel, systemInstruction, history, prompt);
        // Nếu Gemini bị chặn vùng (do Cloudflare định tuyến qua Hong Kong HKG) -> tự động dự phòng sang Workers AI
        if (!result.ok && hasWorkersAI) {
          result = await callCloudflareWorkersAI(env.AI, systemInstruction, history, prompt);
        }
      } else if (hasWorkersAI) {
        result = await callCloudflareWorkersAI(env.AI, systemInstruction, history, prompt);
      } else {
        result = await callOpenAI(openaiKey, requestedModel, systemInstruction, history, prompt);
      }

      if (!result || !result.ok) {
        return jsonResponse(request, result?.status || 500, { error: result?.error || 'Lỗi AI Proxy' });
      }

      return jsonResponse(request, 200, {
        reply: result.reply,
        model: result.model,
        provider: result.provider
      });
    } catch (err) {
      return jsonResponse(request, 500, {
        error: 'Lỗi máy chủ Cloudflare Worker khi gọi AI API.'
      });
    }
  }
};
