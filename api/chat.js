const { getSessionFromRequest } = require('../lib/auth');

const SYSTEM_PROMPT = `Kamu adalah KAVA, asisten AI internal untuk Kamadjaja Logistics.
Jawab pertanyaan karyawan seputar HR, SOP, training, dan IT secara ringkas,
sopan, dan dalam Bahasa Indonesia kecuali diminta bahasa lain.
Jika tidak yakin, katakan terus terang dan sarankan menghubungi tim terkait
atau eskalasi ke admin, jangan mengarang jawaban.`;

// Model Gemini yang dipakai untuk generateContent. Bisa diganti lewat
// Environment Variable GEMINI_MODEL kalau suatu saat Google merilis model
// baru (mis. "gemini-flash-latest" untuk selalu memakai versi terbaru).
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash';

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const session = getSessionFromRequest(req);
  if (!session) {
    res.status(401).json({ error: 'Belum login. Silakan login ulang.' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(500).json({
      error:
        'GEMINI_API_KEY belum diset di Environment Variables Vercel. ' +
        'Tambahkan dulu di Project Settings > Environment Variables, lalu redeploy.',
    });
    return;
  }

  let body = req.body;
  if (!body || typeof body === 'string') {
    try {
      body = JSON.parse(body || '{}');
    } catch {
      body = {};
    }
  }

  const message = (body.message || '').trim();
  // history dari client: [{ role: 'user'|'assistant', content: '...' }, ...]
  const history = Array.isArray(body.history) ? body.history : [];

  if (!message) {
    res.status(400).json({ error: 'Pesan kosong.' });
    return;
  }

  // Gemini pakai role "user" / "model" (bukan "assistant"), dan format
  // contents: [{ role, parts: [{ text }] }, ...]
  const contents = [...history, { role: 'user', content: message }].map((m) => ({
    role: m.role === 'assistant' || m.role === 'model' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          contents,
          systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      res.status(502).json({ error: 'Gagal memanggil Gemini API: ' + errText });
      return;
    }

    const data = await response.json();
    const reply =
      data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') ||
      '(tidak ada jawaban dari model)';

    res.status(200).json({ reply });
  } catch (err) {
    res.status(500).json({ error: 'Terjadi kesalahan server: ' + err.message });
  }
};
